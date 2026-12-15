#!/usr/bin/env node
/* Teste les phrases libres de Kiko (docs/kiko/tests.json) sur kiko-kb.json, avec le vrai kiko.js dans un navigateur simulé :
   - visiteur : chaque phrase doit tomber sur la bonne question, les hors-sujet sur la réponse de recadrage, aucune question « perso » ;
   - connecté (résumé de compte simulé, personnalisation active) : les questions sur le compte tombent sur les bonnes réponses remplies ;
   - une question sur le compte ne tombe jamais sur une réponse personnalisée sans la personnalisation.
   Usage : node scripts/kiko-test.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'kiko-kb.json'), 'utf8'));
const tests = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'kiko', 'tests.json'), 'utf8'));
const code = fs.readFileSync(path.join(ROOT, 'kiko.js'), 'utf8');

function engine(opts) {
  const store = Object.assign({}, opts.local || {});
  const win = {};
  const ctx = {
    window: win, location: { pathname: '/', search: '' },
    document: { body: null, addEventListener() {}, getElementById() { return null; }, createElement() { return {}; }, head: { appendChild() {} } },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    fetch: () => Promise.reject(new Error('pas de réseau')), console, setTimeout, clearTimeout, setInterval() {}, Promise, JSON, Math, Date, Set, Object, Array, RegExp, String, Number, Error
  };
  if (opts.snap) win.KP_KIKO_SNAP = () => opts.snap;
  ctx.window.matchMedia = () => ({ matches: false });
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return win.KPKiko.load(data).then(() => win.KPKiko);
}

const SNAP = { v: 1, u: 'demo', prenom: 'Léa', plan: 'free', role: '', prof: false, ecole: '', classe: false, niveau: 2, rang: 'Graine de dactylo', xp: 165, xpReste: 85,
  lecons: 3, leconsTotal: 66, gratuites: 3, gratuitesTotal: 10, prochaine: 4, prochaineTitre: 'Q et M, les auriculaires', prochaineLibre: true, serie: 2,
  testFait: true, mpmMax: 38, precMax: 97, mpmDernier: 38, precDernier: 97, t: 0 };

(async () => {
  let fails = 0, total = 0;
  const fail = (m) => { fails++; console.log('  ROUGE ' + m); };

  const vis = await engine({});
  tests.visiteur.forEach(([t, exp]) => {
    total++; const a = vis.answer(t);
    if (!(a.q && new RegExp(exp, 'i').test(a.q))) fail(`visiteur « ${t} » → ${a.q || '∅ (réponse de secours)'}  [attendu : ${exp}]`);
    else if (data.kb.find(e => e.id === a.id).ac) fail(`visiteur « ${t} » est tombé sur une question personnalisée sans personnalisation`);
  });
  tests.horsSujet.forEach(t => { total++; const a = vis.answer(t); if (a.q) fail(`hors-sujet « ${t} » → ${a.q}`); });
  ['mon abonnement', 'ma facture', 'mes stats', 'mon compte'].forEach(t => { total++; const a = vis.answer(t); if (a.q && data.kb.find(e => e.id === a.id).ac) fail(`sans personnalisation, « ${t} » → ${a.q}`); });

  const on = await engine({ local: { kikoperso: '1' }, snap: SNAP });
  tests.connecte.forEach(([t, exp]) => {
    total++; const a = on.answer(t);
    if (!(a.q && new RegExp(exp, 'i').test(a.q))) fail(`connecté « ${t} » → ${a.q || '∅'}  [attendu : ${exp}]`);
    else if (/\{|\}/.test(a.r.a)) fail(`connecté « ${t} » : réponse avec un modèle non rempli : ${a.r.a}`);
  });
  /* les réponses remplies disent les bons chiffres */
  const says = (t, ...bits) => { total++; const a = on.answer(t).r.a.replace(/<[^>]+>/g, ''); bits.forEach(b => { if (!a.includes(b)) fail(`« ${t} » devrait contenir « ${b} » : ${a}`); }); };
  says('où en est ma progression', '3 leçons sur 66', 'niveau 2', 'série de 2 jours', '38 mpm');
  says('quelle est ma meilleure vitesse', '38 mpm', '97 %');
  says('quelle est ma prochaine leçon', 'leçon 4', 'Q et M, les auriculaires');
  says('suis-je en expert', 'gratuit', 'fait 3');
  says('tu sais qui je suis', 'demo', 'gratuit');
  const exp = await engine({ local: { kikoperso: '1' }, snap: Object.assign({}, SNAP, { plan: 'expert' }) });
  total++; if (!/Expert/.test(exp.answer('suis-je en expert').r.a) || /compte <b>gratuit/.test(exp.answer('suis-je en expert').r.a)) fail('un compte Expert doit se voir Expert');
  const prof = await engine({ local: { kikoperso: '1' }, snap: Object.assign({}, SNAP, { prof: true, ecole: 'Athénée de Test' }) });
  total++; if (!/enseignant ou établissement/.test(prof.answer('où en est ma progression').r.a)) fail('un compte enseignant doit recevoir la réponse générique pour une question élève');
  total++; if (!/Athénée de Test/.test(prof.answer('suis-je en expert').r.a)) fail("un compte établissement doit voir le nom de l'école");
  const fin = await engine({ local: { kikoperso: '1' }, snap: Object.assign({}, SNAP, { prochaine: 0, lecons: 66, gratuites: 10 }) });
  total++; if (!/Bravo/.test(fin.answer('quelle est ma prochaine leçon').r.a)) fail('toutes les leçons faites : Kiko doit féliciter');
  const blocked = await engine({ local: { kikoperso: '1' }, snap: Object.assign({}, SNAP, { prochaine: 11, prochaineLibre: false, gratuites: 10, lecons: 10 }) });
  total++; if (!/réservée à/.test(blocked.answer('quelle est ma prochaine leçon').r.a)) fail('leçon suivante réservée à Expert : Kiko doit le dire');

  console.log(fails ? `${fails} échec(s) sur ${total} vérifications` : `Kiko : ${total} vérifications, toutes vertes`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
