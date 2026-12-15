#!/usr/bin/env node
/* Construit /kiko-kb.json (la base de questions et réponses de Kiko, la mascotte-chatbot) à partir des fichiers
   rédigés à la main dans docs/kiko/ :
     questions-1.md      les questions principales (celles que Kiko propose) + réponses de secours
     questions-2…6.md    les sous-questions (jamais proposées au départ, on y arrive par « Suite » ou en les tapant)
     puces.json          libellé court (≤ 36 caractères) d'une question quand elle s'affiche en puce
     pages.json          suggestions de départ selon la page (clés : home, ecoles, test, jeux, cours, progres, legal)
   Format d'une entrée :
     ### La question
     - **Mots-clés :** a, b, c+d          (« + » = ET ; pas de virgule dans un mot-clé)
     - **Réponse :** texte, **gras**, *italique*
     - **Bouton :** Libellé → /chemin     (facultatif)
     - **Suite :** Question 1 | Question 2 (questions proposées ensuite)
     - **Fait suite à :** Question | …     (lien inverse : cette entrée s'ajoute à la Suite de ces questions)
     - **Puce :** libellé court            (facultatif, sinon voir puces.json)
     - **Réponse connecté :** modèle {valeurs} et {?bloc}…{/bloc} rempli avec le compte (voir questions-7.md) ; **Bouton connecté :** idem ;
       **Perso :** élève = question réservée aux comptes élèves
     - ⚠️ …                               (note pour nous, ignorée)
   Usage : node scripts/build-kiko-kb.js           (écrit kiko-kb.json)
           node scripts/build-kiko-kb.js --check   (ne réécrit rien, échoue si kiko-kb.json n'est pas à jour) */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs', 'kiko');
const OUT = path.join(ROOT, 'kiko-kb.json');
const FILES = ['questions-1.md', 'questions-2.md', 'questions-3.md', 'questions-4.md', 'questions-5.md', 'questions-6.md', 'questions-7.md'];

