// Gate I1 : textes de l'interface (i18n.js). Le français est la référence, l'anglais doit le couvrir exactement.
//  - chaque clé française existe en anglais et inversement ; mêmes paramètres {…} des deux côtés ; aucun texte vide
//  - l'anglais n'a aucun tiret long, et reste du HTML valide (balises équilibrées)
//  - chaque clé appelée par la page (kpT / kpTn) existe ; aucune clé du dictionnaire n'est inutilisée
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

function i1(opts) {
  const I = (opts && opts.i18n) || require('../i18n.js');
  // La page, plus l'espace prof chargé à la demande (espace-prof.js), qui appelle aussi kpT.
  const html = (opts && opts.html !== undefined) ? opts.html : ['index.html', 'espace-prof.js'].map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const errs = [];
  const fr = I.dict.fr; const en = I.dict.en;
  const params = (s) => [...new Set((String(s).match(/\{(\w+)\}/g) || []))].sort().join(',');
  const tags = (s) => (String(s).match(/<\/?[a-z][^>]*>/gi) || []).map((x) => (x[1] === '/' ? '/' : '') + x.replace(/[<\/>]/g, '').split(/\s/)[0].toLowerCase()).sort().join(',');
  for (const k of Object.keys(fr)) if (!(k in en)) errs.push(`clé « ${k} » absente en anglais`);
  for (const k of Object.keys(en)) if (!(k in fr)) errs.push(`clé « ${k} » anglaise sans équivalent français`);
  for (const k of Object.keys(fr)) {
    if (!(k in en)) continue;
    if (!String(fr[k]).trim() || !String(en[k]).trim()) errs.push(`texte vide pour « ${k} »`);
    if (params(fr[k]) !== params(en[k])) errs.push(`paramètres différents pour « ${k} » (fr ${params(fr[k]) || 'aucun'}, en ${params(en[k]) || 'aucun'})`);
    if (tags(fr[k]) !== tags(en[k])) errs.push(`balises différentes pour « ${k} »`);
    if (/[—–]/.test(en[k])) errs.push(`tiret long dans « ${k} » (anglais)`);
  }
  // néerlandais : même exigence que l'anglais (mêmes clés, mêmes paramètres et balises, rien de vide, aucun tiret long)
  const nl = I.dict.nl;
  if (nl) {
    for (const k of Object.keys(fr)) if (!(k in nl)) errs.push(`clé « ${k} » absente en néerlandais`);
    for (const k of Object.keys(nl)) if (!(k in fr)) errs.push(`clé « ${k} » néerlandaise sans équivalent français`);
    for (const k of Object.keys(fr)) {
      if (!(k in nl)) continue;
      if (!String(nl[k]).trim()) errs.push(`texte vide pour « ${k} » (néerlandais)`);
      if (params(fr[k]) !== params(nl[k])) errs.push(`paramètres différents pour « ${k} » (fr ${params(fr[k]) || 'aucun'}, nl ${params(nl[k]) || 'aucun'})`);
      if (tags(fr[k]) !== tags(nl[k])) errs.push(`balises différentes pour « ${k} » (néerlandais)`);
      if (/[—–]/.test(nl[k])) errs.push(`tiret long dans « ${k} » (néerlandais)`);
    }
  }
  // clés plurielles : _one et _other ensemble
  for (const d of [fr, en, nl || {}]) for (const k of Object.keys(d)) { const m = /^(.*)_(one|other)$/.exec(k); if (m && !(m[1] + (m[2] === 'one' ? '_other' : '_one') in d)) errs.push(`pluriel incomplet pour « ${m[1]} »`); }
  // usage dans la page
  const used = new Set();
  for (const m of html.matchAll(/\bkpT(n?)\(/g)) { // arguments lus jusqu'à la parenthèse fermante (les appels peuvent contenir des parenthèses)
    let d = 1; let i = m.index + m[0].length; const start = i;
    while (i < html.length && d > 0) { const c = html[i++]; if (c === '(') d++; else if (c === ')') d--; }
    // seule la clé (premier argument, jusqu'à la première virgule hors parenthèses) compte : les appels imbriqués dans les paramètres sont lus à part
    const all = html.slice(start, i - 1); let dd = 0; let cut = all.length;
    for (let k = 0; k < all.length; k++) { const c = all[k]; if ('([{'.includes(c)) dd++; else if (')]}'.includes(c)) dd--; else if (c === ',' && dd === 0) { cut = k; break; } }
    const args = all.slice(0, cut);
    for (const q of args.matchAll(/'([a-z0-9]+(?:\.[A-Za-z0-9_]+)+)'/g)) {
      if (m[1] === 'n') { used.add(q[1] + '_one'); used.add(q[1] + '_other'); } else used.add(q[1]);
    }
  }
  // textes fixes de la page : data-i18n="clé" ; le texte français écrit dans le HTML doit être exactement celui du dictionnaire (c'est le repli avant que le script ne s'applique)
  for (const m of html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</g)) {
    used.add(m[1]);
    if (m[1] in fr && m[2].trim() !== String(fr[m[1]]).trim()) errs.push(`data-i18n « ${m[1]} » : le HTML dit « ${m[2].trim()} », le dictionnaire français « ${fr[m[1]]} »`);
  }
  // placeholders (data-i18n-ph) et fragments HTML (data-i18n-html) : même exigence, le repli français du HTML est celui du dictionnaire
  for (const m of html.matchAll(/<[a-z]+ [^>]*data-i18n-ph="([^"]+)"[^>]*>/g)) {
    used.add(m[1]); const ph = /placeholder="([^"]*)"/.exec(m[0]);
    if (m[1] in fr && ph && ph[1] !== fr[m[1]]) errs.push(`data-i18n-ph « ${m[1]} » : le HTML dit « ${ph[1]} », le dictionnaire français « ${fr[m[1]]} »`);
  }
  for (const m of html.matchAll(/data-i18n-html="([^"]+)"[^>]*>([\s\S]*?)<\/span>/g)) {
    used.add(m[1]);
    if (m[1] in fr && m[2].trim() !== String(fr[m[1]]).trim()) errs.push(`data-i18n-html « ${m[1]} » : le HTML ne correspond pas au dictionnaire français`);
  }
  for (const k of used) if (!(k in fr)) errs.push(`la page appelle « ${k} » qui n'existe pas`);
  for (const k of Object.keys(fr)) if (!used.has(k)) errs.push(`« ${k} » n'est utilisée par aucun écran`);
  return errs.length ? { ok: false, detail: errs.slice(0, 8).join('\n') } : { ok: true, detail: `${Object.keys(fr).length} textes, anglais et néerlandais complets, toutes les clés de la page existent` };
}
module.exports = { i1 };
