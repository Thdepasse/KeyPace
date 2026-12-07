const Stripe = require('stripe');
const { setCorsOrigin } = require('./_cors');
const sessions = require('./_sessions');
const { notifyTeam, checkoutClickedEmail } = require('./_notify');
const { sendSubscriptionConfirmation } = require('./_confirmation');
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY;

async function sb(path, opts = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1${path}`, {
    ...opts,
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(opts.headers || {}),
    },
  });
  const text = await r.text();
  return { ok: r.ok, status: r.status, data: text ? JSON.parse(text) : null };
}

// Endpoint de facturation unifie.
// Remplace create-checkout.js et customer-portal.js pour rester sous la
// limite de 12 fonctions serverless du plan Hobby de Vercel.
//   POST /api/billing  { action: 'checkout', token }              -> ouvre le paiement
//   POST /api/billing  { action: 'portal',   token }              -> ouvre le portail client
//   POST /api/billing  { action: 'verify',   token, session_id }  -> confirme le paiement (filet de sécurité, indépendant du webhook)
module.exports = async function handler(req, res) {
  setCorsOrigin(req, res);
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  const { action, token, session_id } = req.body || {};
  if (!token) return res.status(400).json({ error: 'Token manquant.' });
  if (action !== 'checkout' && action !== 'portal' && action !== 'verify') {
    return res.status(400).json({ error: 'Action inconnue.' });
  }

  // Gardes de configuration : message clair au lieu d'un crash 500 opaque.
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(500).json({ error: 'Paiement indisponible : STRIPE_SECRET_KEY absente côté serveur.' });
  }
  if (action === 'checkout' && !process.env.STRIPE_PRICE_ID) {
    return res.status(500).json({ error: 'Paiement indisponible : STRIPE_PRICE_ID absente côté serveur.' });
  }

  try {

  // Dans le try : une réponse inattendue de Supabase faisait planter la
  // fonction en page HTML, que le front affichait comme "Erreur réseau".
  // Panne Supabase ≠ session invalide : le front déconnecte sur un 401, il ne
  // faut pas qu'un incident passager éjecte l'utilisateur.
  let user;
  try { user = await sessions.userByToken(sb, token, 'id,username,email,stripe_customer_id'); }
  catch { return res.status(503).json({ error: 'Service momentanément indisponible, réessaie dans un instant.' }); }
  if (!user) return res.status(401).json({ error: 'Session invalide.' });

  // httpClient fetch : le client HTTP par défaut (node https) échoue sur ce
  // runtime Vercel (StripeConnectionError) alors que fetch fonctionne (cf. Supabase).
  const stripe = new Stripe((process.env.STRIPE_SECRET_KEY || '').trim(), {
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 2,
  });
  const appUrl = (process.env.APP_URL || 'https://keypace.be').trim();
  const priceId = (process.env.STRIPE_PRICE_ID || '').trim();

  // ── Confirmation serveur d'un paiement (appelée au retour du checkout) ──
  // Ne dépend pas du webhook : on interroge Stripe directement.
  if (action === 'verify') {
    if (!session_id) return res.status(400).json({ error: 'session_id manquant.' });
    let cs;
    try {
      cs = await stripe.checkout.sessions.retrieve(session_id, { expand: ['subscription'] });
    } catch (e) {
      return res.status(400).json({ error: 'Session Stripe introuvable.' });
    }
    // Sécurité : la session doit appartenir au client Stripe de cet utilisateur.
    // Ne pas se contenter de sauter ce contrôle quand `user.stripe_customer_id`
    // est vide (compte n'ayant jamais payé) : ce cas est justement celui d'un
    // appel direct à /api/billing (action:'verify') avec le session_id d'un
    // AUTRE compte, sans être jamais passé par 'checkout' — l'ancienne
    // condition laissait alors passer n'importe quelle session Stripe payée
    // du site (upgrade gratuit + vol du stripe_customer_id de la victime).
    if (!cs.customer) {
      return res.status(403).json({ error: 'Session non associée à ce compte.' });
    }
    if (cs.customer !== user.stripe_customer_id) {
      const ownerR = await sb(`/users?stripe_customer_id=eq.${encodeURIComponent(cs.customer)}&select=id`);
      const owner = ownerR.data && ownerR.data[0];
      if (!owner || owner.id !== user.id) {
        return res.status(403).json({ error: 'Session non associée à ce compte.' });
      }
    }
    // On ne regarde QUE l'état actuel de l'abonnement : `cs.payment_status`
    // reste 'paid' pour toujours, donc rejouer un ancien session_id après une
    // résiliation redonnait Expert gratuitement.
    const sub = cs.subscription;
    const paid = !!(sub && (sub.status === 'active' || sub.status === 'trialing'));
    if (paid) {
      const patch = { plan: 'expert' };
      if (!user.stripe_customer_id) patch.stripe_customer_id = cs.customer;
      await sb(`/users?id=eq.${user.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      // Filet de sécurité : si le webhook Stripe n'est pas (encore) passé, le
      // client reçoit quand même sa confirmation de commande (sans doublon).
      await sendSubscriptionConfirmation({ stripe, sb, cs, user });
      return res.json({ plan: 'expert' });
    }
    return res.json({ plan: 'free', pending: true });
  }

  if (action === 'portal') {
    if (!user.stripe_customer_id) {
      return res.status(400).json({ error: 'Aucun abonnement associé à ce compte.' });
    }
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: appUrl,
    });
    return res.json({ url: session.url });
  }

  // action === 'checkout'
  // Garde anti-double-abonnement : rien n'empêchait deux onglets/sessions du
  // même compte de créer chacun une session Stripe Checkout valide, menant à
  // deux abonnements distincts (double facturation) si les deux étaient
  // menés à terme. On vérifie directement auprès de Stripe (pas seulement
  // notre colonne `plan`, qui peut être en retard tant que le webhook n'est
  // pas encore passé) qu'aucun abonnement actif/en essai n'existe déjà pour
  // ce client avant d'en proposer un nouveau.
  if (user.stripe_customer_id) {
    const existingSubs = await stripe.subscriptions.list({ customer: user.stripe_customer_id, status: 'all', limit: 10 });
    const alreadyActive = (existingSubs.data || []).some((s) => s.status === 'active' || s.status === 'trialing');
    if (alreadyActive) {
      return res.status(409).json({ error: 'Tu as déjà un abonnement Expert actif. Gère-le depuis "Gérer mon abonnement".' });
    }
  }
  let customerId = user.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email || undefined,
      metadata: { username: user.username },
    });
    customerId = customer.id;
    await sb(`/users?id=eq.${user.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ stripe_customer_id: customerId }),
    });
  }

  // Textes légaux affichés par Stripe Checkout (CDE livre VI) : obligation de
  // paiement indiquée près du bouton, et consentement EXPRÈS à l'accès immédiat
  // avec reconnaissance de la perte du droit de rétractation (art. VI.53).
  const checkoutParams = {
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    allow_promotion_codes: true,
    success_url: `${appUrl}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}?payment=cancel`,
    custom_text: {
      submit: {
        message: "Commande avec obligation de paiement : 4,99 € par mois, TVA comprise, renouvelé automatiquement chaque mois jusqu'à résiliation. Résiliable à tout moment depuis ton espace compte. Détails dans les [CGV](" + appUrl + "/cgv).",
      },
    },
  };
  const waiver = "l'accès immédiat au contenu numérique Expert et je reconnais que je perds mon droit de rétractation de 14 jours dès que cet accès commence.";
  const consentText = "Je demande " + waiver + " J'ai lu et j'accepte les [CGV](" + appUrl + "/cgv).";
  let session;
  try {
    session = await stripe.checkout.sessions.create({
      ...checkoutParams,
      consent_collection: { terms_of_service: 'required' },
      custom_text: { ...checkoutParams.custom_text, terms_of_service_acceptance: { message: consentText } },
    });
  } catch (e) {
    // Stripe refuse la case à cocher tant que l'URL des conditions n'est pas
    // renseignée dans le Dashboard (Paramètres > Public details). On ne bloque
    // pas la vente pour autant : le même texte passe alors près du bouton.
    if (!(e && /terms of service|terms_of_service/i.test(e.message || ''))) throw e;
    console.error('checkout: case CGV indisponible, URL des conditions absente du Dashboard Stripe');
    session = await stripe.checkout.sessions.create({
      ...checkoutParams,
      custom_text: { submit: { message: checkoutParams.custom_text.submit.message + " En cliquant sur « S'abonner », je demande " + waiver } },
    });
  }

  // Alerte interne : mesure l'intérêt réel pour Expert (clic sur Payer, que le
  // paiement aboutisse ou non). Attendue avant de répondre car Vercel gèle la
  // fonction après la réponse, mais plafonnée à 2 s et sans effet sur le paiement.
  await notifyTeam(checkoutClickedEmail({ username: user.username, email: user.email }));

  res.json({ url: session.url });
  } catch (e) {
    // Toute erreur Stripe/serveur remonte en JSON clair (au lieu d'un crash 500 opaque).
    const isStripe = e && typeof e.type === 'string' && e.type.startsWith('Stripe');
    return res.status(500).json({ error: (isStripe ? 'Stripe : ' : 'Erreur serveur : ') + (e && e.message ? e.message : 'erreur inconnue') });
  }
};
