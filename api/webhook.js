const Stripe = require('stripe');
const { notifyTeam, subscribedEmail } = require('./_notify');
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

// Lit le corps brut de la requête (nécessaire pour vérifier la signature Stripe).
// bodyParser désactivé (voir config en bas) => on consomme le flux nous-mêmes.
function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(typeof c === 'string' ? Buffer.from(c) : c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

// Alerte interne "Nouvel abonné". Stripe peut renvoyer le même événement
// (réessai, ou réponse lente) : on mémorise sur le client Stripe l'abonnement
// déjà annoncé pour ne pas envoyer le mail en double. Ne lève jamais : le
// passage en Expert est déjà fait, une alerte ratée ne doit pas le remettre en cause.
async function announceSubscriber(stripe, cs) {
  try {
    if (!cs.customer) return;
    const key = cs.subscription || cs.id;
    const customer = await stripe.customers.retrieve(cs.customer);
    if (customer && customer.metadata && customer.metadata.expert_annonce === key) return;
    const u = await sb(`/users?stripe_customer_id=eq.${encodeURIComponent(cs.customer)}&select=username,email`);
    const user = (u.ok && u.data && u.data[0]) || {};
    const sent = await notifyTeam(subscribedEmail({
      username: user.username,
      email: user.email || (cs.customer_details && cs.customer_details.email),
      amount: cs.amount_total,
      currency: cs.currency,
      discount: cs.total_details && cs.total_details.amount_discount,
    }));
    if (sent) await stripe.customers.update(cs.customer, { metadata: { expert_annonce: key } });
  } catch (e) {
    console.error('announceSubscriber:', e && e.message);
  }
}

// Vercel: bodyParser désactivé pour obtenir le corps brut (signature Stripe)
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const stripe = new Stripe((process.env.STRIPE_SECRET_KEY || '').trim(), {
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 2,
  });
  const sig = req.headers['stripe-signature'];

  // Corps brut : le flux si bodyParser est bien désactivé, sinon repli sur req.body.
  let raw;
  try {
    raw = await readRawBody(req);
  } catch (e) {
    return res.status(400).send('Webhook Error: body read failed');
  }
  if ((!raw || !raw.length) && req.body) {
    raw = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, (process.env.STRIPE_WEBHOOK_SECRET || '').trim());
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  const setPlan = async (customerId, plan) => {
    if (!customerId) return;
    // institution_id=is.null : ne jamais rétrograder un compte géré par un
    // établissement (licence B2B), même si son abonnement Stripe perso s'arrête
    const filter = plan === 'free' ? '&institution_id=is.null' : '';
    await sb(`/users?stripe_customer_id=eq.${customerId}${filter}`, {
      method: 'PATCH',
      body: JSON.stringify({ plan }),
    });
  };

  let confirmation = null;
  switch (event.type) {
    // Paiement initial réussi → activation immédiate
    case 'checkout.session.completed':
      await setPlan(event.data.object.customer, 'expert');
      // Confirmation de commande AU CLIENT (support durable, obligation légale).
      // Si Resend a échoué alors qu'il est configuré, on répond 500 : Stripe
      // rejouera l'événement (plan déjà à jour, mail non doublé grâce au marqueur).
      confirmation = await sendSubscriptionConfirmation({ stripe, sb, cs: event.data.object });
      await announceSubscriber(stripe, event.data.object);
      break;

    // Fin d'abonnement (résiliation arrivée à échéance, ou impayé définitif
    // selon les réglages Stripe) → retour au plan gratuit.
    // Une résiliation en cours de mois (cancel_at_period_end) ne déclenche cet
    // événement qu'à la fin de la période déjà payée : l'accès est conservé
    // jusque-là, comme prévu par les CGV.
    case 'customer.subscription.deleted':
      await setPlan(event.data.object.customer, 'free');
      break;

    // Changement d'état : réactivation, ou passage en impayé
    case 'customer.subscription.updated': {
      const sub = event.data.object;
      if (sub.status === 'active' || sub.status === 'trialing') {
        await setPlan(sub.customer, 'expert');
      } else if (sub.status === 'canceled' || sub.status === 'unpaid' || sub.status === 'incomplete_expired' || sub.status === 'paused') {
        await setPlan(sub.customer, 'free');
      }
      // 'past_due' : Stripe relance la carte automatiquement, on ne coupe pas.
      // 'incomplete' (paiement/3DS pas encore confirmé) est volontairement
      // ignoré ici, PAS rétrogradé : checkout.session.completed vient de
      // passer le compte en 'expert' quelques instants avant que Stripe
      // n'émette ce statut transitoire — le rétrograder tout de suite
      // provoquerait un aller-retour expert→free→expert dès qu'un paiement
      // 3D Secure classique se confirme en asynchrone. En revanche
      // 'incomplete_expired' (fenêtre de ~23h expirée sans jamais avoir été
      // confirmé) est un échec définitif : sans ce cas, un client qui
      // abandonnait volontairement l'authentification 3DS après le checkout
      // gardait un accès Expert gratuit et permanent, puisqu'aucun événement
      // ne faisait jamais repasser son compte en 'free'.
      break;
    }
  }

  if (confirmation === 'failed' && process.env.RESEND_API_KEY) {
    return res.status(500).json({ error: 'confirmation_email_failed' });
  }
  res.json({ received: true });
};

module.exports.config = { api: { bodyParser: false } };