const strip = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const slug = s => strip(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const html = t => t
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const list = s => s.split(' | ').map(x => x.trim()).filter(Boolean);

/* Parenté entre deux libellés (coefficient de Dice sur les paires de lettres) : sert à rattraper une référence
   « Suite » qui n'est pas écrite exactement comme la question visée. Chaque rattrapage est signalé. */
const bigrams = s => { s = strip(s); const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
const dice = (a, b) => {
  const A = bigrams(a), B = bigrams(b); let inter = 0, na = 0, nb = 0;
  A.forEach(v => { na += v; }); B.forEach(v => { nb += v; });
  A.forEach((v, g) => { if (B.has(g)) inter += Math.min(v, B.get(g)); });
  return na + nb ? (2 * inter) / (na + nb) : 0;
};

function parse() {
  const kb = [], special = [];
  FILES.forEach((f, fi) => {
    let mode = 'skip', cat = null, cur = null;
    fs.readFileSync(path.join(DOCS, f), 'utf8').split('\n').forEach(ln => {
      if (ln.startsWith('## ')) {
        const h = ln.slice(3);
        if (h.startsWith('Réponses de secours')) mode = 'sp';
        else if (/^\d+\. /.test(h)) { mode = 'kb'; cat = slug(h.replace(/^\d+\. /, '')); }
        else mode = 'skip';
        cur = null; return;
      }
      if (mode === 'skip') return;
      if (ln.startsWith('### ')) {
        const q = ln.slice(4).trim();
        cur = { id: slug(q), cat, q, kw: [], a: '', btn: null, suite: [] };
        if (fi > 0) cur.hide = 1;
        (mode === 'kb' ? kb : special).push(cur);
        return;
      }
      if (!cur) return;
      let m;
      if ((m = ln.match(/^- \*\*Mots-clés :\*\* (.*)/))) cur.kw = m[1].split(',').map(k => k.trim()).filter(k => k.length >= 2);
      else if ((m = ln.match(/^- \*\*Réponse :\*\* (.*)/))) cur.a = html(m[1]);
      else if ((m = ln.match(/^- \*\*Bouton :\*\* (.*?) → (\S+)/))) cur.btn = { l: m[1], h: m[2] };
      else if ((m = ln.match(/^- \*\*Réponse connecté :\*\* (.*)/))) cur.ac = html(m[1]);
      else if ((m = ln.match(/^- \*\*Bouton connecté :\*\* (.*?) → (\S+)/))) cur.btnc = { l: m[1], h: m[2] };
      else if ((m = ln.match(/^- \*\*Perso :\*\* (.*)/))) { if (/^élève/i.test(m[1].trim())) cur.pe = 1; }
      else if ((m = ln.match(/^- \*\*Suite :\*\* (.*)/))) cur.suite = list(m[1]);
      else if ((m = ln.match(/^- \*\*Fait suite à :\*\* (.*)/))) cur.after = list(m[1]);
      else if ((m = ln.match(/^- \*\*Puce :\*\* (.*)/))) cur.chip = m[1].trim();
    });
  });
  return { kb, special };
}

function build() {
  const warn = [];
  const { kb: raw, special } = parse();
  /* « Dire bonjour… » devient deux réponses de politesse, trouvées par le moteur (bonjour, merci) */
  const kb = [];
  raw.forEach(e => {
    if (e.q.startsWith('Dire bonjour')) {
      kb.push({ id: 'bonjour', cat: e.cat, q: 'Bonjour', kw: ['bonjour', 'salut', 'hello', 'coucou', 'hey', 'bonsoir'], a: 'Salut ! Dis-moi ce que tu veux savoir sur <b>KeyPace</b>.', btn: null, hide: 1, suite: [] });
      kb.push({ id: 'merci', cat: e.cat, q: 'Merci', kw: ['merci', 'cool', 'super', 'parfait', 'top'], a: 'Avec plaisir ! Si tu as une autre question, je suis là.', btn: null, hide: 1, suite: [] });
    } else kb.push(e);
  });
  const ids = kb.map(e => e.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) throw new Error('Identifiants en double : ' + dup.join(', '));

  const byQ = new Map(kb.map(e => [e.q, e.id]));
  const byId = new Map(kb.map(e => [e.id, e]));
  const resolve = (q, where) => {
    if (byQ.has(q)) return byQ.get(q);
    let best = null, bs = 0;
    byQ.forEach((id, k) => { const s = dice(q, k); if (s > bs) { bs = s; best = k; } });
    if (best && bs >= 0.6) { warn.push(`~ ${where} : « ${q} » lu comme « ${best} »`); return byQ.get(best); }
    throw new Error(`Question inconnue (${where}) : « ${q} »`);
  };

  const puces = JSON.parse(fs.readFileSync(path.join(DOCS, 'puces.json'), 'utf8'));
  kb.forEach(e => { if (!e.chip && puces[e.q]) e.chip = puces[e.q]; });

  /* « Fait suite à » : lien inverse, ajouté à la Suite de la question parente */
  const inverse = new Map();
  kb.forEach(e => (e.after || []).forEach(pq => {
    const pid = resolve(pq, `« ${e.q} » (Fait suite à)`);
    if (pid === e.id) return;
    if (!inverse.has(pid)) inverse.set(pid, []);
    if (!inverse.get(pid).includes(e.id)) inverse.get(pid).push(e.id);
  }));
  kb.forEach(e => {
    const direct = e.suite.map(q => resolve(q, `« ${e.q} » (Suite)`));
    e.suite = [...direct, ...(inverse.get(e.id) || []).filter(i => !direct.includes(i))];
    if (!e.suite.length) delete e.suite;
    delete e.after;
  });

  const long = kb.filter(e => (e.chip || e.q).length > 44 && kb.some(p => (p.suite || []).includes(e.id)));
  long.forEach(e => warn.push(`! libellé de puce trop long (${(e.chip || e.q).length}) : « ${e.q} » : ajoute-le dans puces.json`));

  const I = (qs, where) => qs.map(q => { if (!byQ.has(q)) throw new Error(`Question inconnue (${where}) : « ${q} »`); return byQ.get(q); });
  const pagesRaw = JSON.parse(fs.readFileSync(path.join(DOCS, 'pages.json'), 'utf8'));
  const pages = {};
  Object.keys(pagesRaw).forEach(k => { pages[k] = I(pagesRaw[k], 'pages.json › ' + k); });

  const names = ['offtopic', 'unknown', 'personal', 'legal'];
  if (special.length < names.length) throw new Error('Il manque des réponses de secours dans questions-1.md');
  const sp = {};
  names.forEach((n, i) => { sp[n] = { a: special[i].a, btn: special[i].btn }; });
  sp.offtopic.chips = I(["C'est quoi KeyPace ?", "C'est gratuit ?", 'Comment je crée un compte ?'], 'hors sujet');

  return { json: JSON.stringify({ kb, pages, special: sp }), warn, count: kb.length, hidden: kb.filter(e => e.hide).length };
}

if (require.main === module) {
  const r = build();
  r.warn.forEach(w => console.log('  ' + w));
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== r.json) { console.error('kiko-kb.json n\'est pas à jour : lance node scripts/build-kiko-kb.js'); process.exit(1); }
    console.log('kiko-kb.json à jour (' + r.count + ' questions)');
  } else {
    fs.writeFileSync(OUT, r.json);
    console.log(`kiko-kb.json : ${r.count} questions (${r.hidden} cachées), ${(r.json.length / 1024).toFixed(0)} Ko`);
  }
}
module.exports = { build };
