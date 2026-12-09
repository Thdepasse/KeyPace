/* Module « Ranger et retrouver ses fichiers » : même moteur que les modules données, mail et CV. Rien de ce que l'élève tape n'est envoyé ni enregistré.
   Tous les exemples (noms de fichiers, dossiers, personnes) sont inventés pour l'exercice. */

/* =====================  FICHE QUI SE REMPLIT, UNE LIGNE PAR RÈGLE  ===================== */
const GRILLE = [
  { k:'nommer', t:"Un nom clair", q:"Le nom dit ce que contient le fichier." },
  { k:'nommer', t:"Un nom propre", q:"Sans espace, sans accent, sans signe interdit." },
  { k:'nommer', t:"La date en premier", q:"Année, mois, jour : les fichiers se rangent dans l'ordre." },
  { k:'ranger', t:"Un dossier par sujet", q:"Pas tout en vrac sur le bureau." },
  { k:'gestes', t:"Les gestes de mon appareil", q:"Créer, renommer, déplacer, supprimer, retrouver." },
  { k:'cloud', t:"Où est mon fichier ?", q:"Sur l'appareil, dans le cloud, ou les deux." }
];

/* =====================  QUIZ FINAL  ===================== */
const BANK = () => [
  { part:1, q:"Quel nom de fichier se retrouve le plus facilement ?", o:["2026-05-12_photo-chien.jpg","IMG_0042.jpg","nouveau fichier (2).jpg"], a:0, why:"Il dit ce que contient le fichier et quand il a été fait." },
  { part:1, q:"Quel nom respecte les règles ?", o:["2026-06-03_expose-volcans.docx","exposé final.docx","expose volcans 3 juin.docx"], a:0, why:"Pas d'espace, pas d'accent, et la date en premier." },
  { part:1, q:"Pourquoi mettre la date en premier, sous la forme année-mois-jour ?", o:["Les fichiers se rangent dans l'ordre du temps","Parce que c'est plus joli","Pour que le fichier prenne moins de place"], a:0, why:"2026-03-05 vient avant 2026-04-14 : la liste se trie toute seule." },
  { part:2, q:"Tu as trente fichiers en vrac sur le bureau. Que fais-tu ?", o:["Je les range dans des dossiers par sujet","Je les laisse : je les retrouverai bien","Je les renomme tous « doc »"], a:0, why:"Un dossier par sujet permet de retrouver sans tout ouvrir." },
  { part:2, q:"Lequel de ces noms de dossier donne une idée de son contenu ?", o:["Photos-vacances","Truc","Divers2"], a:0, why:"Un nom de dossier court et clair dit ce qu'on y trouve." },
  { part:2, q:"Une photo du chien et un devoir de maths. Où les ranger ?", o:["Dans deux dossiers différents","Ensemble, dans le même dossier","Sur le bureau, sans dossier"], a:0, why:"Chaque sujet a son dossier : ça évite de chercher." },
  { part:3, q:"Tu veux changer le nom d'un fichier. Quel geste ?", o:["Clic droit, puis Renommer","Le supprimer","Le déplacer"], a:0, why:"C'est le même geste sur Windows, sur Mac et sur Chromebook." },
  { part:3, q:"Tu as supprimé un fichier par erreur. Où le retrouver d'abord ?", o:["Dans la corbeille","Dans le cloud","Il est perdu pour toujours"], a:0, why:"Il reste dans la corbeille tant qu'on ne l'a pas vidée." },
  { part:3, q:"Quel geste déplace un fichier dans un dossier ?", o:["Le glisser sur le dossier","Le renommer","Fermer la fenêtre"], a:0, why:"On attrape le fichier, on le lâche sur le dossier." },
  { part:4, q:"Ton appareil tombe en panne. Quel fichier est sûr de rester ?", o:["Celui qui est aussi dans le cloud","Celui qui est sur l'appareil seulement","Aucun"], a:0, why:"Le cloud garde une copie en dehors de l'appareil." },
  { part:4, q:"Qu'est-ce que le cloud ?", o:["Un espace de stockage sur Internet, accessible depuis plusieurs appareils","Une application de météo","Le disque dur de l'ordinateur"], a:0, why:"Les fichiers y sont gardés sur des serveurs, et tu les ouvres où tu veux." },
  { part:4, q:"Un fichier n'existe que sur ton disque dur. Que fais-tu pour ne pas le perdre ?", o:["J'en garde une copie ailleurs, par exemple dans le cloud","Je ne fais rien","Je le renomme"], a:0, why:"Un seul exemplaire, c'est un risque : une copie ailleurs protège." }
];
const FQ_COUNT = 8;

const PARTS = [
  { k:'nommer', n:1, title:"Un bon nom", hl:"bon nom", img:'keypace-perso-nommer-fichier', desc:"Un fichier se retrouve grâce à son nom. Tu compares deux dossiers, puis tu écris trois noms qui se retrouvent tout seuls.", prev:['Trouver un fichier','3 noms à écrire','Règles en direct'] },
  { k:'ranger', n:2, title:"Ranger dans des dossiers", hl:"dossiers", img:'keypace-mascot-beanbag', desc:"Huit fichiers traînent sur le bureau. Tu les glisses dans le bon dossier : un dossier par sujet.", prev:['8 fichiers','3 dossiers'] },
  { k:'gestes', n:3, title:"Les gestes sur ton appareil", hl:"gestes", img:'keypace-mascot-idea', desc:"Créer un dossier, le nommer, y mettre un fichier, le supprimer, le retrouver. Choisis Windows, Mac ou Chromebook : les gestes ne sont pas tout à fait les mêmes.", prev:['Windows','Mac','Chromebook'] },
  { k:'cloud', n:4, title:"Sur l'appareil ou dans le cloud ?", hl:"cloud", img:'keypace-mascot-cheer', desc:"Un fichier est sur ton appareil, dans le cloud, ou les deux. Savoir où il est, c'est savoir s'il survit à une panne.", prev:['1 situation','Appareil ou cloud'] }
];
const hlTitle = p => p.title.replace(p.hl, `<em>${p.hl}</em>`);

