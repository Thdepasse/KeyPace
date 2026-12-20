// Injecte dans index.html (l'appli) les métadonnées propres à une adresse
// (titre, description, canonical, Open Graph, JSON-LD, robots) et rend visible
// la section de contenu de référencement de cette adresse. Pure : testable
// sans réseau.
const ROUTES = require('./_page-routes');

const BASE = 'https://keypace.be';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function setMeta(html, re, tag) {
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => tag + '\n</head>');
}

// Langue et pays de la page : balises Open Graph et contenu de repli sans JavaScript.
const LOCALES = {
  en: { loc: 'en_GB', alt: ['nl_BE', 'fr_BE'], imgAlt: 'KeyPace: learn to touch type on your keyboard' },
  nl: { loc: 'nl_BE', alt: ['en_GB', 'fr_BE'], imgAlt: 'KeyPace: leer blind typen op je toetsenbord' },
  fr: { loc: 'fr_FR', alt: ['fr_BE'], imgAlt: 'KeyPace France : apprendre à taper au clavier, du CE2 à la terminale' },
};
// Liens du contenu de repli des adresses sans texte de repli propre (test, cours, jeux) : de quoi suivre sans JavaScript.
const FALLBACK_LINKS = {
  '': [['/test-vitesse-frappe', 'Test de vitesse de frappe'], ['/cours-dactylographie', 'Cours de dactylographie'], ['/jeux-dactylo', 'Jeux de frappe'], ['/guide', 'Guides'], ['/ecoles', 'KeyPace pour les écoles']],
};
const NOSCRIPT = {
  // Adresses françaises de la Belgique : leur propre texte de repli (l'accueil garde le sien dans index.html).
  lessons: { h1: 'Les 66 leçons de dactylographie KeyPace', p: "Apprends à taper sans regarder ton clavier avec 66 leçons progressives sur AZERTY belge ou français : d'abord la rangée de repos (Q, S, D, F et J, K, L, M), puis les rangées du haut et du bas, des mots et des phrases réels, enfin les chiffres, les accents et la ponctuation. Chaque leçon mesure ta vitesse et ta précision. Les 10 premières leçons et le test de vitesse sont gratuits ; l'offre Expert à 4,99 € par mois débloque les 66 leçons, les jeux et le suivi complet. Les modules pour écrire un mail, un CV ou une lettre de motivation sont réservés aux comptes Expert.", links: FALLBACK_LINKS[''] },
  games: { h1: 'Jeux de frappe KeyPace', p: "Entraîne-toi à taper vite en jouant, sur clavier AZERTY, directement dans le navigateur : Frappe-mots, Sprint, Course, Simon et Boss de la semaine. Les jeux travaillent la vitesse, la précision et les réflexes. Une partie des jeux est gratuite ; l'ensemble des jeux et des 66 leçons fait partie de l'offre Expert à 4,99 € par mois. Pour mesurer tes progrès, fais le test de vitesse de frappe avant et après tes parties.", links: FALLBACK_LINKS[''] },

  'en-home': { h1: 'Learn to touch type fast, on AZERTY or QWERTY', p: 'KeyPace is a free web app for learning to type without looking at the keyboard. Follow 66 step-by-step lessons, test your speed in words per minute, play typing games and track your progress.', links: [['/en/typing-tests', 'Typing tests'], ['/en/typing-lessons', 'Typing lessons'], ['/en/typing-games', 'Typing games'], ['/en/guide/how-to-touch-type', 'How to learn touch typing'], ['/en/guide/average-typing-speed', 'Average typing speed'], ['/en/guide/azerty-vs-qwerty', 'AZERTY vs QWERTY']] },
  'nl-home': { h1: 'Leer snel blind typen, op AZERTY of QWERTY', p: 'KeyPace is een gratis webapp om te leren typen zonder naar het toetsenbord te kijken. Volg 66 lessen stap voor stap, test je snelheid in woorden per minuut, speel typspellen en volg je voortgang.', links: [['/nl/typtesten', 'Typtests'], ['/nl/typlessen', 'Typlessen'], ['/nl/typspellen', 'Typspellen']] },
  'fr-home': { h1: 'La frappe au clavier, du CE2 à la terminale', p: 'KeyPace propose un parcours de dactylographie AZERTY classe par classe, en lien avec le CRCN et Pix : 66 leçons progressives, test de vitesse et jeux de frappe. Gratuit pour commencer.', links: [['/fr/cours-dactylo-en-ligne', 'Les leçons'], ['/fr/ecoles', 'Établissements'], ['/fr/dactylographie-college', 'Collège'], ['/fr/dactylographie-lycee', 'Lycée']] },
};
const fallbackLinks = (lk) => (lk ? NOSCRIPT[lk + '-home'].links : FALLBACK_LINKS['']);
const esc2 = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function render(html, key) {
  const r = ROUTES[key];
  if (!r) return html;
  const url = BASE + r.path;
  let out = html;
  if (r.lang) out = out.replace(/<html lang="[a-zA-Z-]+"/, () => `<html lang="${r.lang}"`);
  out = out.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(r.title)}</title>`);
  out = setMeta(out, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(r.description)}">`);
  out = setMeta(out, /<meta name="robots"[^>]*>/, r.index
    ? '<meta name="robots" content="index, follow, max-image-preview:large">'
    : '<meta name="robots" content="noindex, follow">');
  out = setMeta(out, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}">`);
  if (r.alternates) {
    // page qui a un équivalent dans un autre pays : chaque version déclare l'autre (réciprocité exigée par Google)
    const links = Object.entries(r.alternates).map(([lang, pth]) => `<link rel="alternate" hreflang="${lang}" href="${BASE + pth}">`).join('\n');
    out = out.replace(/(<link rel="alternate" hreflang="[^"]+" href="[^"]*">\n?)+/, () => links + '\n');
  } else {
    // l'accueil statique cite sa page /en : une autre adresse sans équivalent anglais ne doit pas la reprendre
    out = out.replace(/<link rel="alternate" hreflang="en-GB"[^>]*>\n?/, '');
    out = out.replace(/<link rel="alternate" hreflang="nl-BE"[^>]*>\n?/, '');
    out = out.replace(/(<link rel="alternate" hreflang="[^"]+" href=")[^"]*(">)/g, (_, a, b) => a + url + b);
  }
  const lk = key.startsWith('fr-') ? 'fr' : (r.lang === 'en' || r.lang === 'nl' ? r.lang : '');
  if (lk) {
    const L = LOCALES[lk];
    out = setMeta(out, /<meta property="og:locale"[^>]*>/, `<meta property="og:locale" content="${L.loc}">`);
    out = out.replace(/<meta property="og:locale:alternate"[^>]*>\n?/g, '');
    out = out.replace(/(<meta property="og:locale" content="[^"]*">\n?)/, (m) => m + L.alt.map((a) => `<meta property="og:locale:alternate" content="${a}">\n`).join(''));
    out = setMeta(out, /<meta property="og:image:alt"[^>]*>/, `<meta property="og:image:alt" content="${esc2(L.imgAlt)}">`);
    out = setMeta(out, /<meta name="twitter:image:alt"[^>]*>/, `<meta name="twitter:image:alt" content="${esc2(L.imgAlt)}">`);
  }
  // Sans JavaScript (robots d'IA, aperçus), chaque adresse indexable annonce son propre sujet : le texte de
  // repli de l'accueil (2 000 mots sur l'accueil) ne doit pas se retrouver tel quel sous le titre du test ou des jeux.
  const ns = NOSCRIPT[key] || (r.index ? { h1: String(r.title).replace(/ \| KeyPace$/, ''), p: r.description, links: fallbackLinks(lk) } : null);
  if (ns) {
    const links = ns.links.map(([h, t]) => `<li><a href="${h}">${esc2(t)}</a></li>`).join('');
    out = out.replace(/(<div id="page-home"><noscript>)[\s\S]*?(<\/noscript>)/, (m, a, b) =>
      `${a}\n  <main>\n    <h1>${esc2(ns.h1)}</h1>\n    <p>${esc2(ns.p)}</p>\n    <ul>${links}</ul>\n  </main>\n${b}`);
  }
  out = setMeta(out, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${url}">`);
  out = setMeta(out, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(r.ogTitle || r.title)}">`);
  out = setMeta(out, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(r.ogDescription || r.description)}">`);
  out = setMeta(out, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(r.twTitle || r.title)}">`);
  out = setMeta(out, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(r.twDescription || r.description)}">`);
  if (r.ogType) out = setMeta(out, /<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${esc(r.ogType)}">`);
  // Le JSON-LD de l'accueil (appli, FAQ, mode d'emploi) ne vaut que pour "/".
  out = out.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (m, body) =>
    /"@type":\s*"(WebApplication|FAQPage|HowTo)"/.test(body) ? '' : m);
  if (r.jsonld && r.jsonld.length) {
    const blocks = r.jsonld.map((j) => `<script type="application/ld+json">\n${j}\n</script>`).join('\n');
    out = out.replace('</head>', () => blocks + '\n</head>');
  }
  out = out.replace(new RegExp(`(<div class="seo-sec" data-route="${key}")\\s+hidden>`), '$1>');
  // Les écrans des cours en anglais et en néerlandais n'ont aucun titre principal à l'écran : le titre de leur
  // section de référencement devient le H1, sur leur seule adresse (partout ailleurs il reste un h2 caché,
  // pour ne pas multiplier les H1 dans le code des autres pages).
  if (key === 'en-lessons' || key === 'nl-lessons') {
    out = out.replace(new RegExp(`(<div class="seo-sec" data-route="${key}">\\s*<section class="seo-hero">)<h2 class="seo-h1">([^<]*)</h2>`), '$1<h1 class="seo-h1">$2</h1>');
  }
  return out;
}

// Sert l'appli (index.html) pour chaque adresse propre (/test-vitesse-frappe,
// /cours-dactylographie…) avec les bonnes balises pour Google. Appelée depuis
// api/track.js (rewrites vers /api/track?r=<clé> dans vercel.json) : le plan
// Hobby plafonne à 12 fonctions, on ne peut donc pas en ajouter une 13e.
const fs = require('fs');
const path = require('path');

const ORIGIN = /^(keypace\.be|www\.keypace\.be|[a-z0-9-]+\.vercel\.app)$/i;
const isApp = (t) => typeof t === 'string' && t.includes('id="main-nav"') && t.includes('id="seo-zone"');

// index.html est embarqué avec la fonction (includeFiles dans vercel.json) ;
// repli réseau si le fichier est introuvable.
async function loadIndex(req) {
  for (const p of [path.join(process.cwd(), 'index.html'), path.join(__dirname, '..', 'index.html')]) {
    try { const t = fs.readFileSync(p, 'utf8'); if (isApp(t)) return t; } catch (e) { /* suivant */ }
  }
  const fwd = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const host = ORIGIN.test(fwd) ? fwd : 'keypace.be';
  const r = await fetch(`https://${host}/index.html`);
  const t = r.ok ? await r.text() : '';
  if (!isApp(t)) throw new Error('index.html invalide');
  return t;
}

async function handlePage(req, res) {
  const key = String((req.query && req.query.r) || '');
  if (!ROUTES[key]) { res.statusCode = 404; return res.end('Not found'); }
  try {
    const html = render(await loadIndex(req), key);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    res.statusCode = 200;
    return res.end(html);
  } catch (e) {
    // Repli : l'appli complète reste accessible par le paramètre ?view=.
    res.statusCode = 302;
    res.setHeader('Location', '/?view=' + key);
    return res.end();
  }
}

module.exports = { render, ROUTES, handlePage };
