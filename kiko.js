/* Kiko, la mascotte de KeyPace, en assistant de questions-réponses sur toutes les pages.
   Au repos il passe la tête derrière le bord de l'écran ; on clique, il s'assoit sur son nuage et répond dans une bulle.

   Chargement : par /cookie-consent.js (le script commun à toutes les pages et à l'appli), seulement quand l'interrupteur
   est actif (voir kikoEnabled() dans cookie-consent.js). Les réponses viennent de /kiko-kb.json, construit par
   scripts/build-kiko-kb.js à partir de docs/kiko/*.md ; il n'est téléchargé qu'à la première ouverture.
   Le « moteur » est un repérage de mots-clés pondérés : aucune réponse inventée, gratuit, instantané, sans cookie.
   Aucun texte tapé n'est envoyé nulle part : tout se passe dans la page.

   Réglages possibles sur la page : <html data-kiko-side="left"> pour passer Kiko à gauche.
   L'appli peut définir window.KP_KIKO_BUSY() : quand elle renvoie vrai (frappe en cours, jeu plein écran…),
   Kiko se cache et se ferme pour ne pas gêner. */
(function () {
  'use strict';
  if (window.__kiko) return;
  window.__kiko = true;

  var path = location.pathname;
  if (/^\/(en|nl)(\/|$)/.test(path)) return; // les réponses sont en français pour l'instant
  if (/^\/(ecran|jeu)(\.html)?$/.test(path)) return; // écran géant et jeu plein écran : pas de mascotte

  var IMG = '/images/';
  var KB_URL = '/kiko-kb.json';
  var STORE = 'kiko-conv-v1';
  var GREET = "Salut ! Moi c'est <b>Kiko</b>, la mascotte de KeyPace. Pose-moi <b>toutes tes questions</b>, je te réponds tout de suite !";
  var LOADFAIL = "Oups, je n'arrive pas à charger mes réponses. Écris-nous à <b>contact@keypace.be</b>, on te répond en 24 à 48 h.";

  var KB = null, KBID = null, PAGES = null, SPECIAL = null, loading = null;
  /* Personnalisation : Kiko lit le résumé du compte (kpKikoSnap dans index.html, gardé sous kp_kiko_snap) et remplit ses réponses.
     Ouvert à tout le monde depuis le 2026-12-15 (PERSO_PUBLIC = true). ?kikoperso=0 le coupe sur un appareil ; repasser PERSO_PUBLIC à false
     le remet en test (seulement avec ?kikoperso=1). */
  var PERSO_PUBLIC = true;
  var TEACHER = "Ton compte est un compte <b>enseignant ou établissement</b> : cette question concerne les comptes élèves. Ton suivi de classe est dans ton tableau de bord.";
  var st = { asked: {}, busy: false, skip: false, cat: null, last: null, lastQ: null, seeded: false, log: [] };
  var who = null; /* le compte avec lequel la conversation en cours a commencé ('' = visiteur, null = pas encore de conversation) */
  var root, pk, panel, thread, chipsEl, input, seat;

  function persoOn() {
    var on = PERSO_PUBLIC;
    try {
      var m = /[?&]kikoperso=([01])(&|$)/.exec(location.search);
      if (m) { if (m[1] === '1') localStorage.setItem('kikoperso', '1'); else localStorage.removeItem('kikoperso'); }
      on = on || localStorage.getItem('kikoperso') === '1';
    } catch (e) { /* stockage indisponible */ }
    return on;
  }
  /* Le résumé du compte : en direct dans l'appli, sinon celui que l'appli a gardé (seulement s'il est celui de la session ouverte) */
  function snap() {
    try {
      if (window.KP_KIKO_SNAP) return window.KP_KIKO_SNAP() || null;
      var sess = JSON.parse(localStorage.getItem('klak_session') || 'null');
      var s = JSON.parse(localStorage.getItem('kp_kiko_snap') || 'null');
      return sess && sess.token && s && s.v === 1 && s.u === sess.username ? s : null;
    } catch (e) { return null; }
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  /* Les valeurs qu'un modèle de réponse peut utiliser, tirées du résumé du compte */
  function values(s) {
    var rest = Math.max(0, s.leconsTotal - s.lecons), expert = s.plan === 'expert';
    return {
      prenom: s.prenom, pseudo: s.u, ecole: s.ecole, rang: s.rang, niveau: s.niveau, xp: s.xp, xpReste: s.xpReste,
      lecons: s.lecons, leconsTxt: plural(s.lecons, 'leçon', 'leçons'), leconsTotal: s.leconsTotal,
      restantes: rest, restantesTxt: plural(rest, 'leçon', 'leçons'), gratuites: s.gratuites, gratuitesTotal: s.gratuitesTotal,
      prochaine: s.prochaine, prochaineTitre: s.prochaineTitre, serie: s.serie, serieTxt: plural(s.serie, 'jour', 'jours'),
      mpmMax: s.mpmMax, precMax: s.precMax, mpmDernier: s.mpmDernier, precDernier: s.precDernier,
      expert: expert, prof: s.prof, classe: s.classe, testFait: s.testFait, termine: s.prochaine === 0,
      bloquee: !expert && s.prochaine > 0 && !s.prochaineLibre, gratuitesFinies: s.gratuites >= s.gratuitesTotal
    };
  }
  /* Remplit un modèle : {valeur}, {?x}…{/x} (si x existe), {!x}…{/x} (sinon). Les blocs imbriqués se résolvent du plus profond au plus large. */
  function fill(tpl, v) {
    var rx = /\{([?!])(\w+)\}((?:(?!\{[?!]).)*?)\{\/\2\}/, guard = 0;
    while (rx.test(tpl) && guard++ < 50) tpl = tpl.replace(rx, function (_, kind, k, body) { var on = !!v[k]; return (kind === '?') === on ? body : ''; });
    return tpl.replace(/\{(\w+)\}/g, function (_, k) { return v[k] === undefined || v[k] === null ? '' : esc(v[k]); });
  }
  /* La réponse à donner pour une entrée : personnalisée si on peut, sinon celle du visiteur */
  function answerOf(e) {
    if (e.ac && persoOn()) {
      var s = snap();
      if (s) return s.prof && e.pe ? { a: TEACHER, btn: null } : { a: fill(e.ac, values(s)), btn: e.btnc || null };
    }
    return { a: e.a, btn: e.btn || null };
  }
  function $(s, r) { return (r || root).querySelector(s); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function isOpen() { return root.classList.contains('kk-open'); }

  /* ───────── Le moteur : mots-clés pondérés (les mots rares comptent plus) ───────── */
  var norm = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’]/g, "'").replace(/œ/g, 'oe'); };
  var STOP = {};
  ('le la les un une des de du au aux et ou je tu il on mon ma mes ton ta que qui quoi est ce ca pour pas sur en dans faut peut peux quel quelle quels comment comme combien pourquoi avec sans ne se qu si ai suis veux voudrais besoin trouve fais fait faire cette tout tous plus moins aussi autre autres meme tres bien')
    .split(' ').forEach(function (w) { STOP[w] = 1; });
  var OFF = /quel temps fait|meteo|blague|recette|football|\bfoot\b|\bfilm|horoscope|bitcoin|capitale|coupe du monde|devoirs? de (maths?|francais|histoire|physique)|aide.moi pour mes devoirs|chanson|raconte.moi|dis.moi une/;

  function kwRx(k) {
    if (k.indexOf('+') >= 0) { var rs = k.split('+').map(kwRx); return { test: function (t) { return rs.every(function (r) { return r.test(t); }); } }; }
    k = norm(k);
    var long = k.length >= 6;
    k = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
    return new RegExp('(^|[^a-z0-9])' + k + (long ? '[a-z0-9]*' : 's?') + '(?=[^a-z0-9]|$)');
  }
  function qTokens(q) {
    var seen = {}, out = [];
    norm(q).split(/[^a-z0-9]+/).forEach(function (w) { if (w.length >= 3 && !STOP[w] && !seen[w]) { seen[w] = 1; out.push(w); } });
    return out;
  }
  function index() {
    var df = {};
    KB.forEach(function (e) {
      var seen = {}; e.wk = [];
      e.kw.map(norm).forEach(function (k) { if (!STOP[k] && !seen[k]) { seen[k] = 1; e.wk.push(k); } });
      e.wq = qTokens(e.q).filter(function (w) { return e.wk.indexOf(w) < 0; });
      e.wk.concat(e.wq).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
    });
    var idf = function (w) { return Math.log(1 + KB.length / df[w]); };
    KB.forEach(function (e) {
      e.rx = e.wk.map(function (k) { return [kwRx(k), idf(k) * (k.indexOf('+') >= 0 ? 1.6 : 1 + 0.25 * (k.split(' ').length - 1))]; })
        .concat(e.wq.map(function (k) { return [kwRx(k), idf(k) * 0.7]; }));
    });
    KBID = {}; KB.forEach(function (e) { KBID[e.id] = e; });
  }
  function find(text) {
    var n = norm(text).trim(), i, e;
    for (i = 0; i < KB.length; i++) { e = KB[i]; if (norm(e.q) === n || (e.chip && norm(e.chip) === n)) return e; }
    var pm = /^(mon|ma|mes) (abonnement|facture|compte|score|progression|statistiques|stats)$/.exec(n);
    if (pm) { /* « mon abonnement » tout court : avec un compte et la personnalisation, on répond ; sinon, réponse « je ne vois pas ton compte » */
      var go = { abonnement: 'je-suis-en-expert-ou-en-gratuit', compte: 'tu-sais-qui-je-suis', score: 'quelle-est-ma-meilleure-vitesse', progression: 'ou-en-est-ma-progression', statistiques: 'ou-en-est-ma-progression', stats: 'ou-en-est-ma-progression' };
      return persoOn() && snap() && go[pm[2]] ? KBID[go[pm[2]]] : null;
    }
    if (OFF.test(n) && !/keypace|kiko|taper|dactylo|clavier|mpm|frappe/.test(n)) return null;
    if (/^(bonjour|salut|hello|coucou|hey|bonsoir)\b/.test(n) && n.split(/\s+/).length <= 3) return KBID.bonjour;
    var best = null, top = 0, perso = persoOn(), boost = perso && snap() ? 1.4 : 1; /* connecté : une question sur « mon compte » passe avant sa cousine générale */
    KB.forEach(function (x) { if (x.ac && !perso) return; var sc = 0; x.rx.forEach(function (p) { if (p[0].test(n)) sc += p[1]; }); if (x.ac) sc *= boost; if (sc > top) { top = sc; best = x; } });
    return top >= 2 ? best : null;
  }
  function fallbackFor(text) {
    var n = norm(text);
    if (/\b(mon|ma|mes)\b.*(abonnement|compte|facture|score|progression|stats|statistiques|paiement)/.test(n)) return SPECIAL.personal;
    if (/avocat|juridique|litige|tribunal|plainte|proces|droit\b/.test(n)) return SPECIAL.legal;
    if (OFF.test(n) || /president|musique/.test(n)) return SPECIAL.offtopic;
    return SPECIAL.unknown;
  }

  /* Suggestions de départ selon la page où l'on se trouve (l'appli change d'adresse sans recharger : on relit à chaque fois) */
  function pageKey() {
    var p = (location.pathname.replace(/\/$/, '') || '/').toLowerCase();
    if (/^\/(fr\/)?(ecoles|etablissements)/.test(p)) return 'ecoles';
    if (/^\/(cgv|conditions|confidentialite|cookies|mentions-legales)/.test(p)) return 'legal';
    if (/progres/.test(p)) return 'progres';
    if (/test/.test(p)) return 'test';
    if (/jeu/.test(p)) return 'jeux';
    if (/cours|lecon|dactylographie|guide/.test(p)) return 'cours';
    return 'home';
  }
  function nextChips() {
    var todo = function (id) { return !st.asked[id]; };
    var follow = ((st.last && st.last.suite) || []).filter(todo).slice(0, 3);
    var same = KB.filter(function (e) { return !e.hide && e.cat === st.cat && todo(e.id); }).map(function (e) { return e.id; }).slice(0, follow.length ? 1 : 2);
    var sn = persoOn() && snap();
    var pers = sn && !sn.prof && !st.last ? (PAGES.connecte || []).filter(todo).slice(0, 2) : [];
    var all = follow.concat(pers, same, (PAGES[pageKey()] || []).filter(todo), PAGES.home.filter(todo));
    return all.filter(function (id, i) { return all.indexOf(id) === i; }).slice(0, 4);
  }
  var label = function (e) { return e.chip || e.q; };

  /* ───────── La base de réponses : chargée à la première ouverture ───────── */
  function loadKB() {
    if (KB) return Promise.resolve(true);
    if (loading) return loading;
    loading = fetch(KB_URL).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      KB = d.kb; PAGES = d.pages; SPECIAL = d.special; index(); return true;
    }).catch(function () { loading = null; return false; });
    return loading;
  }

  /* ───────── La bulle ───────── */
  function scrollEnd() { thread.scrollTop = thread.scrollHeight; }
  function put(n) { thread.insertBefore(n, chipsEl); scrollEnd(); }
  function typeInto(node, html, speed) {
    return new Promise(function (res) {
      st.skip = false;
      if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) { node.innerHTML = html; scrollEnd(); res(); return; }
      var toks = html.match(/<[^>]+>|[\s\S]/g) || [], i = 0, out = '';
      (function tick() {
        if (st.skip || i >= toks.length) { node.innerHTML = html; scrollEnd(); res(); return; }
        var last = '';
        while (i < toks.length) { var t = toks[i++]; out += t; if (t[0] !== '<') { last = t; break; } }
        node.innerHTML = out + '<span class="kk-cur"></span>'; scrollEnd();
        setTimeout(tick, speed + (/[.!?…:]/.test(last) ? 110 : /,/.test(last) ? 45 : 0));
      })();
    });
  }
  function chipsRender(list) {
    chipsEl.classList.remove('kk-show');
    chipsEl.innerHTML = list.map(function (id) { return '<button type="button" class="kk-chip" data-id="' + esc(id) + '">' + esc(label(KBID[id])) + '</button>'; }).join('');
    void chipsEl.offsetWidth;
    if (list.length) chipsEl.classList.add('kk-show');
    setTimeout(scrollEnd, 80); setTimeout(scrollEnd, 500);
  }
  function think(on) {
    var n = $('.kk-think', thread);
    if (on && !n) { n = document.createElement('div'); n.className = 'kk-msg kk-bot kk-think'; n.innerHTML = '<span class="kk-dots"><i></i><i></i><i></i></span>'; put(n); }
    if (!on && n) n.remove();
  }
  function btnHtml(btn) {
    return '<a class="kk-btn" href="' + esc(btn.h) + '">' + esc(btn.l) + ' <span aria-hidden="true">→</span></a>';
  }
  function addMe(text) { var m = document.createElement('div'); m.className = 'kk-msg kk-me'; m.textContent = text; put(m); }
  async function botSay(html, btn, instant) {
    var node = document.createElement('div'); node.className = 'kk-msg kk-bot'; put(node);
    if (instant) node.innerHTML = html;
    else { seat.classList.add('kk-talking'); await typeInto(node, html, html.length > 170 ? 7 : html.length > 90 ? 11 : 15); }
    if (btn) { node.insertAdjacentHTML('beforeend', btnHtml(btn)); scrollEnd(); }
    seat.classList.remove('kk-talking');
  }
  async function ask(text, id) {
    text = text.trim();
    if (!text || st.busy || !KB) return;
    st.busy = true; chipsEl.innerHTML = ''; addMe(text);
    await wait(250); think(true); await wait(700 + Math.random() * 400); think(false);
    var hit = id ? KBID[id] : find(text);
    st.last = hit || null; st.lastQ = text;
    if (hit) { st.asked[hit.id] = 1; if (!hit.hide) st.cat = hit.cat; }
    var r = hit ? answerOf(hit) : fallbackFor(text);
    st.log.push({ r: 'me', h: esc(text) }, { r: 'bot', h: r.a, b: r.btn || null });
    save();
    await botSay(r.a, r.btn);
    if (!hit && r.chips) { st.cat = null; chipsRender(r.chips); } else chipsRender(nextChips());
    st.busy = false;
  }
  function greeting() {
    var s = persoOn() && snap();
    return s && s.prenom ? GREET.replace('Salut !', 'Salut ' + esc(s.prenom) + ' !') : GREET;
  }
  function curWho() { var s = persoOn() && snap(); return s && s.u ? s.u : ''; }
  async function greet() {
    st.busy = true; who = curWho();
    var g = greeting();
    await botSay(g);
    st.log.push({ r: 'bot', h: g, b: null }); save();
    chipsRender(nextChips()); st.busy = false;
  }

  /* La conversation survit au changement de page (sessionStorage : elle disparaît à la fermeture de l'onglet) */
  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ log: st.log.slice(-30), asked: st.asked, last: st.last && st.last.id, cat: st.cat, q: st.lastQ, u: who || '' })); } catch (e) { /* stockage indisponible : tant pis */ }
  }
  function restore() {
    var d; try { d = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) { d = null; }
    if (!d || !d.log || !d.log.length) return false;
    st.log = d.log; st.asked = d.asked || {}; st.cat = d.cat || null; st.last = d.last && KBID[d.last] || null; st.lastQ = d.q || null; who = d.u || '';
    d.log.forEach(function (m) {
      if (m.r === 'me') { var me = document.createElement('div'); me.className = 'kk-msg kk-me'; me.innerHTML = m.h; thread.insertBefore(me, chipsEl); }
      else { var b = document.createElement('div'); b.className = 'kk-msg kk-bot'; b.innerHTML = m.h + (m.b ? btnHtml(m.b) : ''); thread.insertBefore(b, chipsEl); }
    });
    chipsRender(nextChips()); thread.style.scrollBehavior = 'auto'; scrollEnd(); thread.style.scrollBehavior = '';
    return true;
  }

  /* Connexion ou déconnexion pendant que la conversation est ouverte : Kiko s'en aperçoit. À la connexion il le dit, remet ses questions
     perso à disposition et répond à la dernière question sur le compte ; à la déconnexion ou au changement de compte, il repart de zéro. */
  async function welcomeBack() {
    st.busy = true; chipsEl.innerHTML = '';
    var s = snap(), shown = isOpen();
    var h = 'Ah, je vois que tu es connecté' + (s && s.prenom ? ', ' + esc(s.prenom) : '') + ' ! ' + (s && s.prof ? 'Je peux maintenant te renseigner sur ton compte.' : 'Je peux maintenant te répondre sur ta progression, ta vitesse ou ta prochaine leçon.');
    Object.keys(st.asked).forEach(function (id) { if (KBID[id] && KBID[id].ac) delete st.asked[id]; });
    var again = st.lastQ && find(st.lastQ); if (again && !again.ac) again = null;
    st.log.push({ r: 'bot', h: h, b: null });
    await botSay(h, null, !shown);
    if (again) {
      var r = answerOf(again); st.last = again; st.asked[again.id] = 1;
      st.log.push({ r: 'bot', h: r.a, b: r.btn || null });
      await botSay(r.a, r.btn, !shown);
    } else st.last = null;
    save(); chipsRender(nextChips()); st.busy = false;
  }
  function resetConv() {
    Array.prototype.slice.call(thread.querySelectorAll('.kk-msg')).forEach(function (n) { n.remove(); });
    chipsEl.innerHTML = '';
    st.log = []; st.asked = {}; st.last = null; st.cat = null; st.lastQ = null; st.seeded = false; who = null;
    try { sessionStorage.removeItem(STORE); } catch (e) { /* tant pis */ }
    if (isOpen()) { st.seeded = true; greet(); }
  }
  function checkWho() {
    if (who === null || !st.seeded || st.busy || !KB) return;
    var w = curWho();
    if (w === who) return;
    var prev = who; who = w;
    if (w && !prev) welcomeBack(); else resetConv();
  }

  async function open() {
    if (isOpen() || root.classList.contains('kk-away')) return;
    root.classList.add('kk-open'); pk.setAttribute('aria-expanded', 'true'); lift();
    var ok = await loadKB();
    if (!isOpen()) return;
    if (!st.seeded) {
      st.seeded = true;
      if (!ok) { await wait(900); await botSay(LOADFAIL); st.seeded = false; return; }
      if (restore()) checkWho(); else setTimeout(function () { if (isOpen()) greet(); }, 950);
    } else if (ok && !st.busy) { checkWho(); if (!st.busy) chipsRender(nextChips()); }
    setTimeout(function () { if (isOpen() && !matchMedia('(pointer:coarse)').matches) input.focus({ preventScroll: true }); }, 1100);
  }
  function close(giveFocus) {
    root.classList.remove('kk-open'); pk.setAttribute('aria-expanded', 'false');
    if (giveFocus) pk.focus({ preventScroll: true }); else if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur();
  }

  /* ───────── Mise en place ───────── */
  function build() {
    root = document.createElement('div');
    root.id = 'kk';
    root.setAttribute('data-side', document.documentElement.getAttribute('data-kiko-side') === 'left' ? 'left' : 'right');
    root.hidden = true;
    root.innerHTML =
      '<button type="button" class="kk-pk" aria-label="Poser une question à Kiko" aria-expanded="false" aria-controls="kk-panel">' +
        '<span class="kk-door"><span class="kk-flip"><img class="kk-pk-img" src="' + IMG + 'keypace-kiko-porte.webp" alt="" width="131" height="226" decoding="async"></span></span>' +
        '<span class="kk-tag">Une <b>question</b> ?</span>' +
      '</button>' +
      '<div class="kk-panel" id="kk-panel" role="dialog" aria-label="Kiko, l\'assistant de KeyPace">' +
        '<div class="kk-bubble"><div class="kk-in">' +
          '<div class="kk-head"><span class="kk-av"><img src="' + IMG + 'keypace-kiko-avatar.webp" alt="" decoding="async"></span>' +
            '<div><div class="kk-name">Kiko</div><div class="kk-sub">mascotte KeyPace · en ligne</div></div>' +
            '<button type="button" class="kk-x" aria-label="Fermer">✕</button></div>' +
          '<div class="kk-thread" aria-live="polite"><div class="kk-chips"></div></div>' +
          '<form class="kk-form"><input type="text" placeholder="Écris ta question à Kiko…" autocomplete="off" aria-label="Ta question" maxlength="200"><button type="submit" aria-label="Envoyer">↑</button></form>' +
        '</div>' +
        '<svg class="kk-tail" viewBox="0 0 48 32" aria-hidden="true"><path d="M3 0C6 15 18 26 44 31 32 22 30 11 36 0Z" fill="#fff"/><path d="M3 0C6 15 18 26 44 31 32 22 30 11 36 0" fill="none" stroke="#E7E1D5" stroke-width="1.5" stroke-linejoin="round"/></svg></div>' +
        '<div class="kk-seat"><div class="kk-seat-in"><span class="kk-spark">✦</span><span class="kk-spark">✦</span>' +
          '<img class="kk-seat-img" src="' + IMG + 'keypace-kiko-nuage.webp" alt="" width="332" height="338" decoding="async"></div></div>' +
      '</div>';
    document.body.appendChild(root);
    pk = $('.kk-pk'); panel = $('.kk-panel'); thread = $('.kk-thread'); chipsEl = $('.kk-chips'); input = $('.kk-form input'); seat = $('.kk-seat');

    pk.addEventListener('click', open);
    pk.addEventListener('pointerenter', loadKB); pk.addEventListener('focus', loadKB);
    $('.kk-x').addEventListener('click', function () { close(true); });
    $('.kk-form').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; ask(v); });
    root.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest('.kk-chip');
      if (c && KBID && KBID[c.dataset.id]) { ask(label(KBID[c.dataset.id]), c.dataset.id); return; }
      if (e.target.closest && e.target.closest('.kk-msg.kk-bot')) st.skip = true; // un clic sur sa bulle : le texte s'affiche en entier
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen()) { close(true); } });
  }

  /* Au-dessus de la bannière de cookies tant qu'elle est là */
  function lift() {
    var b = document.getElementById('cookie-consent-banner');
    root.style.setProperty('--kk-lift', b ? b.offsetHeight + 'px' : '0px');
  }
  /* Se cache pendant une frappe ou un jeu, et quand l'interface n'est pas en français */
  function langOk() { try { return !window.KPI18n || window.KPI18n.lang() === 'fr'; } catch (e) { return true; } }
  function busy() {
    var b = false;
    try { b = !!(window.KP_KIKO_BUSY && window.KP_KIKO_BUSY()); } catch (e) { b = false; }
    return b || !langOk();
  }
  function watch() {
    var away = busy();
    if (away !== root.classList.contains('kk-away')) {
      root.classList.toggle('kk-away', away);
      if (away && isOpen()) close(false);
    }
    lift(); checkWho();
  }

  function start() {
    if (document.getElementById('kk')) return;
    persoOn(); // enregistre ?kikoperso=1 / 0 dès l'arrivée sur la page
    var link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = '/kiko.css';
    link.onload = function () { build(); root.hidden = false; watch(); setInterval(function () { if (!document.hidden) watch(); }, 700); };
    document.head.appendChild(link);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  /* load / answer : pour scripts/kiko-test.js (le test des phrases libres), sans interface */
  window.KPKiko = {
    open: function () { if (root) open(); }, close: function () { if (root) close(false); },
    find: function (t) { return KB ? find(t) : null; },
    load: function (d) { if (d) { KB = d.kb; PAGES = d.pages; SPECIAL = d.special; index(); return Promise.resolve(true); } return loadKB(); },
    answer: function (t) { var h = find(t); return h ? { q: h.q, id: h.id, r: answerOf(h) } : { q: null, r: fallbackFor(t) }; }
  };
})();