const $ = s => document.querySelector(s);
const shuffle = a => a.map(x => [Math.random(), x]).sort((x,y) => x[0]-y[0]).map(x => x[1]);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const store = { get(){ try{ return JSON.parse(localStorage.getItem('kp-fichiers-done')||'{}'); }catch(e){ return {}; } }, set(o){ try{ localStorage.setItem('kp-fichiers-done', JSON.stringify(o)); }catch(e){} } };
let done = store.get(), io = null;
const BEST_KEY = 'kp-fichiers-quiz-best';
const getBest = () => { try{ return +localStorage.getItem(BEST_KEY) || 0; }catch(e){ return 0; } };
const setBest = n => { try{ localStorage.setItem(BEST_KEY, String(n)); }catch(e){} };
const allDone = () => PARTS.every(p => done[p.k]);
function completePart(k){
  done[k] = true; store.set(done);
  const f = $('#finish'), p = PARTS.find(x => x.k === k);
  if (f && '#fichiers/'+p.n === location.hash){ f.textContent = 'Terminée ✓'; f.className = 'btn ok'; const r = $('#restart'); if (r) r.hidden = false; refreshNext(); }
}
function refreshNext(){ const nx = $('#next4'); if (!nx) return; if (allDone()){ nx.textContent = 'Quiz final →'; nx.onclick = () => { location.hash = 'fichiers/quiz'; }; } }
function show(id){ document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === id)); window.scrollTo(0,0); }

function route(){
  if (io){ io.disconnect(); io = null; }
  const h = location.hash.replace('#','');
  if (h === 'fichiers') return renderHub();
  if (h === 'fichiers/quiz') return allDone() ? renderFinalQuiz() : renderHub();
  const m = h.match(/^fichiers\/(\d)$/);
  if (m && PARTS[m[1]-1]) return renderLesson(PARTS[m[1]-1]);
  renderHub();
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g){ if (g.dataset.go === 'cours'){ location.href = '/?view=lessons'; return; } location.hash = g.dataset.go === 'hub' ? 'fichiers' : g.dataset.go; return; }
  if (e.target.id === 'restart'){ const p = PARTS.find(x => '#fichiers/'+x.n === location.hash); if (p) renderLesson(p); return; }
  if (e.target.id === 'reset-all'){ if (confirm("Effacer ta progression dans ce module ? Tu pourras tout refaire depuis le début.")){ done = {}; store.set(done); try{ localStorage.removeItem(BEST_KEY); }catch(err){} renderHub(); } return; }
  if (e.target.id === 'finish'){ const p = PARTS.find(x => '#fichiers/'+x.n === location.hash); if (p){ completePart(p.k); location.hash = 'fichiers'; } }
});

/* ---------------- Grille ---------------- */
function grilleHtml(){
  return `<div class="fz-grille"><h4>Ta fiche du rangement</h4>${GRILLE.map(r => `<div class="fz-g ${done[r.k]?'done':'todo'}"><div class="fz-tick">${done[r.k]?'✓':''}</div><div><b>${r.t}</b><span>${r.q}</span></div></div>`).join('')}</div>`;
}
const REFLEX = ["Un nom qui dit ce que contient le fichier.", "Un dossier par sujet.", "Une copie ailleurs, dans le cloud."];

