// Mail de confirmation de commande envoyé AU CLIENT après la souscription de
// l'abonnement Expert. Fichier préfixé "_" : helper partagé, non routé par
// Vercel comme fonction propre (limite de 12).
//
// Pourquoi ce mail existe : le droit belge (CDE, livre VI) impose de confirmer
// le contrat sur un support durable (art. VI.46) et d'y reprendre les
// informations essentielles (vendeur, prix TVAC, durée, reconduction, résiliation,
// droit de rétractation). Les CGV (art. 4) le promettent aussi au client.
// Avant ce fichier, seule l'équipe recevait un mail ("Nouvel abonné") : le
// client, lui, ne recevait rien de KeyPace.
//
// Envoi écrit pour être appelé depuis DEUX endroits (webhook Stripe ET retour du
// checkout, action "verify") : si le webhook n'arrive pas, le client est quand
// même confirmé. Un marqueur posé sur le client Stripe évite le doublon.
const { escapeHtml, formatAmount } = require('./_notify');

const SITE = 'https://keypace.be';
const SEND_TIMEOUT_MS = 5000;
const RECURRING_FALLBACK_CENTS = 499; // prix public des CGV, si Stripe n'indique pas le tarif

const SELLER = {
  name: 'Théo Depasse, entrepreneur individuel',
  address: 'Rue Monin 94, 6061 Charleroi, Belgique',
  bce: 'BE 1039.206.728',
  vat: 'BE1039.206.728',
  phone: '+32 471 40 18 59',
  email: 'contact@keypace.be',
};

const fmtDate = (d) => d.toLocaleDateString('fr-BE', { timeZone: 'Europe/Brussels', day: 'numeric', month: 'long', year: 'numeric' });
const fmtDateTime = (d) => d.toLocaleString('fr-BE', { timeZone: 'Europe/Brussels', dateStyle: 'long', timeStyle: 'short' });

function row(k, v) {
  return `<tr><td style="padding:6px 14px 6px 0;color:#7A7365;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 0;font-weight:600">${escapeHtml(v)}</td></tr>`;
}
const h = (t) => `<div style="font-size:15px;font-weight:800;margin:22px 0 6px">${escapeHtml(t)}</div>`;
const p = (html) => `<p style="margin:0 0 10px;font-size:14px;line-height:1.6">${html}</p>`;
const a = (href, label) => `<a href="${escapeHtml(href)}" style="color:#FF4D2E">${escapeHtml(label)}</a>`;

// Construit le mail. `now` est injectable pour les tests.
function confirmationEmail({ username, amount, currency, discount, recurring, nextBilling, now = new Date() }) {
  const monthly = recurring != null ? recurring : RECURRING_FALLBACK_CENTS;
  const deadline = new Date(now.getTime() + 14 * 24 * 3600 * 1000); // 14 jours à partir de la conclusion
  const rows = [
    row('Offre', 'Abonnement KeyPace Expert (accès en ligne à l\'ensemble des leçons, jeux et statistiques)'),
    row('Compte', username || '—'),
    row('Date de la commande', fmtDateTime(now)),
    row('Montant payé aujourd\'hui', formatAmount(amount, currency) + ' TVA comprise'),
  ];
  if (discount) rows.push(row('Réduction appliquée', formatAmount(discount, currency)));
  rows.push(row('Prix de l\'abonnement', formatAmount(monthly, currency) + ' par mois, TVA comprise'));
  rows.push(row('Durée', 'Un mois, renouvelé automatiquement chaque mois (tacite reconduction) jusqu\'à résiliation'));
  if (nextBilling) rows.push(row('Prochaine échéance', fmtDate(nextBilling)));

  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#faf9f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#16140F">
  <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #E7E1D5;border-radius:16px;padding:28px 30px">
    <div style="font-size:20px;font-weight:800;margin-bottom:6px">Ton abonnement Expert est confirmé</div>
    ${p('Merci' + (username ? ' ' + escapeHtml(username) : '') + ' ! Ce mail confirme ta commande et sert de récapitulatif de ton contrat. Garde-le.')}
    <table cellpadding="0" cellspacing="0" style="font-size:14px;margin-top:8px">${rows.join('')}</table>

    ${h('Facture')}
    ${p('Stripe émet la facture de chaque paiement. Tu la retrouves à tout moment dans ton espace compte, sous « Gérer mon abonnement ».')}

    ${h('Renouvellement et résiliation')}
    ${p('Ton abonnement est débité automatiquement chaque mois au tarif en vigueur, jusqu\'à ce que tu le résilies. Tu peux le résilier <strong>à tout moment</strong> depuis ton espace compte (« Gérer mon abonnement »). La résiliation prend effet à la fin de la période déjà payée : ton accès Expert reste actif jusque-là, sans remboursement au prorata de la période en cours.')}

    ${h('Droit de rétractation et accès immédiat')}
    ${p('Tu as, en principe, 14 jours pour te rétracter d\'un contrat à distance, sans donner de motif. Pour cet abonnement, tu as demandé l\'accès immédiat au contenu numérique Expert et tu as reconnu, au moment de la commande, que tu perds ton droit de rétractation dès que l\'accès au contenu commence (art. VI.53 du Code de droit économique). Ton accès est actif dès maintenant.')}
    ${p('Si, malgré tout, tu estimes que ce droit t\'appartient encore, tu peux l\'exercer jusqu\'au <strong>' + escapeHtml(fmtDate(deadline)) + '</strong> en écrivant à ' + a('mailto:' + SELLER.email, SELLER.email) + ' (une déclaration claire suffit ; tu peux aussi utiliser le modèle de formulaire des ' + '<a href="' + SITE + '/cgv#retractation" style="color:#FF4D2E">CGV</a>).')}

    ${h('Qui vend')}
    ${p(escapeHtml(SELLER.name) + '<br>' + escapeHtml(SELLER.address) + '<br>N° d\'entreprise (BCE) : ' + escapeHtml(SELLER.bce) + ' · TVA : ' + escapeHtml(SELLER.vat) + '<br>' + escapeHtml(SELLER.phone) + ' · ' + a('mailto:' + SELLER.email, SELLER.email))}

    ${h('Tes documents')}
    ${p(a(SITE + '/cgv', 'Conditions générales de vente') + ' · ' + a(SITE + '/conditions', 'Conditions d\'utilisation') + ' · ' + a(SITE + '/confidentialite', 'Politique de confidentialité'))}
    ${p('Une question, une réclamation ? Réponds simplement à ce mail. En cas de litige de consommation non résolu, tu peux saisir le ' + a('https://www.mediationconsommateur.be', 'Service de Médiation pour le Consommateur') + '.')}
  </div>
  <div style="max-width:600px;margin:12px auto 0;font-size:12px;color:#A39C8D;text-align:center">KeyPace · keypace.be</div>
</body></html>`;

  const text = [
    'Ton abonnement KeyPace Expert est confirmé.',
    '',
    `Compte : ${username || '—'}`,
    `Date de la commande : ${fmtDateTime(now)}`,
    `Montant payé aujourd'hui : ${formatAmount(amount, currency)} TVA comprise`,
    discount ? `Réduction appliquée : ${formatAmount(discount, currency)}` : null,
    `Prix : ${formatAmount(monthly, currency)} par mois, TVA comprise, renouvelé automatiquement jusqu'à résiliation.`,
    nextBilling ? `Prochaine échéance : ${fmtDate(nextBilling)}` : null,
    '',
    'Résiliation : à tout moment depuis ton espace compte (« Gérer mon abonnement »). Effet à la fin de la période payée, sans remboursement au prorata.',
    '',
    `Rétractation : tu as demandé l'accès immédiat au contenu numérique et reconnu perdre ton droit de rétractation dès que l'accès commence (art. VI.53 CDE). Si tu estimes ce droit encore valable, écris à ${SELLER.email} avant le ${fmtDate(deadline)}.`,
    '',
    `Vendeur : ${SELLER.name}, ${SELLER.address}. BCE ${SELLER.bce}, TVA ${SELLER.vat}. ${SELLER.email}`,
    `CGV : ${SITE}/cgv`,
  ].filter((l) => l !== null).join('\n');

  return { subject: 'Confirmation de ton abonnement KeyPace Expert', html, text };
}

