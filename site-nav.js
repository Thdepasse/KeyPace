/* En-tête et pied de page des pages HTML séparées de l'appli (établissements, guides, pages légales,
   modules…) : les mêmes que dans l'appli (index.html : nav#main-nav, voir aussi updateNavUser, et footer).
   Une seule source pour toutes ces pages, au lieu d'une copie par page.
   Usage, juste après <body> :
     <nav id="main-nav" data-site="be" data-active="ecoles"></nav>
     <script src="/site-nav.js"></script>
   et, à la fin de la page : <footer id="site-footer"></footer>
   data-site="fr" : liens de la France (accueil, cours et établissements /fr).
   L'état connecté vient de la session gardée par l'appli (localStorage 'klak_session') : même badge,
   avatar et boutons. Le drapeau (pays et langue) et la pastille du clavier règlent les mêmes valeurs
   que l'appli (kp_region, kp_lang, kp_ui, kp_kb_layout, kp_accents). Si l'en-tête ou le pied de page
   de l'appli change, reporter le changement ici et dans site-nav.css. */
(function () {
  var nav = document.getElementById('main-nav');
  if (!nav) return;
  var fr = nav.getAttribute('data-site') === 'fr';
  var active = nav.getAttribute('data-active') || '';
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var S = fr
    ? { home: '/fr', ecoles: '/fr/ecoles', lessons: '/fr/cours-dactylo-en-ligne',
        menu: [['/fr/ecoles', 'École et collège, lycée'], ['/fr/dactylographie-college', 'Collège'], ['/fr/dactylographie-lycee', 'Lycée']] }
    : { home: '/accueil', ecoles: '/ecoles', lessons: '/cours-dactylo-en-ligne',
        menu: [['/dactylographie-tronc-commun', 'Tronc commun'], ['/dactylographie-general-transition', 'Général ou transition'], ['/dactylographie-qualifiant', 'Qualifiant'], ['/dactylographie-superieur', 'Supérieur et adultes']] };
  var link = function (key, href, label, id) {
    return '<a class="nav-link' + (active === key ? ' active' : '') + '"' + (id ? ' id="' + id + '"' : '') + ' href="' + href + '">' + label + '<span class="underline"></span></a>';
  };
  var sess = {};
  try { sess = JSON.parse(localStorage.getItem('klak_session') || '{}') || {}; } catch (e) { sess = {}; }
  var user = sess.token && sess.username ? String(sess.username) : '';
  var role = sess.role || '';
  var teacher = role === 'prof' || role === 'admin', admin = role === 'admin';

  var links = '';
  if (!admin) links += link('home', S.home, 'Accueil', 'nav-home');
  // « Établissements » présente l'offre aux écoles : visiteurs seulement, comme dans l'appli.
  if (!user) links += '<div class="nav-dropdown">' + link('ecoles', S.ecoles, 'Établissements')
    + '<div class="nav-dropdown-menu">' + S.menu.map(function (m) { return '<a href="' + m[0] + '">' + m[1] + '</a>'; }).join('') + '</div></div>';
  // Téléphone sans clavier (même règle que isMobileLayout dans l'appli) : pas de Test, Cours, Jeux (la frappe se fait
  // sur ordinateur ou tablette avec clavier), ni de drapeau et de pastille clavier ; Progrès seulement pour un élève.
  var phone = false;
  try { phone = matchMedia('(max-width:768px)').matches && !matchMedia('(any-pointer:fine)').matches; } catch (e) {}
  if (!teacher && phone) {
    if (user) links += link('stats', '/progres', 'Progrès');
    if (user && (sess.institutionName || sess.hasClass)) links += link('classes', '/classe', 'Classe');
  } else if (!teacher) {
    links += link('test', '/test', 'Test')
      + link('lessons', S.lessons, 'Cours') + link('games', '/jeux-dactylo-en-ligne', 'Jeux') + link('stats', '/progres', 'Progrès');
    if (user && (sess.institutionName || sess.hasClass)) links += link('classes', '/classe', 'Classe');
  } else if (!admin) {
    links += link('classes', '/classe', 'Gestion de classes');
  }

  // Drapeau (pays et langue) et pastille du clavier, comme dans l'appli (kpRegionRender, kpKbChipRender).
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var FLAG = {
    be: '<svg viewBox="0 0 3 2" xmlns="http://www.w3.org/2000/svg" focusable="false"><rect width="1" height="2" fill="#000"/><rect x="1" width="1" height="2" fill="#FAE042"/><rect x="2" width="1" height="2" fill="#ED2939"/></svg>',
    fr: '<svg viewBox="0 0 3 2" xmlns="http://www.w3.org/2000/svg" focusable="false"><rect width="1" height="2" fill="#0055A4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#EF4135"/></svg>'
  };
  var region = fr ? 'fr' : (get('kp_region') === 'fr' ? 'fr' : 'be');
  var REGION_NAME = { be: 'Belgique', fr: 'France' };
  var item = function (on, inner, attrs) {
    return '<button type="button" role="menuitemradio" aria-checked="' + (on ? 'true' : 'false') + '" class="nav-region-item" ' + attrs + '>' + inner + '<span class="nav-region-tick" aria-hidden="true">✓</span></button>';
  };
  var regionTitle = 'Pays et langue : ' + REGION_NAME[region] + ', Français';
  var regionHtml = '<div class="nav-region" id="nav-region"><button type="button" class="nav-region-btn" id="nav-region-btn" aria-haspopup="true" aria-expanded="false" aria-controls="nav-region-menu" aria-label="' + regionTitle + '" title="' + regionTitle + '">'
    + '<span class="nav-region-flag" aria-hidden="true">' + FLAG[region] + '</span><span class="nav-region-caret" aria-hidden="true"><svg viewBox="0 0 10 6" width="10" height="6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1l4 4 4-4"/></svg></span></button>'
    + '<div class="nav-region-menu" id="nav-region-menu" role="dialog" aria-label="Pays et langue" hidden>'
    + '<div class="nav-region-title">Pays</div>'
    + ['be', 'fr'].map(function (id) { return item(id === region, '<span class="nav-region-flag" aria-hidden="true">' + FLAG[id] + '</span><span>' + REGION_NAME[id] + '</span>', 'data-region="' + id + '"'); }).join('')
    + '<div class="nav-region-title">Langue</div>'
    + item(true, '<span>Français</span>', 'data-lang="fr"') + item(false, '<span>English</span>', 'data-lang="en"')
    + '<div class="nav-region-note">D\'autres pays et langues arrivent bientôt.</div></div></div>';
  var KB = { fr: 'Français', be: 'Belge', mac: 'Mac', nf: 'Norme NF Z71-300' }, KB_SHORT = { fr: 'Français', be: 'Belge', mac: 'Mac', nf: 'NF' };
  var kb = get('kp_kb_layout');
  var qwerty = !!kb && !KB[kb];
  if (!kb || (!qwerty && !KB[kb])) kb = region === 'be' ? 'be' : 'fr';
  var accents = get('kp_accents') === 'tolerant' ? 'tolerant' : 'exact';
  var kbFull = qwerty ? 'QWERTY' : 'AZERTY, ' + KB[kb];
  var kbHtml = '<div class="nav-region nav-kb" id="nav-kb"><button type="button" class="nav-region-btn nav-kb-btn" id="nav-kb-btn" aria-haspopup="true" aria-expanded="false" aria-controls="nav-kb-menu" aria-label="Mon clavier : ' + kbFull + '" title="Mon clavier : ' + kbFull + ' (cliquer pour changer)">'
    + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" width="16" height="16" aria-hidden="true" style="flex-shrink:0"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10"/></svg>'
    + '<span id="nav-kb-text"><b>' + (qwerty ? 'QWERTY' : 'AZERTY') + '</b>' + (qwerty ? '' : '<span class="kbc-var"> · ' + KB_SHORT[kb] + '</span>') + '</span><span class="nav-region-caret" aria-hidden="true"><svg viewBox="0 0 10 6" width="10" height="6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1 1l4 4 4-4"/></svg></span></button>'
    + '<div class="nav-region-menu nav-kb-menu" id="nav-kb-menu" role="dialog" aria-label="Mon clavier" hidden>'
    + (qwerty ? '<div class="nav-region-note">Ton clavier QWERTY se règle dans l\'appli.</div>'
      : '<div class="nav-region-title">Disposition AZERTY</div><div class="kbc-variants">' + Object.keys(KB).map(function (id) { return '<button type="button" class="settings-btn' + (id === kb ? ' active' : '') + '" data-kb="' + id + '">' + KB[id] + '</button>'; }).join('') + '</div>')
    + '<div class="nav-region-title">Accents</div><div class="kbc-variants">'
    + '<button type="button" class="settings-btn' + (accents === 'exact' ? ' active' : '') + '" data-acc="exact">Exigés</button><button type="button" class="settings-btn' + (accents === 'tolerant' ? ' active' : '') + '" data-acc="tolerant">Tolérés</button></div>'
    + '<div class="nav-region-note">Exigés : tu apprends à taper é, è, ê… Tolérés : la lettre sans accent est acceptée.</div>'
    + (user || qwerty ? '<a class="nav-region-item" href="/?settings=1">Tous les réglages…</a>' : '')
    + '</div></div>';

  var right;
  if (!user) {
    right = '<div class="nav-guest"><a class="nav-login-btn" href="/?auth=login">Se connecter</a><a class="nav-signup-btn" href="/?auth=register">Créer un compte</a></div>';
  } else {
    var plan = sess.plan === 'expert' ? 'expert' : 'free';
    var badge = teacher ? '<span class="nav-plan-badge etab">' + (admin ? 'ÉTABLISSEMENT' : 'ENSEIGNANT') + '</span>'
      : '<span class="nav-plan-badge ' + plan + '">' + (plan === 'expert' ? 'EXPERT' : 'GRATUIT') + '</span>';
    right = '<div class="nav-user">' + badge
      + '<a class="nav-avatar" href="/?settings=1" title="Réglages" aria-label="Réglages de ' + esc(user) + '">' + esc(user.charAt(0).toUpperCase()) + '</a>'
      + (plan !== 'expert' && !teacher ? '<a class="nav-upgrade-btn" href="/?upgrade=1">Passer Expert</a>' : '')
      + '<button type="button" class="nav-logout" id="nav-logout">Déconnexion</button></div>';
  }

  nav.className = user ? 'is-logged kb-logged' : '';
  nav.innerHTML = '<div class="nav-inner">'
    + '<a class="nav-logo" href="' + S.home + '" aria-label="KeyPace, accueil"><div class="nav-logo-icon">K</div><div class="nav-logo-name">KeyPace</div></a>'
    + '<div class="nav-links" id="site-nav-links">' + links + '</div>'
    + '<div class="nav-spacer"></div>' + (phone ? '' : regionHtml + kbHtml) + right
    + (admin ? '' : '<button type="button" class="nav-burger" id="site-nav-burger" aria-label="Menu" aria-expanded="false" aria-controls="site-nav-links">☰</button>')
    + '</div>';

  // Menu hamburger (téléphone) : s'ouvre au bouton, se ferme au clic ailleurs.
  var list = document.getElementById('site-nav-links'), burger = document.getElementById('site-nav-burger');
  if (burger) burger.addEventListener('click', function (e) {
    e.stopPropagation();
    var open = list.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', function (e) {
    if (list.classList.contains('open') && !list.contains(e.target)) { list.classList.remove('open'); if (burger) burger.setAttribute('aria-expanded', 'false'); }
  });

  // Menus du drapeau et du clavier : un seul ouvert à la fois, fermés au clic ailleurs ou par Échap.
  var menus = phone ? [] : [['nav-region-btn', 'nav-region-menu'], ['nav-kb-btn', 'nav-kb-menu']].map(function (x) { return [document.getElementById(x[0]), document.getElementById(x[1])]; });
  var close = function (refocus) { menus.forEach(function (m) { if (!m[1].hidden && refocus) m[0].focus(); m[1].hidden = true; m[0].setAttribute('aria-expanded', 'false'); }); };
  menus.forEach(function (m) {
    m[0].addEventListener('click', function (e) {
      e.stopPropagation();
      var was = !m[1].hidden; close(false); if (was) return;
      m[1].hidden = false; m[0].setAttribute('aria-expanded', 'true');
      var first = m[1].querySelector('[aria-checked="true"],.active,button'); if (first) first.focus();
    });
    m[1].addEventListener('click', function (e) { e.stopPropagation(); });
  });
  document.addEventListener('click', function () { close(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
  // Pays : ouvre l'accueil de ce pays (la France a sa propre adresse, /fr). Langue anglaise : la version anglaise du site.
  if (menus.length) menus[0][1].addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var r = b.getAttribute('data-region'), l = b.getAttribute('data-lang');
    if (r) { set('kp_region', r); set('kp_lang', 'fr'); close(false); if (r !== region) location.assign(r === 'fr' ? '/fr' : '/'); return; }
    if (l === 'en') { set('kp_ui', 'en'); location.assign('/en'); return; }
    if (l === 'fr') close(false);
  });
  // Clavier : mêmes réglages que la pastille de l'appli, gardés dans ce navigateur.
  if (menus.length) menus[1][1].addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.getAttribute('data-kb'), a = b.getAttribute('data-acc');
    if (k) { set('kp_kb_layout', k); set('kp_kb_layout_azerty', k); kb = k; }
    if (a) set('kp_accents', a);
    b.parentNode.querySelectorAll('.settings-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
    if (k) {
      var t = document.getElementById('nav-kb-text'); if (t) t.innerHTML = '<b>AZERTY</b><span class="kbc-var"> · ' + KB_SHORT[k] + '</span>';
      var full = 'AZERTY, ' + KB[k]; menus[1][0].setAttribute('aria-label', 'Mon clavier : ' + full); menus[1][0].title = 'Mon clavier : ' + full + ' (cliquer pour changer)';
    }
  });

  // Pied de page : le même que l'appli. Écrit dès que la page est lue (le script est placé avant le pied de page).
  var footer = function () {
    var f = document.getElementById('site-footer');
    if (!f || f.getAttribute('data-done')) return;
    var L = [['/a-propos', 'À propos'], ['/guide', 'Guides'], ['/comparatif', 'Comparatif'], ['/ebook-gratuit-dactylographie', 'E-book gratuit'], ['/conditions', 'Conditions d\'utilisation'], ['/cgv', 'CGV'], ['/confidentialite', 'Confidentialité'], ['/cookies', 'Cookies'], ['/mentions-legales', 'Mentions légales'], ['mailto:contact@keypace.be', 'Contact']];
    f.setAttribute('data-done', '1');
    f.innerHTML = '<div class="footer-inner"><div class="footer-logo"><span class="flogo-icon">K</span> KeyPace <span class="footer-tag">Dactylo AZERTY en français</span></div>'
      + '<div class="footer-links">' + L.map(function (x) { return '<a href="' + x[0] + '">' + x[1] + '</a>'; }).join('') + '<a href="/cookies" data-cookie-manage>Gérer mes cookies</a></div>'
      + '<div class="footer-copy">© ' + new Date().getFullYear() + ' KeyPace</div></div>';
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', footer); else footer();

  // Déconnexion : comme dans l'appli, le jeton est aussi invalidé côté serveur.
  var out = document.getElementById('nav-logout');
  if (out) out.addEventListener('click', function () {
    try { fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout', token: sess.token }), keepalive: true }).catch(function () {}); } catch (e) {}
    try { localStorage.removeItem('klak_session'); } catch (e) {}
    location.reload();
  });
})();