/* ---------------- Hub ---------------- */
const MINI = {
  nommer:`<div class="fc-mn"><span>2026-05-12_photo-chien.jpg</span><span>IMG_0042.jpg</span></div>`,
  ranger:`<div class="fc-mn f"><span>Ecole</span><span>Photos</span><span>Maison</span></div>`,
  gestes:`<div class="mw"><div class="dots"><i></i><i></i><i></i></div><div class="ml"></div><div class="ml"></div><div class="ml"></div></div>`,
  cloud:`<div class="fc-mn"><span>Appareil</span><span>Cloud</span></div>`
};
function partCard(p){
  const d = done[p.k];
  return `<button class="part ${d?'done':''}" onclick="location.hash='fichiers/${p.n}'">
    <div class="mini">${MINI[p.k]}</div>
    ${d ? '<span class="badge-done">Terminée ✓</span>' : ''}
    <h3>${p.title}</h3><p>${p.desc}</p>
    <div class="prev">${p.prev.map(x => `<span>${x}</span>`).join('')}</div>
    <div class="foot"><span class="dur">Partie ${p.n}</span><span class="cta">${d?'Revoir':'Ouvrir'} →</span></div>
  </button>`;
}
function quizBanner(n){
  const all = n === PARTS.length, best = getBest();
  if (!all) return `<section class="qbanner locked"><img src="/images/keypace-pose-6.webp" alt="">
    <div class="qb-txt"><span class="qb-tag">Quiz final · 🔒 Verrouillé</span><h2>Le quiz des fichiers</h2><p>Termine les 4 parties pour le débloquer. Il reprend tout le module, question après question, au hasard.</p></div>
    <div class="qb-act"><div class="qb-prog"><i style="width:${n/PARTS.length*100}%"></i></div><span style="font-size:12.5px;color:var(--muted)">${n}/${PARTS.length} parties terminées</span></div></section>`;
  return `<section class="qbanner"><img src="/images/keypace-pose-6.webp" alt="">
    <div class="qb-txt"><span class="qb-tag">Module terminé, bravo !</span><h2>Teste-toi avec le quiz <em>des fichiers</em></h2><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties, une à la fois. Tu peux rejouer autant de fois que tu veux.</p>
      <div class="qb-meta"><span>${FQ_COUNT} questions</span><span>Au hasard</span>${best ? `<span>Meilleur score : ${best}/${FQ_COUNT}</span>` : ''}</div></div>
    <div class="qb-act"><button class="btn primary" onclick="location.hash='fichiers/quiz'" style="font-size:16px;padding:14px 26px">Jouer →</button></div></section>`;
}
function renderHub(){
  const n = PARTS.filter(p => done[p.k]).length, all = n === PARTS.length;
  $('#hub-prog').textContent = n + '/' + PARTS.length + ' parties';
  $('#hub-bar').style.width = (n/PARTS.length*100) + '%';
  $('#hub-meta').innerHTML = `<div class="ring" style="--p:${n/PARTS.length*100}"><i>${n}/${PARTS.length}</i></div><span>parties terminées</span>${n ? '<button class="linkbtn" id="reset-all">Réinitialiser ma progression</button>' : ''}`;
  const nextK = all ? null : (PARTS.find(p => !done[p.k]) || {}).k, mascots = ['books','beanbag','idea','cheer'];
  $('#parts-host').innerHTML = `<div class="road">${PARTS.map((p,i) => `
    <div class="stop ${done[p.k]?'done':''} ${p.k===nextK?'next':''}">
      ${partCard(p)}
      <div class="node">${done[p.k] ? '✓' : p.n}</div>
      <div class="side">${p.k===nextK ? `<img src="/images/keypace-mascot-${mascots[i]}.webp" alt=""><span class="bubble">${n ? 'Tu en es là !' : 'Commence ici !'}</span>` : ''}</div>
    </div>`).join('')}</div>
    <div class="fz-hubgrille">${grilleHtml()}${all ? `<div class="fz-reflex">${REFLEX.map(r => `<div>${r}</div>`).join('')}</div>` : ''}</div>${quizBanner(n)}`;
  show('v-hub');
}

/* ---------------- Quiz final ---------------- */
function drawFinalDeck(){
  const bank = shuffle(BANK()), deck = [];
  [1,2,3,4].forEach(pt => bank.filter(q => q.part === pt).slice(0,2).forEach(q => deck.push(q)));
  bank.filter(q => !deck.includes(q)).slice(0, FQ_COUNT - deck.length).forEach(q => deck.push(q));
  return shuffle(deck).map(q => { const idx = shuffle(q.o.map((_,i) => i)); return { ...q, o:idx.map(i => q.o[i]), a:idx.indexOf(q.a) }; });
}
function renderFinalQuiz(){
  $('#crumb-part').textContent = 'Quiz final'; $('#lesson-pos').textContent = 'Quiz final';
  $('#lesson-hero').innerHTML = `<div class="hero small"><div class="wrap"><div class="txt"><span class="tag">Quiz final</span><h1>Le quiz <em>des fichiers</em></h1><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties. Une à la fois, dans un ordre différent à chaque fois.</p></div><img src="/images/keypace-mascot-cheer.webp" alt=""></div></div>`;
  $('#lesson-root').innerHTML = `<div id="fq"></div><div class="lesson-foot"><button class="btn" onclick="location.hash='fichiers'">← Retour au module</button><span></span></div>`;
  show('v-lesson'); initFinalQuiz($('#fq'));
}
function initFinalQuiz(el){
  let deck = drawFinalDeck(), i = 0, picked = null, res = [];
  const draw = () => {
    if (i >= deck.length){
      const sc = res.filter(Boolean).length, N = deck.length, best = getBest(), isBest = sc > best;
      if (isBest) setBest(sc);
      const msg = sc === N ? 'Sans faute ! Tu sais ranger et retrouver tes fichiers.' : sc >= N*0.8 ? 'Excellent, presque parfait.' : sc >= N*0.5 ? 'Bien joué, encore quelques points à revoir.' : 'Pas facile ! Reprends les parties puis retente.';
      const missed = deck.map((q,k) => ({ q, ok:res[k] })).filter(x => !x.ok);
      el.innerHTML = `<section class="qz" style="margin-top:34px"><div class="qz-top"><h2>Résultat du quiz</h2></div>
        <div class="res"><div class="score">${sc}/${N}</div><div><p style="font-size:17px;font-weight:600">${msg}</p><p style="color:var(--muted);font-size:14px">${isBest && sc > 0 ? 'Nouveau meilleur score !' : `Meilleur score : ${Math.max(best, sc)}/${N}`}</p></div></div>
        ${missed.length ? `<div class="miss-list"><b style="font-family:'Bricolage Grotesque',sans-serif;font-size:17px">À revoir</b>${missed.map(x => `<div><span class="fq-part">Partie ${x.q.part}</span> ${x.q.q}<small>Bonne réponse : ${x.q.o[x.q.a]}. ${x.q.why}</small></div>`).join('')}</div>` : ''}
        <div class="btnrow" style="margin-top:22px"><button class="btn primary" id="fq-again">Rejouer avec de nouvelles questions</button><button class="btn" onclick="location.hash='fichiers'">Retour au module</button></div></section>`;
      $('#fq-again').onclick = () => { deck = drawFinalDeck(); i = 0; picked = null; res = []; draw(); window.scrollTo(0,0); };
      return;
    }
    const c = deck[i];
    el.innerHTML = `<section class="qz" style="margin-top:34px">
      <div class="qz-top"><span class="fq-part">Partie ${c.part} · ${PARTS[c.part-1].title}</span><div class="dots">${deck.map((_,j) => `<i class="${j<i?(res[j]?'ok':'ko'):j===i?'cur':''}"></i>`).join('')}</div></div>
      <div class="q">${c.q}</div>
      <div class="opts">${c.o.map((o,j) => { let cl = 'opt'; if (picked !== null){ if (j === c.a) cl += ' right'; else if (j === picked) cl += ' wrong'; }
        return `<button class="${cl}" data-j="${j}" ${picked!==null?'disabled':''}><span class="k">${'ABCD'[j]}</span>${o}</button>`; }).join('')}</div>
      ${picked !== null ? `<div class="fb ${picked===c.a?'ok':'ko'}"><b>${picked===c.a?'Exact.':'Pas tout à fait.'}</b> ${c.why}</div>
        <div class="btnrow" style="margin-top:16px"><button class="btn primary" id="fq-next">${i<deck.length-1?'Question suivante →':'Voir mon résultat'}</button></div>` : ''}
      <p style="margin-top:18px;font-size:13px;color:var(--muted)">Question ${i+1} sur ${deck.length}</p></section>`;
    el.querySelectorAll('.opt').forEach(b => b.onclick = () => { picked = +b.dataset.j; res[i] = picked === c.a; draw(); });
    const nx = $('#fq-next'); if (nx) nx.onclick = () => { i++; picked = null; draw(); };
  };
  draw();
}