// Envoie un mail au client. Renvoie true si Resend l'a accepté. Ne lève jamais.
async function sendToCustomer({ to, subject, html, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key || !to) return false;
  try {
    const { Resend } = require('resend');
    const send = new Resend(key).emails.send({
      from: process.env.FROM_EMAIL || 'KeyPace <noreply@keypace.be>',
      to,
      replyTo: SELLER.email,
      subject,
      html,
      text,
    });
    let timer;
    const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve({ error: 'timeout' }), SEND_TIMEOUT_MS); });
    const result = await Promise.race([send, timeout]);
    clearTimeout(timer);
    if (result && result.error) {
      console.error('sendToCustomer:', result.error.message || result.error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('sendToCustomer:', e && e.message);
    return false;
  }
}

// Envoie la confirmation une seule fois par abonnement.
// `cs` = session Checkout (subscription : id ou objet déjà chargé).
// `user` = ligne users facultative ({ username, email }) ; sinon lue via Supabase.
// Renvoie 'sent' | 'already' | 'failed' | 'skipped'. Ne lève jamais.
async function sendSubscriptionConfirmation({ stripe, sb, cs, user }) {
  try {
    if (!cs || !cs.customer) return 'skipped';
    const key = (typeof cs.subscription === 'string' ? cs.subscription : cs.subscription && cs.subscription.id) || cs.id;
    const customer = await stripe.customers.retrieve(cs.customer);
    if (customer && customer.metadata && customer.metadata.expert_confirmation === key) return 'already';

    let u = user;
    if (!u && sb) {
      const r = await sb(`/users?stripe_customer_id=eq.${encodeURIComponent(cs.customer)}&select=username,email`);
      u = (r.ok && r.data && r.data[0]) || {};
    }
    u = u || {};
    const to = u.email || (cs.customer_details && cs.customer_details.email) || (customer && customer.email);
    if (!to) { console.error('sendSubscriptionConfirmation: aucune adresse e-mail pour', cs.customer); return 'failed'; }

    let sub = cs.subscription;
    if (sub && typeof sub === 'string') {
      try { sub = await stripe.subscriptions.retrieve(sub); } catch (e) { sub = null; }
    }
    const price = sub && sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].price;
    const mail = confirmationEmail({
      username: u.username,
      amount: cs.amount_total,
      currency: cs.currency,
      discount: cs.total_details && cs.total_details.amount_discount,
      recurring: price && price.unit_amount != null ? price.unit_amount : null,
      nextBilling: sub && sub.current_period_end ? new Date(sub.current_period_end * 1000) : null,
    });
    const sent = await sendToCustomer({ to, ...mail });
    if (!sent) return 'failed';
    await stripe.customers.update(cs.customer, { metadata: { expert_confirmation: key } });
    return 'sent';
  } catch (e) {
    console.error('sendSubscriptionConfirmation:', e && e.message);
    return 'failed';
  }
}

module.exports = { confirmationEmail, sendToCustomer, sendSubscriptionConfirmation, SELLER };
