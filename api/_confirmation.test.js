// Mail de confirmation de commande envoyé au client : contenu légal, envoi unique, filet de sécurité.
// Lancer : node --test api/_confirmation.test.js
const test = require('node:test');
const assert = require('node:assert');
const { confirmationEmail, sendSubscriptionConfirmation } = require('./_confirmation');

const NOW = new Date('2026-12-07T10:00:00Z');
const mail = confirmationEmail({ username: 'Léa', amount: 499, currency: 'eur', recurring: 499, nextBilling: new Date('2027-01-07T10:00:00Z'), now: NOW });

test('le mail reprend les mentions légales essentielles', () => {
  for (const needle of ['4,99 €', 'TVA comprise', 'tacite reconduction', 'à tout moment', 'rétractation', 'VI.53', 'BE 1039.206.728', 'Rue Monin 94', 'contact@keypace.be', '/cgv#retractation', 'mediationconsommateur.be', 'Prochaine échéance']) {
    assert.ok(mail.html.includes(needle), `absent : ${needle}`);
  }
  assert.ok(mail.text.includes('Résiliation') && mail.text.includes('Rétractation'), 'version texte incomplète');
});

test('la date limite de rétractation est à 14 jours de la commande', () => {
  assert.ok(mail.html.includes('21 décembre 2026'));
});

test('les données du client sont échappées', () => {
  const m = confirmationEmail({ username: '<script>x</script>', amount: 499, currency: 'eur', now: NOW });
  assert.ok(!m.html.includes('<script>x'));
});

test('réduction affichée seulement si présente', () => {
  assert.ok(!mail.html.includes('Réduction'));
  assert.ok(confirmationEmail({ username: 'u', amount: 0, currency: 'eur', discount: 499, now: NOW }).html.includes('Réduction'));
});

function fakeStripe(meta = {}) {
  const calls = { updates: [] };
  return {
    calls,
    customers: {
      retrieve: async () => ({ id: 'cus_1', email: 'client@example.com', metadata: meta }),
      update: async (id, body) => { calls.updates.push(body); return {}; },
    },
    subscriptions: { retrieve: async () => ({ id: 'sub_1', current_period_end: 1767780000, items: { data: [{ price: { unit_amount: 499 } }] } }) },
  };
}
const cs = { id: 'cs_1', customer: 'cus_1', subscription: 'sub_1', amount_total: 499, currency: 'eur', total_details: { amount_discount: 0 } };

test('sans clé Resend : échec propre, sans lever et sans poser le marqueur', async () => {
  delete process.env.RESEND_API_KEY;
  const stripe = fakeStripe();
  assert.strictEqual(await sendSubscriptionConfirmation({ stripe, cs, user: { username: 'u', email: 'a@b.c' } }), 'failed');
  assert.strictEqual(stripe.calls.updates.length, 0);
});

test('abonnement déjà confirmé : aucun second mail', async () => {
  const stripe = fakeStripe({ expert_confirmation: 'sub_1' });
  assert.strictEqual(await sendSubscriptionConfirmation({ stripe, cs, user: { username: 'u', email: 'a@b.c' } }), 'already');
});

test('envoi réussi : le marqueur est posé sur le client Stripe', async () => {
  process.env.RESEND_API_KEY = 're_test';
  const resendPath = require.resolve('resend');
  const sent = [];
  require.cache[resendPath] = { id: resendPath, filename: resendPath, loaded: true, exports: { Resend: class { constructor() { this.emails = { send: async (m) => { sent.push(m); return { data: { id: 'x' } }; } }; } } } };
  try {
    const stripe = fakeStripe();
    assert.strictEqual(await sendSubscriptionConfirmation({ stripe, cs, user: { username: 'Léa', email: 'lea@example.com' } }), 'sent');
    assert.strictEqual(sent.length, 1);
    assert.strictEqual(sent[0].to, 'lea@example.com');
    assert.strictEqual(sent[0].replyTo, 'contact@keypace.be');
    assert.deepStrictEqual(stripe.calls.updates, [{ metadata: { expert_confirmation: 'sub_1' } }]);
  } finally {
    delete require.cache[resendPath];
    delete process.env.RESEND_API_KEY;
  }
});

test('sans adresse e-mail connue : échec propre', async () => {
  const stripe = fakeStripe();
  stripe.customers.retrieve = async () => ({ id: 'cus_1', metadata: {} });
  assert.strictEqual(await sendSubscriptionConfirmation({ stripe, cs, user: { username: 'u' } }), 'failed');
});