/* ---------------- Leçon ---------------- */
function renderLesson(p){
  $('#crumb-part').textContent = p.title;
  $('#lesson-pos').textContent = 'Partie ' + p.n + ' sur ' + PARTS.length;
  $('#lesson-hero').innerHTML = `<div class="hero small"><div class="wrap"><div class="txt"><span class="tag">Partie ${p.n} sur ${PARTS.length}</span><h1>${hlTitle(p)}</h1><p>${p.desc}</p></div><img src="/images/${p.img}.webp" alt=""></div></div>`;
  $('#lesson-root').innerHTML = '<div id="lesson-body"></div>' + footer(p);
  show('v-lesson');
  ({ nommer:initNommer, ranger:initRanger, gestes:initGestes, cloud:initCloud })[p.k]($('#lesson-body'), () => completePart(p.k));
}
function footer(p){
  const prev = PARTS[p.n-2], next = PARTS[p.n];
  const nextBtn = next ? `<button class="btn dark" onclick="location.hash='fichiers/${next.n}'">${next.title} →</button>`
    : (allDone() ? `<button class="btn dark" id="next4" onclick="location.hash='fichiers/quiz'">Quiz final →</button>` : `<button class="btn dark" id="next4" onclick="location.hash='fichiers'">Retour au module</button>`);
  return `<div class="lesson-foot">
    ${prev ? `<button class="btn" onclick="location.hash='fichiers/${prev.n}'">← ${prev.title}</button>` : `<button class="btn" onclick="location.hash='fichiers'">← Retour au module</button>`}
    <span class="foot-grp"><button class="btn" id="restart" ${done[p.k]?'':'hidden'}>↺ Recommencer cette partie</button>
    <button class="btn ${done[p.k]?'ok':'primary'}" id="finish">${done[p.k] ? 'Terminée ✓' : 'Terminer cette partie'}</button></span>${nextBtn}</div>`;
}

/* ---------------- Brique question ---------------- */
function ask(box, s, next, label){
  delete box.dataset.done;
  box.innerHTML = `<div class="fz-qt">${s.q}</div>${s.hint ? `<div class="fz-qh">${s.hint}</div>` : ''}<div class="fz-opts">${s.opts.map((o,i) => `<button class="fz-opt" data-i="${i}">${o}</button>`).join('')}</div><div class="fz-fb" hidden></div>`;
  const fb = box.querySelector('.fz-fb');
  box.querySelectorAll('.fz-opt').forEach(b => b.onclick = () => {
    if (box.dataset.done) return;
    const i = +b.dataset.i;
    if (i === s.ok){
      box.dataset.done = 1; b.classList.add('ok'); box.querySelectorAll('.fz-opt').forEach(x => x.disabled = true);
      fb.hidden = false; fb.className = 'fz-fb good';
      fb.innerHTML = `<b>Oui.</b> ${s.why}${s.extra || ''}<div><button class="btn primary fz-nx">${label || 'Suivant'}</button></div>`;
      fb.querySelector('.fz-nx').onclick = next;
    } else {
      b.classList.add('ko'); b.disabled = true; fb.hidden = false; fb.className = 'fz-fb bad';
      fb.innerHTML = `<b>Pas tout à fait.</b> ${s.nope || 'Relis la partie en surbrillance et réessaie.'}`;
    }
  });
}
const endCard = (t, x) => `<div class="fz-card"><h3>${t}</h3><p style="margin-top:6px">${x}</p></div>`;

/* ---------------- Aides communes ---------------- */
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const say = t => `<div class="fc-say"><img src="/images/keypace-perso-nommer-fichier.webp" alt=""><div class="fc-bubble">${t}</div></div>`;

/* ---------------- Partie 1 : un bon nom ---------------- */
const BAD_NAMES = ['doc1.docx', 'Nouveau document (2).docx', 'devoir final v2 FINAL.docx', 'IMG_0042.jpg', 'scan.pdf', 'français.docx'];
const GOOD_NAMES = ['2026-03-05_francais-saisons.docx', '2026-03-12_maths-fractions.docx', '2026-05-12_photo-chien.jpg', '2026-02-01_recette-crepes.pdf', '2026-06-03_expose-volcans.pptx', '2026-04-20_poeme-ete.docx'];
const NAME_TASKS = [
  { txt:"Une photo de ton chien, prise le 12 mai 2026.", date:'2026-05-12', kw:['chien'], ext:'.jpg' },
  { txt:"Un exposé sur les volcans, à rendre le 3 juin 2026.", date:'2026-06-03', kw:['volcan'], ext:'.docx' },
  { txt:"Le poème « L'été », écrit le 9 janvier 2026.", date:'2026-01-09', kw:['ete'], ext:'.docx' }
];
function nameRules(n, t){
  return [
    ["Pas d'espace", n.length > 0 && !/\s/.test(n)],
    ["Sans accent ni signe interdit", n.length > 0 && /^[A-Za-z0-9._-]+$/.test(n)],
    ["La date en premier : " + t.date, n.indexOf(t.date) === 0 && /^[_-]/.test(n.slice(t.date.length))],
    ["Le sujet se lit dans le nom", t.kw.some(k => norm(n).includes(k))],
    ["Court : 30 signes ou moins", n.length > 0 && n.length <= 30]
  ];
}
function initNommer(el, onEnd){
  el.innerHTML = say("Commençons par le plus important : le nom.") + `<div class="fz-card" id="fc-s1"></div><div class="fz-card" id="fc-s2" hidden></div>`;
  const s1 = el.querySelector('#fc-s1'), s2 = el.querySelector('#fc-s2');
  const list = (titre, arr) => `<div class="fc-flist"><h4>${titre}</h4>${arr.map(n => `<div>${esc(n)}</div>`).join('')}</div>`;
  s1.innerHTML = `<div class="fz-cap">Étape 1 sur 2 : retrouve le fichier</div>
    <div class="fc-task">Tu cherches ton devoir de français sur les saisons, écrit le 5 mars 2026. Dans quel dossier le trouves-tu le plus vite ?</div>
    <div class="fc-two">${list('Dossier A', BAD_NAMES)}${list('Dossier B', GOOD_NAMES)}</div><div id="fc-q1" style="margin-top:14px"></div>`;
  ask(s1.querySelector('#fc-q1'), { q:"Quel dossier te permet de le trouver sans ouvrir les fichiers ?", opts:["Le dossier A", "Le dossier B"], ok:1,
    why:"Dans le dossier B, chaque nom dit ce que contient le fichier, et la date les range dans l'ordre. Dans le dossier A, il faudrait tout ouvrir.",
    nope:"Regarde les noms : dans quel dossier devines-tu le contenu sans ouvrir ?" }, () => { s2.hidden = false; task(0); s2.scrollIntoView({ behavior:'smooth', block:'start' }); }, 'Écrire des noms');
  function task(i){
    if (i >= NAME_TASKS.length){
      s2.innerHTML = endCard("Partie 1 terminée", "Trois règles pour un nom qui se retrouve tout seul : il dit ce que contient le fichier, il n'a ni espace ni accent ni signe interdit, et il commence par la date en année, mois, jour. Trois lignes de plus sur ta fiche.");
      onEnd(); return;
    }
    const t = NAME_TASKS[i];
    s2.innerHTML = `<div class="fz-cap">Étape 2 sur 2 : écris le nom, ${i + 1} sur ${NAME_TASKS.length}</div>
      <p class="fz-qh">Le sujet, pas d'espace, pas d'accent ni de signe spécial, la date en premier sous la forme année-mois-jour. Sépare avec un tiret (-) ou un tiret bas (_). Tape juste le nom : l'extension est déjà là.</p>
      <div class="fc-task">${esc(t.txt)}</div>
      <div class="fc-namerow"><input class="fz-typing" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Tape le nom ici"><span class="fc-ext">${t.ext}</span></div>
      <div class="fc-rules"></div><button class="btn primary" disabled>${i < NAME_TASKS.length - 1 ? 'Nom suivant' : 'Terminer'}</button>`;
    const inp = s2.querySelector('input'), rules = s2.querySelector('.fc-rules'), btn = s2.querySelector('button');
    const upd = () => {
      const r = nameRules(inp.value, t), typed = inp.value.length > 0;
      rules.innerHTML = r.map(([l, ok]) => `<div class="${typed ? (ok ? 'ok' : 'ko') : ''}"><i>${typed ? (ok ? '✓' : '×') : ''}</i>${l}</div>`).join('');
      btn.disabled = !r.every(x => x[1]);
    };
    inp.addEventListener('input', upd); upd();
    btn.onclick = () => task(i + 1);
    setTimeout(() => inp.focus(), 50);
  }
}

/* ---------------- Partie 2 : ranger dans des dossiers ---------------- */
const RANGER_FILES = [
  ['2026-03-05_francais-saisons.docx', 'Ecole'], ['2026-04-14_maths-fractions.docx', 'Ecole'], ['2026-06-03_expose-volcans.pptx', 'Ecole'],
  ['2026-05-12_photo-chien.jpg', 'Photos'], ['2026-07-20_vacances-mer.jpg', 'Photos'], ['2026-08-02_photo-velo.jpg', 'Photos'],
  ['2026-02-01_recette-crepes.pdf', 'Maison'], ['2026-12-24_liste-cadeaux.docx', 'Maison']
];
const RANGER_FOLDERS = ['Ecole', 'Photos', 'Maison'];
function initRanger(el, onEnd){
  el.innerHTML = say("Maintenant, on range tout ça.") + `<div class="fz-card"><div class="fz-cap">Un dossier par sujet</div>
    <p class="fz-qh">Ces fichiers sont tous en vrac sur le bureau. Glisse chaque fichier dans le bon dossier, ou touche le fichier puis le dossier.</p>
    <div class="fc-bureau"><div class="fc-pile"></div><div class="fc-folders"></div></div><div class="fc-msg"></div></div>`;
  const pile = el.querySelector('.fc-pile'), fol = el.querySelector('.fc-folders'), msg = el.querySelector('.fc-msg');
  let sel = null, left = RANGER_FILES.length;
  const slots = {}, nodes = [];
  function place(i, n){
    const node = nodes[i]; if (!node || node.dataset.gone) return;
    if (RANGER_FILES[i][1] === n){
      node.dataset.gone = 1; node.remove(); slots[n].insertAdjacentHTML('beforeend', `<span>${esc(RANGER_FILES[i][0])}</span>`); left--; sel = null; msg.innerHTML = '';
      if (!left){ msg.innerHTML = endCard("Partie 2 terminée", "Tout est rangé : un dossier par sujet, et grâce aux dates les fichiers restent dans l'ordre à l'intérieur. Ton bureau reste libre. Une ligne de plus sur ta fiche."); onEnd(); }
    } else {
      node.classList.remove('sel'); node.classList.add('shake'); setTimeout(() => node.classList.remove('shake'), 350); sel = null;
      msg.innerHTML = '<div class="fz-fb bad">Pas ici. Regarde le sujet du fichier : école, photo ou maison ?</div>'; setTimeout(() => { if (left) msg.innerHTML = ''; }, 1800);
    }
  }
  RANGER_FOLDERS.forEach(n => {
    const f = document.createElement('div'); f.className = 'fc-fold'; f.innerHTML = `<b>${n}</b><div class="in"></div>`; slots[n] = f.querySelector('.in');
    f.ondragover = e => { e.preventDefault(); f.classList.add('over'); };
    f.ondragleave = () => f.classList.remove('over');
    f.ondrop = e => { e.preventDefault(); f.classList.remove('over'); place(+e.dataTransfer.getData('text'), n); };
    f.onclick = () => { if (sel !== null) place(sel, n); };
    fol.appendChild(f);
  });
  RANGER_FILES.forEach((f, i) => {
    const b = document.createElement('button'); b.className = 'fc-file'; b.textContent = f[0]; b.draggable = true;
    b.ondragstart = e => e.dataTransfer.setData('text', String(i));
    b.onclick = () => { nodes.forEach(x => x.classList.remove('sel')); sel = i; b.classList.add('sel'); };
    nodes.push(b); pile.appendChild(b);
  });
}

/* ---------------- Partie 3 : les gestes sur ton appareil ---------------- */
const OSES = {
  win:{ label:'Windows', cls:'win', app:'Explorateur de fichiers', place:'Documents',
    ctxEmpty:[['Affichage'], ['Trier par'], ['Actualiser'], ['Nouveau', ['Dossier', 'Raccourci', 'Document texte']], ['Propriétés']], newPath:'Nouveau>Dossier',
    ctxFile:['Ouvrir', 'Copier', 'Renommer', 'Supprimer'], del:'Supprimer', bin:'Corbeille', rest:'Restaurer',
    key:"Astuce : la touche F2 renomme l'élément choisi." },
  mac:{ label:'Mac', cls:'mac', app:'Finder', place:'Documents',
    ctxEmpty:[['Nouveau dossier'], ['Coller'], ['Afficher les options de présentation']], newPath:'Nouveau dossier',
    ctxFile:['Ouvrir', 'Dupliquer', 'Renommer', 'Placer dans la corbeille'], del:'Placer dans la corbeille', bin:'Corbeille', rest:'Remettre',
    key:"Astuce : la touche Retour renomme l'élément choisi." },
  chrome:{ label:'Chromebook', cls:'chrome', app:'Fichiers', place:'Mes fichiers',
    ctxEmpty:[['Nouveau dossier'], ['Coller'], ['Trier par']], newPath:'Nouveau dossier',
    ctxFile:['Ouvrir', 'Copier', 'Renommer', 'Mettre à la corbeille'], del:'Mettre à la corbeille', bin:'Corbeille', rest:'Restaurer',
    key:"" }
};
const GESTE_STEPS = [
  "Crée un nouveau dossier : clic droit dans un espace vide.",
  "Donne-lui un nom : un mot, sans espace ni accent.",
  "Mets le fichier dans le dossier : glisse-le dessus.",
  "Ouvre le dossier pour y retrouver ton fichier.",
  "Supprime le fichier : clic droit sur le fichier.",
  "Ouvre la corbeille et remets le fichier à sa place."
];
function initGestes(el, onEnd){
  el.innerHTML = say("Choisis ton appareil, et on fait les gestes pour de vrai.") + `<div class="fz-card"><div class="fc-os"></div><div class="fc-stage"></div></div>`;
  const tabs = el.querySelector('.fc-os'), stage = el.querySelector('.fc-stage');
  let cur = 'win'; const finished = {};
  Object.keys(OSES).forEach(k => {
    const b = document.createElement('button'); b.textContent = OSES[k].label; if (k === cur) b.className = 'on';
    b.onclick = () => { [...tabs.children].forEach(x => x.classList.remove('on')); b.classList.add('on'); cur = k; run(); };
    tabs.appendChild(b);
  });
  function run(){
    const o = OSES[cur];
    const st = { step:0, dir:null, loc:'desk', view:'root', pickFile:false };
    stage.innerHTML = `<div class="fc-steps"></div><div class="fc-win ${o.cls}"><div class="tb"><span>${o.app}</span><span>– □ ×</span></div><div class="path"></div><div class="area"></div></div><div class="fc-hint">${o.key}</div><div class="fc-msg"></div>`;
    const list = stage.querySelector('.fc-steps'), win = stage.querySelector('.fc-win'), path = stage.querySelector('.path'), area = stage.querySelector('.area'), msg = stage.querySelector('.fc-msg');
    let menu = null;
    const closeMenu = () => { if (menu){ menu.remove(); menu = null; } };
    win.addEventListener('click', e => { if (!e.target.closest('.fc-menu')) closeMenu(); });
    const flash = (t, good) => { msg.innerHTML = `<div class="fz-fb ${good ? 'good' : 'bad'}">${t}</div>`; if (!good) setTimeout(() => { msg.innerHTML = ''; }, 1900); };
    function openMenu(e, items){
      e.preventDefault(); e.stopPropagation(); closeMenu();
      const r = win.getBoundingClientRect(); menu = document.createElement('div'); menu.className = 'fc-menu';
      items.forEach(it => {
        const sub = Array.isArray(it[1]), b = document.createElement('button'); b.textContent = it[0] + (sub ? '  ▸' : '');
        b.onclick = ev => {
          ev.stopPropagation();
          if (sub){ menu.innerHTML = ''; it[1].forEach(s => { const bb = document.createElement('button'); bb.textContent = s; bb.onclick = e2 => { e2.stopPropagation(); closeMenu(); pick(it[0] + '>' + s); }; menu.appendChild(bb); }); }
          else { closeMenu(); pick(it[0]); }
        };
        menu.appendChild(b);
      });
      menu.style.left = Math.max(0, Math.min((e.clientX || 20) - r.left, r.width - 210)) + 'px'; menu.style.top = Math.max(0, (e.clientY || 20) - r.top) + 'px'; win.appendChild(menu);
    }
    function pick(p){
      const s = st.step;
      if (s === 0){ if (p === o.newPath){ st.dir = ''; st.step = 1; draw(); flash("Le dossier est créé. Il attend son nom.", true); } else flash("Ce n'est pas ça : cherche l'entrée qui crée un dossier."); }
      else if (s === 4){ if (p === o.del){ st.loc = 'bin'; st.step = 5; st.view = 'root'; draw(); flash("Le fichier a quitté le dossier. Il n'est pas perdu : ouvre la " + o.bin.toLowerCase() + ".", true); } else flash("Cherche l'entrée qui supprime le fichier, sans l'effacer pour toujours."); }
      else if (s === 5){ if (p === o.rest){ st.loc = 'dir'; st.step = 6; st.view = 'dir'; draw(); finish(); } else flash("Cherche l'entrée qui remet le fichier à sa place."); }
    }
    function finish(){
      flash("Tu sais créer, nommer, déplacer, supprimer et retrouver un fichier sur " + o.label + ". Essaie aussi un autre appareil pour voir ce qui change.", true);
      finished[cur] = true; onEnd();
    }
    const FILE = '2026-03-05_francais-saisons.docx';
    const fileItem = (menuItems) => {
      const it = document.createElement('div'); it.className = 'it'; it.innerHTML = '<i></i>' + FILE; it.draggable = true;
      it.ondragstart = e => e.dataTransfer.setData('text', 'f');
      it.onclick = e => { e.stopPropagation(); st.pickFile = true; area.querySelectorAll('.it').forEach(x => x.style.outline = ''); it.style.outline = '2px solid var(--mod)'; };
      if (menuItems){
        it.oncontextmenu = e => openMenu(e, menuItems);
        const b = document.createElement('button'); b.className = 'fc-rc'; b.textContent = 'Menu du clic droit'; b.onclick = e => openMenu(e, menuItems); it.appendChild(b);
      }
      return it;
    };
    function toDir(){ st.loc = 'dir'; st.pickFile = false; st.step = 3; draw(); flash("Le fichier est rangé dans « " + st.dir + " ».", true); }
    function draw(){
      list.innerHTML = GESTE_STEPS.map((t, i) => `<div class="${i < st.step ? 'ok' : i === st.step ? 'cur' : ''}">${i < st.step ? '✓ ' : ''}${t}</div>`).join('');
      path.innerHTML = '';
      const lab = document.createElement('span'); lab.textContent = st.view === 'bin' ? o.bin : (st.view === 'dir' ? o.place + ' > ' + st.dir : o.place); path.appendChild(lab);
      const act = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = e => { e.stopPropagation(); f(); }; path.appendChild(b); };
      if (st.view !== 'root') act('Retour', () => { st.view = 'root'; draw(); });
      else if (st.step === 5) act('Ouvrir la ' + o.bin.toLowerCase(), () => { st.view = 'bin'; draw(); });
      area.innerHTML = ''; area.oncontextmenu = null;
      if (st.view === 'bin'){
        if (st.loc === 'bin'){ const it = fileItem([[o.rest], ['Supprimer définitivement']]); it.draggable = false; area.appendChild(it); }
        else area.appendChild(Object.assign(document.createElement('div'), { className:'fc-hint', textContent:'La ' + o.bin.toLowerCase() + ' est vide.' }));
        return;
      }
      if (st.view === 'dir'){
        if (st.loc === 'dir') area.appendChild(fileItem(st.step === 4 ? o.ctxFile.map(x => [x]) : null));
        else area.appendChild(Object.assign(document.createElement('div'), { className:'fc-hint', textContent:'Le dossier est vide.' }));
        return;
      }
      if (st.dir !== null){
        const d = document.createElement('div'); d.className = 'it fd'; d.innerHTML = '<i></i>' + (st.dir || 'Nouveau dossier');
        if (st.step === 1){
          d.innerHTML = '<i></i>';
          const inp = document.createElement('input'); inp.className = 'fz-typing fc-dname'; inp.placeholder = 'Nom'; inp.autocomplete = 'off'; inp.spellcheck = false;
          const ok = document.createElement('button'); ok.className = 'fc-rc'; ok.textContent = 'Valider';
          const valid = () => { const v = inp.value; if (v && /^[A-Za-z0-9._-]+$/.test(v)){ st.dir = v; st.step = 2; draw(); flash("Un dossier nommé « " + v + " ».", true); } else flash("Un mot, sans espace ni accent. Essaie « Devoirs »."); };
          inp.onkeydown = e => { if (e.key === 'Enter') valid(); };
          ok.onclick = e => { e.stopPropagation(); valid(); };
          d.append(inp, ok); d.onclick = e => e.stopPropagation(); setTimeout(() => inp.focus(), 30);
        } else {
          d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over');
          d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); if (st.step === 2) toDir(); };
          d.onclick = e => { e.stopPropagation(); if (st.step === 2 && st.pickFile) toDir(); else if (st.step === 3){ st.view = 'dir'; st.step = 4; draw(); } };
        }
        area.appendChild(d);
      }
      if (st.loc === 'desk') area.appendChild(fileItem(null));
      if (st.step === 0){
        area.oncontextmenu = e => openMenu(e, o.ctxEmpty);
        const b = document.createElement('button'); b.className = 'fc-rc'; b.style.alignSelf = 'flex-end'; b.style.marginLeft = 'auto'; b.textContent = 'Menu du clic droit'; b.onclick = e => openMenu(e, o.ctxEmpty); area.appendChild(b);
      }
    }
    draw();
  }
  run();
}

/* ---------------- Partie 4 : sur l'appareil ou dans le cloud ---------------- */
const CLOUD_FILES = [
  ['2026-03-05_francais-saisons.docx', "Sur l'appareil seulement", false],
  ['2026-05-12_photo-chien.jpg', "Sur l'appareil et dans le cloud", true],
  ['2026-06-03_expose-volcans.pptx', "Dans le cloud", true],
  ['2026-02-01_recette-crepes.pdf', "Sur l'appareil seulement", false]
];
function initCloud(el, onEnd){
  el.innerHTML = say("Dernière question : où vit ton fichier ?") + `<div class="fz-card"><div class="fz-cap">Une situation</div>
    <div class="fc-task">Le Chromebook de Léa tombe en panne et ne s'allume plus. Elle ouvre un autre ordinateur. Quels fichiers peut-elle encore retrouver ?</div>
    <p class="fz-qh">Touche les fichiers que Léa retrouve, puis vérifie. Le cloud, c'est un espace de stockage sur Internet : tes fichiers y sont gardés en dehors de ton appareil.</p>
    <div class="fc-lieux"></div><button class="btn primary fc-go">Vérifier</button><div class="fc-msg"></div></div>`;
  const wrap = el.querySelector('.fc-lieux'), go = el.querySelector('.fc-go'), msg = el.querySelector('.fc-msg'); const sel = new Set();
  CLOUD_FILES.forEach((l, i) => {
    const b = document.createElement('button'); b.className = 'fc-lieu'; b.innerHTML = `<span>${esc(l[0])}</span><small>${l[1]}</small>`;
    b.onclick = () => { if (b.dataset.lock) return; sel.has(i) ? (sel.delete(i), b.classList.remove('sel')) : (sel.add(i), b.classList.add('sel')); };
    wrap.appendChild(b);
  });
  go.onclick = () => {
    const ok = CLOUD_FILES.every((l, i) => l[2] === sel.has(i));
    [...wrap.children].forEach((b, i) => { b.dataset.lock = 1; b.classList.remove('sel'); b.classList.add(CLOUD_FILES[i][2] ? 'ok' : 'ko'); });
    go.disabled = true;
    msg.innerHTML = (ok ? '<div class="fz-fb good"><b>Oui.</b> ' : '<div class="fz-fb bad"><b>Pas tout à fait.</b> Les fichiers en vert existent aussi dans le cloud : ce sont les seuls que Léa retrouve. ') +
      "Un fichier gardé dans le cloud se retrouve depuis n'importe quel appareil. Un fichier resté sur l'appareil disparaît avec lui : il vaut mieux en garder une copie ailleurs.</div>" +
      endCard("Partie 4 terminée", "Savoir où est son fichier, c'est savoir s'il survit à une panne. Ta fiche est complète : place au quiz final.");
    onEnd();
  };
}

route();
