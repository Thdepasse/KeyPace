/* Module « Le pavé numérique » : même moteur que les modules fichiers, formulaire et mail. Rien de ce que l'élève tape n'est envoyé ni enregistré.
   Les touches sont lues avec event.code (Numpad0 à Numpad9, NumpadDecimal, NumpadEnter, etc.) pour reconnaître le vrai pavé. Sans pavé (portable, Chromebook), un pavé à l'écran prend le relais.
   Tous les montants, dates et numéros sont inventés pour l'exercice. */

/* Touches : ne pas laisser un écouteur d'une partie vivre après un changement de page (déclaré avant le routeur, il s'exécute avant lui). */
let keyFn = null;
window.addEventListener('hashchange', () => { keyFn = null; });
document.addEventListener('keydown', e => { if (keyFn) keyFn(e); });

const GRILLE = [
  { k:'decouvrir', t:"Je connais le pavé", q:"La touche 5 qui sert de repère, Verr Num, la position des doigts." },
  { k:'chiffres', t:"Je tape les chiffres", q:"Rangée par rangée, avec les bons doigts." },
  { k:'usages', t:"Je l'utilise pour de vrai", q:"Montants, dates, numéros de téléphone, calculs." },
  { k:'defi', t:"Je suis rapide et précis", q:"Un défi chronométré, sans regarder le clavier." }
];

const BANK = () => [
  { part:1, q:"Tu tapes sur le pavé, mais le curseur bouge au lieu d'écrire des chiffres. Que faire ?", o:["Appuyer sur Verr Num pour l'allumer","Redémarrer l'ordinateur","Taper plus fort"], a:0, why:"Quand Verr Num est éteint, les touches du pavé servent de flèches et de Début/Fin." },
  { part:1, q:"Quelle touche du pavé a un petit repère pour la retrouver sans regarder ?", o:["Le 5","Le 0","Le 9"], a:0, why:"Le repère sur le 5 te dit que tu es bien au milieu, comme sur les touches F et J du clavier." },
  { part:1, q:"Où se posent les doigts au départ sur le pavé ?", o:["Sur la rangée 4, 5, 6","Sur la rangée 7, 8, 9","Sur la rangée 1, 2, 3"], a:0, why:"L'index sur le 4, le majeur sur le 5 et l'annulaire sur le 6 : de là, on atteint toutes les touches." },
  { part:2, q:"Quel doigt tape le 0 ?", o:["Le pouce","L'index","Le petit doigt"], a:0, why:"Le 0 est une grande touche en bas : le pouce l'atteint facilement." },
  { part:2, q:"Quels chiffres se tapent avec l'index ?", o:["1, 4 et 7","2, 5 et 8","3, 6 et 9"], a:0, why:"L'index reste sur la colonne de gauche : 7 en haut, 4 au milieu, 1 en bas." },
  { part:2, q:"Pour taper le 8, tu fais quoi ?", o:["Le majeur monte depuis le 5","L'index se tend vers la droite","Je regarde et je cherche"], a:0, why:"Le majeur est sur le 5 : il monte d'une rangée pour le 8 et redescend sur le 5." },
  { part:3, q:"Quelle touche du pavé tape la barre oblique d'une date comme 12/05/2026 ?", o:["La touche / en haut du pavé","La touche 0","La touche Entrée"], a:0, why:"La touche / se trouve dans la rangée du haut du pavé." },
  { part:3, q:"Comment taper un montant comme 12,50 ?", o:["1, 2, la touche virgule ou point du pavé, 5, 0","1, 2, espace, 5, 0","1, 2, 5, 0 sans rien entre les deux"], a:0, why:"La touche à droite du 0 sépare les euros des centimes." },
  { part:3, q:"Quelle touche du pavé valide un calcul ?", o:["Entrée du pavé","Verr Num","Le 0"], a:0, why:"Entrée, à droite, en bas du pavé, valide comme sur le grand clavier." },
  { part:4, q:"Pour taper vite au pavé, où regardes-tu ?", o:["L'écran, pas le clavier","Le clavier, touche après touche","Les deux en même temps"], a:0, why:"Les doigts apprennent la place des touches. Le regard reste sur ce que tu écris." },
  { part:4, q:"Que viser d'abord pour progresser ?", o:["La précision, puis la vitesse","La vitesse, même avec des erreurs","Ni l'une ni l'autre"], a:0, why:"Une frappe juste et régulière devient rapide avec l'entraînement." },
  { part:4, q:"Tu te trompes de touche pendant un défi. Que fais-tu ?", o:["Je reprends calmement la bonne touche","J'arrête tout","Je tape n'importe quoi pour finir vite"], a:0, why:"Une erreur n'est pas grave : on reprend sans se précipiter." }
];
const FQ_COUNT = 8;

const PARTS = [
  { k:'decouvrir', n:1, title:"Découvrir le pavé", hl:"pavé", img:'keypace-perso-pave', desc:"Où sont les touches, à quoi sert Verr Num, la touche 5 qui sert de repère et la position des doigts.", prev:['Verr Num','Touche 5','Doigts'] },
  { k:'chiffres', n:2, title:"Les chiffres, rangée par rangée", hl:"chiffres", img:'keypace-mascot-idea', desc:"Tu ajoutes une rangée à la fois : 4-5-6, puis 7-8-9, 1-2-3, le 0 et la virgule, avec les bons doigts.", prev:['5 séries','Rangée par rangée'] },
  { k:'usages', n:3, title:"À quoi ça sert", hl:"sert", img:'keypace-mascot-cheer', desc:"Des montants à encoder, des dates, des numéros de téléphone et de petits calculs avec +, −, × et ÷.", prev:['Montants','Dates','Calculs'] },
  { k:'defi', n:4, title:"Vitesse et précision", hl:"précision", img:'keypace-mascot-books', desc:"Un défi chronométré de 10 nombres. Tu vises la précision d'abord, la vitesse ensuite, sans regarder le clavier.", prev:['10 nombres','Chrono'] }
];
const hlTitle = p => p.title.replace(p.hl, `<em>${p.hl}</em>`);

const $ = s => document.querySelector(s);
const shuffle = a => a.map(x => [Math.random(), x]).sort((x,y) => x[0]-y[0]).map(x => x[1]);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const store = { get(){ try{ return JSON.parse(localStorage.getItem('kp-pave-done')||'{}'); }catch(e){ return {}; } }, set(o){ try{ localStorage.setItem('kp-pave-done', JSON.stringify(o)); }catch(e){} } };
let done = store.get(), io = null;
const BEST_KEY = 'kp-pave-quiz-best';
const getBest = () => { try{ return +localStorage.getItem(BEST_KEY) || 0; }catch(e){ return 0; } };
const setBest = n => { try{ localStorage.setItem(BEST_KEY, String(n)); }catch(e){} };
const allDone = () => PARTS.every(p => done[p.k]);
function completePart(k){
  done[k] = true; store.set(done);
  const f = $('#finish'), p = PARTS.find(x => x.k === k);
  if (f && '#pave/'+p.n === location.hash){ f.textContent = 'Terminée ✓'; f.className = 'btn ok'; const r = $('#restart'); if (r) r.hidden = false; refreshNext(); }
}
function refreshNext(){ const nx = $('#next4'); if (!nx) return; if (allDone()){ nx.textContent = 'Quiz final →'; nx.onclick = () => { location.hash = 'pave/quiz'; }; } }
function show(id){ document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === id)); window.scrollTo(0,0); }

function route(){
  if (io){ io.disconnect(); io = null; }
  const h = location.hash.replace('#','');
  if (h === 'pave') return renderHub();
  if (h === 'pave/quiz') return allDone() ? renderFinalQuiz() : renderHub();
  const m = h.match(/^pave\/(\d)$/);
  if (m && PARTS[m[1]-1]) return renderLesson(PARTS[m[1]-1]);
  renderHub();
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g){ if (g.dataset.go === 'cours'){ location.href = '/?view=lessons'; return; } location.hash = g.dataset.go === 'hub' ? 'pave' : g.dataset.go; return; }
  if (e.target.id === 'restart'){ const p = PARTS.find(x => '#pave/'+x.n === location.hash); if (p) renderLesson(p); return; }
  if (e.target.id === 'reset-all'){ if (confirm("Effacer ta progression dans ce module ? Tu pourras tout refaire depuis le début.")){ done = {}; store.set(done); try{ localStorage.removeItem(BEST_KEY); }catch(err){} renderHub(); } return; }
  if (e.target.id === 'finish'){ const p = PARTS.find(x => '#pave/'+x.n === location.hash); if (p){ completePart(p.k); location.hash = 'pave'; } }
});

/* ---------------- Grille ---------------- */
function grilleHtml(){
  return `<div class="fz-grille"><h4>Ta fiche du rangement</h4>${GRILLE.map(r => `<div class="fz-g ${done[r.k]?'done':'todo'}"><div class="fz-tick">${done[r.k]?'✓':''}</div><div><b>${r.t}</b><span>${r.q}</span></div></div>`).join('')}</div>`;
}

/* ---------------- Hub ---------------- */
function partCard(p){
  const d = done[p.k];
  return `<button class="part ${d?'done':''}" onclick="location.hash='pave/${p.n}'">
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
    <div class="qb-txt"><span class="qb-tag">Quiz final · 🔒 Verrouillé</span><h2>Le quiz du pavé</h2><p>Termine les 4 parties pour le débloquer. Il reprend tout le module, question après question, au hasard.</p></div>
    <div class="qb-act"><div class="qb-prog"><i style="width:${n/PARTS.length*100}%"></i></div><span style="font-size:12.5px;color:var(--muted)">${n}/${PARTS.length} parties terminées</span></div></section>`;
  return `<section class="qbanner"><img src="/images/keypace-pose-6.webp" alt="">
    <div class="qb-txt"><span class="qb-tag">Module terminé, bravo !</span><h2>Teste-toi avec le quiz <em>du pavé</em></h2><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties, une à la fois. Tu peux rejouer autant de fois que tu veux.</p>
      <div class="qb-meta"><span>${FQ_COUNT} questions</span><span>Au hasard</span>${best ? `<span>Meilleur score : ${best}/${FQ_COUNT}</span>` : ''}</div></div>
    <div class="qb-act"><button class="btn primary" onclick="location.hash='pave/quiz'" style="font-size:16px;padding:14px 26px">Jouer →</button></div></section>`;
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
  $('#lesson-hero').innerHTML = `<div class="hero small"><div class="wrap"><div class="txt"><span class="tag">Quiz final</span><h1>Le quiz <em>du pavé</em></h1><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties. Une à la fois, dans un ordre différent à chaque fois.</p></div><img src="/images/keypace-mascot-cheer.webp" alt=""></div></div>`;
  $('#lesson-root').innerHTML = `<div id="fq"></div><div class="lesson-foot"><button class="btn" onclick="location.hash='pave'">← Retour au module</button><span></span></div>`;
  show('v-lesson'); initFinalQuiz($('#fq'));
}
function initFinalQuiz(el){
  let deck = drawFinalDeck(), i = 0, picked = null, res = [];
  const draw = () => {
    if (i >= deck.length){
      const sc = res.filter(Boolean).length, N = deck.length, best = getBest(), isBest = sc > best;
      if (isBest) setBest(sc);
      const msg = sc === N ? 'Sans faute ! Tu maîtrises le pavé numérique.' : sc >= N*0.8 ? 'Excellent, presque parfait.' : sc >= N*0.5 ? 'Bien joué, encore quelques points à revoir.' : 'Pas facile ! Reprends les parties puis retente.';
      const missed = deck.map((q,k) => ({ q, ok:res[k] })).filter(x => !x.ok);
      el.innerHTML = `<section class="qz" style="margin-top:34px"><div class="qz-top"><h2>Résultat du quiz</h2></div>
        <div class="res"><div class="score">${sc}/${N}</div><div><p style="font-size:17px;font-weight:600">${msg}</p><p style="color:var(--muted);font-size:14px">${isBest && sc > 0 ? 'Nouveau meilleur score !' : `Meilleur score : ${Math.max(best, sc)}/${N}`}</p></div></div>
        ${missed.length ? `<div class="miss-list"><b style="font-family:'Bricolage Grotesque',sans-serif;font-size:17px">À revoir</b>${missed.map(x => `<div><span class="fq-part">Partie ${x.q.part}</span> ${x.q.q}<small>Bonne réponse : ${x.q.o[x.q.a]}. ${x.q.why}</small></div>`).join('')}</div>` : ''}
        <div class="btnrow" style="margin-top:22px"><button class="btn primary" id="fq-again">Rejouer avec de nouvelles questions</button><button class="btn" onclick="location.hash='pave'">Retour au module</button></div></section>`;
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
  ({ decouvrir:initDecouvrir, chiffres:initChiffres, usages:initUsages, defi:initDefi })[p.k]($('#lesson-body'), () => completePart(p.k));
}
function footer(p){
  const prev = PARTS[p.n-2], next = PARTS[p.n];
  const nextBtn = next ? `<button class="btn dark" onclick="location.hash='pave/${next.n}'">${next.title} →</button>`
    : (allDone() ? `<button class="btn dark" id="next4" onclick="location.hash='pave/quiz'">Quiz final →</button>` : `<button class="btn dark" id="next4" onclick="location.hash='pave'">Retour au module</button>`);
  return `<div class="lesson-foot">
    ${prev ? `<button class="btn" onclick="location.hash='pave/${prev.n}'">← ${prev.title}</button>` : `<button class="btn" onclick="location.hash='pave'">← Retour au module</button>`}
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


const PAVEIMG = '/images/keypace-perso-pave.webp';
const say = t => `<div class="fc-say"><img src="${PAVEIMG}" alt=""><div class="fc-bubble">${t}</div></div>`;
function seq(box, list, onLast, labelLast){
  let i = 0;
  const go = () => {
    box.innerHTML = `<div class="fz-cap">Question ${i + 1} sur ${list.length}</div><div class="q-here"></div>`;
    ask(box.querySelector('.q-here'), list[i], () => { i++; if (i < list.length) go(); else onLast(); }, i < list.length - 1 ? 'Question suivante' : (labelLast || 'Suite'));
  };
  go();
}

const MINI = {
  decouvrir:`<div class="fc-mn f"><span>7</span><span>8</span><span>9</span><span>4</span><span>5</span><span>6</span></div>`,
  chiffres:`<div class="fc-mn"><span>4 5 6</span><span>7 8 9</span></div>`,
  usages:`<div class="fc-mn"><span>12,50 €</span><span>12/05/2026</span></div>`,
  defi:`<div class="fc-mn"><span>0:00</span><span>10 nombres</span></div>`
};
const REFLEX = ["Les doigts partent de 4, 5, 6.", "Le regard reste sur l'écran.", "La précision d'abord, la vitesse ensuite."];

/* =====================  PAVÉ À L'ÉCRAN ET LECTURE DES TOUCHES  ===================== */
const MODE_KEY = 'kp-pave-mode';
let MODE = (() => { try { return localStorage.getItem(MODE_KEY) === 'virtual' ? 'virtual' : 'real'; } catch(e){ return 'real'; } })();
const setMode = m => { MODE = m; try{ localStorage.setItem(MODE_KEY, m); }catch(e){} };
const FING = { '1':'pfi','4':'pfi','7':'pfi','2':'pfm','5':'pfm','8':'pfm','3':'pfr','6':'pfr','9':'pfr','.':'pfr','+':'pfp','E':'pfp','0':'pft' };
const PAD = [
  ['N','Verr Num',1,1,'nl'], ['/','÷',2,1,'op'], ['*','×',3,1,'op'], ['-','−',4,1,'op'],
  ['7','7',1,2], ['8','8',2,2], ['9','9',3,2], ['+','+',4,2,'tall2'],
  ['4','4',1,3], ['5','5',2,3,'bump'], ['6','6',3,3],
  ['1','1',1,4], ['2','2',2,4], ['3','3',3,4], ['E','Entrée',4,4,'tall2'],
  ['0','0',1,5,'wide'], ['.',',',3,5]
];
function padHtml(o){
  o = o || {};
  return `<div class="pv-pad ${o.hide ? 'hidekeys' : ''}">${PAD.map(k => {
    const t = k[0], col = k[2], row = k[3], ex = k[4] || '';
    const gc = ex === 'wide' ? `${col} / span 2` : col, gr = ex === 'tall2' ? `${row} / span 2` : row;
    const cls = [ex === 'tall2' || ex === 'wide' ? '' : ex, o.fingers && FING[t] ? FING[t] : ''].join(' ');
    return `<button type="button" data-t="${t}" class="${cls}" style="grid-column:${gc};grid-row:${gr}" ${t === 'N' ? 'tabindex="-1"' : ''} aria-label="${k[1]}">${k[1]}</button>`;
  }).join('')}</div>`;
}
const LEGEND = `<div class="pv-legend"><span class="pfi">Index : 1 4 7</span><span class="pfm">Majeur : 2 5 8</span><span class="pfr">Annulaire : 3 6 9 ,</span><span class="pfp">Auriculaire : + Entrée</span><span class="pft">Pouce : 0</span></div>`;
const showTok = t => t === 'E' ? '⏎' : t === '.' ? ',' : t === '*' ? '×' : t === '-' ? '−' : t;
const pressFlash = (root, t) => { const b = root.querySelector(`.pv-pad [data-t="${t}"]`); if (b){ b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 110); } };
const setNext = (root, t) => { root.querySelectorAll('.pv-pad .next').forEach(x => x.classList.remove('next')); if (t){ const b = root.querySelector(`.pv-pad [data-t="${t}"]`); if (b) b.classList.add('next'); } };
function modeLine(){
  return `<div class="pv-mode">${MODE === 'real' ? "Tu écris avec le pavé de ton clavier. <button type=\"button\" data-mode=\"virtual\">Je n'ai pas de pavé numérique</button>" : "Tu écris avec le pavé à l'écran (clique ou touche) ou avec les chiffres du clavier. <button type=\"button\" data-mode=\"real\">J'ai un pavé numérique</button>"}</div>`;
}
/* Branche le pavé à l'écran et le vrai clavier sur onTok(tok, numpad). tok : '0'-'9', '.', '+', '-', '*', '/', 'E' (Entrée), 'BS'. */
function bindInput(root, onTok, msgEl){
  const msg = h => { if (msgEl) msgEl.innerHTML = h || ''; };
  root.addEventListener('click', e => {
    const m = e.target.closest('[data-mode]');
    if (m){ setMode(m.dataset.mode); const ml = root.querySelector('.pv-mode'); if (ml) ml.outerHTML = modeLine(); msg(m.dataset.mode === 'virtual' ? '<div class="fz-fb good">D\'accord : clique sur le pavé à l\'écran, ou tape les chiffres de la rangée du haut du clavier.</div>' : ''); return; }
    const b = e.target.closest('.pv-pad [data-t]'); if (b && b.dataset.t !== 'N'){ msg(''); onTok(b.dataset.t, false); }
  });
  keyFn = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const c = e.code || '', k = e.key;
    let tok = null, numpad = false, off = false;
    if (/^Numpad\d$/.test(c)){ numpad = true; if (/^\d$/.test(k)) tok = k; else off = true; }
    else if (c === 'NumpadDecimal'){ numpad = true; if (k === '.' || k === ',') tok = '.'; else off = true; }
    else if (c === 'NumpadAdd'){ numpad = true; tok = '+'; }
    else if (c === 'NumpadSubtract'){ numpad = true; tok = '-'; }
    else if (c === 'NumpadMultiply'){ numpad = true; tok = '*'; }
    else if (c === 'NumpadDivide'){ numpad = true; tok = '/'; }
    else if (c === 'NumpadEnter'){ numpad = true; tok = 'E'; }
    else if (k === 'Enter') tok = 'E';
    else if (/^\d$/.test(k)) tok = k;
    else if (k === '.' || k === ',') tok = '.';
    else if (k === '+' || k === '-' || k === '*' || k === '/') tok = k;
    else if (k === 'Backspace') tok = 'BS';
    else return;
    e.preventDefault();
    if (off){ msg('<div class="fz-fb bad"><b>Verr Num est éteint.</b> Appuie sur la touche Verr Num du pavé (en haut à gauche) : les touches écriront alors des chiffres au lieu de déplacer le curseur.</div>'); return; }
    if (MODE === 'real' && !numpad && tok !== 'BS'){ msg('<div class="fz-fb bad">Cette touche n\'est pas sur le pavé numérique. Utilise le pavé, à droite de ton clavier. <button type="button" class="btn" data-mode="virtual" style="margin-left:6px">Je n\'ai pas de pavé</button></div>'); return; }
    msg(''); pressFlash(root, tok); onTok(tok, numpad);
  };
}

/* =====================  SÉRIE À TAPER  ===================== */
/* items : chaînes (chiffres, ',' pour la virgule, '/', '+', '⏎' pour Entrée). onDone({chars, errors, ms}). */
function drill(root, o){
  const toks = s => [...s].map(ch => ch === '⏎' ? 'E' : ch === ',' ? '.' : ch);
  const items = o.items.map(toks);
  let i = 0, p = 0, errors = 0, chars = 0, t0 = 0, over = false;
  root.innerHTML = `<div class="pv-ctx">${o.ctx || ''}</div><div class="pv-target"></div><div class="pv-stat"><span class="s-i"></span><span class="s-e"></span></div>${padHtml({ fingers:o.fingers, hide:o.blind })}${o.fingers ? LEGEND : ''}${modeLine()}<div class="pv-msg"></div><div class="pv-out"></div>`;
  const tgt = root.querySelector('.pv-target'), out = root.querySelector('.pv-out'), msgEl = root.querySelector('.pv-msg');
  const draw = () => {
    const it = items[i];
    tgt.innerHTML = it.map((t, k) => `<span class="${k < p ? 'done' : k === p ? 'cur' : ''}">${showTok(t)}</span>`).join('');
    root.querySelector('.s-i').textContent = `Série ${i + 1} sur ${items.length}`;
    root.querySelector('.s-e').textContent = `Erreurs : ${errors}`;
    setNext(root, o.hint === false ? null : it[p]);
  };
  bindInput(root, tok => {
    if (over || tok === 'BS') return;
    if (!t0) t0 = Date.now();
    const it = items[i];
    if (tok === it[p]){
      p++; chars++;
      if (p >= it.length){ i++; p = 0; if (i >= items.length){ finish(); return; } }
      draw();
    } else { errors++; tgt.classList.remove('shake'); void tgt.offsetWidth; tgt.classList.add('shake'); root.querySelector('.s-e').textContent = `Erreurs : ${errors}`; }
  }, msgEl);
  function finish(){
    over = true; keyFn = null; setNext(root, null);
    const ms = Math.max(1, Date.now() - t0), sec = Math.max(1, Math.round(ms / 1000)), acc = Math.round(chars / (chars + errors) * 100);
    tgt.innerHTML = ''; root.querySelector('.s-i').textContent = 'Terminé';
    out.innerHTML = `<div class="pv-res"><div><b>${sec} s</b>temps</div><div><b>${Math.round(chars / ms * 60000)}</b>touches par minute</div><div><b>${acc} %</b>précision</div><div><b>${errors}</b>erreur${errors > 1 ? 's' : ''}</div></div>`;
    o.onDone({ chars, errors, ms });
  }
  draw();
}

/* ---------------- Partie 1 : découvrir le pavé ---------------- */
function initDecouvrir(el, onEnd){
  el.innerHTML = say("Le pavé numérique, c'est le bloc de touches à droite de ton clavier. Voyons si tu en as un.") + `<div class="fz-card" id="pd-1"></div><div class="fz-card" id="pd-2" hidden></div><div class="fz-card" id="pd-3" hidden></div>`;
  const s1 = el.querySelector('#pd-1'), s2 = el.querySelector('#pd-2'), s3 = el.querySelector('#pd-3');
  s1.innerHTML = `<div class="fz-cap">Étape 1 sur 3 : trouve ton pavé</div>
    <p class="fz-qh">Appuie sur une touche du pavé numérique, par exemple le 5. Elle s'allume sur le pavé ci-dessous. Si rien ne s'allume ou si le curseur bouge, regarde le message en dessous.</p>
    ${padHtml()}${modeLine()}<div class="pv-msg"></div><div class="pv-ok"></div>`;
  const ok = s1.querySelector('.pv-ok'); let seen = false;
  bindInput(s1, (tok, numpad) => {
    if (seen) return; seen = true;
    ok.innerHTML = `<div class="fz-fb good"><b>${numpad ? 'Ton pavé répond.' : 'Le pavé à l\'écran répond.'}</b> ${numpad ? 'Verr Num est allumé : les touches écrivent des chiffres.' : 'Tu peux faire tous les exercices avec le pavé à l\'écran ou les chiffres du clavier. Les gestes à retenir restent les mêmes.'}<div><button class="btn primary" id="pd-go1">Découvrir le pavé</button></div></div>`;
    s1.querySelector('#pd-go1').onclick = () => { keyFn = null; s2.hidden = false; step2(); s2.scrollIntoView({ behavior:'smooth', block:'start' }); };
  }, s1.querySelector('.pv-msg'));
  function step2(){
    s2.innerHTML = `<div class="fz-cap">Étape 2 sur 3 : la carte du pavé</div>
      <p class="fz-qh">Les chiffres sont rangés comme sur une calculatrice : le 7 est en haut, le 1 en bas. Regarde la touche 5 : elle porte un petit repère, pour que tes doigts la retrouvent sans que tu regardes. En haut à gauche, Verr Num allume ou éteint le pavé.</p>
      ${padHtml()}<div id="pd-q" style="margin-top:12px"></div>`;
    seq(s2.querySelector('#pd-q'), [
      { q:"Tu appuies sur les touches du pavé et le curseur se déplace au lieu d'écrire des chiffres. Que fais-tu ?", opts:["J'appuie sur Verr Num pour l'allumer", "Je redémarre l'ordinateur", "J'appuie sur Entrée"], ok:0, why:"Quand Verr Num est éteint, les touches du pavé servent de flèches. Allume-le et les chiffres reviennent." },
      { q:"Quelle touche porte un petit repère pour la retrouver sans regarder ?", opts:["Le 0", "Le 5", "Le 9"], ok:1, why:"Le repère est sur le 5, au milieu : comme les touches F et J sur le clavier de lettres.", nope:"Cherche une touche au centre du pavé." },
      { q:"Une touche du pavé fait comme la touche Entrée du grand clavier. Laquelle ?", opts:["Entrée, en bas à droite", "Le 0", "Verr Num"], ok:0, why:"Entrée du pavé valide un nombre ou un calcul, comme l'Entrée du grand clavier." }
    ], () => { s3.hidden = false; step3(); s3.scrollIntoView({ behavior:'smooth', block:'start' }); }, 'Poser les doigts');
  }
  function step3(){
    s3.innerHTML = `<div class="fz-cap">Étape 3 sur 3 : pose les doigts</div>
      <p class="fz-qh">La main droite se pose sur la rangée du milieu : <b>index sur le 4, majeur sur le 5, annulaire sur le 6</b>. Le pouce est sur le 0. De là, chaque doigt monte ou descend dans sa colonne. Tape ces séries.</p><div id="pd-d"></div>`;
    drill(s3.querySelector('#pd-d'), { items:['456', '654', '545', '646', '444555666'], fingers:true, ctx:"Doigts sur 4, 5, 6", onDone: () => { s3.insertAdjacentHTML('beforeend', endCard("Partie 1 terminée", "Tu sais où est le pavé, à quoi sert Verr Num, quelle touche porte le repère et comment poser les doigts : index 4, majeur 5, annulaire 6, pouce sur 0. Une ligne de plus sur ta fiche.")); onEnd(); } });
  }
}

/* ---------------- Partie 2 : les chiffres, rangée par rangée ---------------- */
function initChiffres(el, onEnd){
  const STAGES = [
    { ctx:"Rangée du milieu : 4, 5, 6", items:['456', '465', '546', '644', '555', '464'] },
    { ctx:"On monte : 7, 8, 9", items:['789', '987', '748', '859', '697', '778'], note:"Pour monter, le doigt part de sa touche du milieu : index 4 vers 7, majeur 5 vers 8, annulaire 6 vers 9. Puis il revient." },
    { ctx:"On descend : 1, 2, 3", items:['123', '321', '147', '258', '369', '231'], note:"Même chose vers le bas : index 4 vers 1, majeur 5 vers 2, annulaire 6 vers 3." },
    { ctx:"Le 0 et la virgule", items:['100', '2,05', '3,50', '0,75', '1,20', '40,09'], note:"Le pouce tape le 0. L'annulaire tape la virgule, à droite du 0." },
    { ctx:"Tous les chiffres", items:['4096', '7312', '580', '2907', '1864', '6035'], note:"Maintenant tout le pavé. Garde les yeux sur l'écran." }
  ];
  el.innerHTML = say("On ajoute une rangée à la fois. Garde les doigts sur 4, 5, 6 entre deux touches.") + `<div class="fz-card" id="pc"></div>`;
  const box = el.querySelector('#pc'); let k = 0;
  function stage(){
    const S = STAGES[k];
    box.innerHTML = `<div class="fz-cap">Série ${k + 1} sur ${STAGES.length}</div><p class="fz-qh">${S.note || 'Les doigts sont sur 4, 5, 6. La touche suivante est entourée sur le pavé.'}</p><div id="pc-d"></div><div id="pc-n" style="text-align:center;margin-top:12px"></div>`;
    drill(box.querySelector('#pc-d'), { items:S.items, ctx:S.ctx, fingers:true, onDone: () => {
      const last = k === STAGES.length - 1;
      if (last){ box.insertAdjacentHTML('beforeend', endCard("Partie 2 terminée", "Tu as tapé tous les chiffres : le milieu, le haut, le bas, le 0 et la virgule. Une ligne de plus sur ta fiche.")); onEnd(); }
      else { box.querySelector('#pc-n').innerHTML = `<button class="btn primary" id="pc-nx">Série suivante</button>`; box.querySelector('#pc-nx').onclick = () => { k++; stage(); box.scrollIntoView({ behavior:'smooth', block:'start' }); }; }
    } });
  }
  stage();
}

/* ---------------- Partie 3 : à quoi ça sert ---------------- */
function initUsages(el, onEnd){
  const TASKS = [
    { name:"Des montants", ctx:"Encode ces prix : tape le montant puis Entrée.", note:"La touche à droite du 0 sépare les euros des centimes. Entrée passe au prix suivant.", items:['12,50⏎', '8,90⏎', '105,00⏎', '0,75⏎', '24,99⏎'] },
    { name:"Des dates", ctx:"Tape ces dates avec la touche / du pavé, en haut.", note:"La touche / se trouve dans la rangée du haut du pavé. Monte la main, tape, puis redescends sur 4, 5, 6.", items:['12/05/2026', '03/11/2025', '24/12/2026', '01/09/2026'] },
    { name:"Des numéros de téléphone", ctx:"Tape ces numéros (inventés) sans espaces.", note:"Au pavé, on tape les dix chiffres d'affilée, sans les espaces.", items:['0470123456', '0485987654', '0460246810', '0475135790'] }
  ];
  el.innerHTML = say("Le pavé sert surtout pour les prix, les dates, les numéros et les calculs.") + `<div class="fz-card" id="pu"></div>`;
  const box = el.querySelector('#pu'); let k = 0;
  function task(){
    if (k >= TASKS.length){ calc(); return; }
    const T = TASKS[k];
    box.innerHTML = `<div class="fz-cap">Exercice ${k + 1} sur ${TASKS.length + 1} : ${T.name}</div><p class="fz-qh">${T.note}</p><div id="pu-d"></div><div id="pu-n" style="text-align:center;margin-top:12px"></div>`;
    drill(box.querySelector('#pu-d'), { items:T.items, ctx:T.ctx, fingers:false, onDone: () => { box.querySelector('#pu-n').innerHTML = `<button class="btn primary" id="pu-nx">Suite</button>`; box.querySelector('#pu-nx').onclick = () => { k++; task(); box.scrollIntoView({ behavior:'smooth', block:'start' }); }; } });
  }
  function calc(){
    const C = [ ['25*4', 100, "25 × 4"], ['150-45', 105, "150 − 45"], ['12.5+7.5', 20, "12,5 + 7,5"], ['90/6', 15, "90 ÷ 6"] ];
    let n = 0, expr = '';
    box.innerHTML = `<div class="fz-cap">Exercice ${TASKS.length + 1} sur ${TASKS.length + 1} : des calculs</div>
      <p class="fz-qh">Tape le calcul avec les touches du pavé : <b>+</b>, <b>−</b>, <b>×</b>, <b>÷</b>, puis <b>Entrée</b> pour le résultat. Retour arrière efface le dernier signe.</p>
      <div class="fc-task" id="pu-q"></div><div class="pv-calc"><small id="pu-h"></small><span id="pu-e">&nbsp;</span></div>${padHtml({ fingers:false })}${modeLine()}<div class="pv-msg"></div><div id="pu-f"></div>`;
    const q = box.querySelector('#pu-q'), e = box.querySelector('#pu-e'), f = box.querySelector('#pu-f'), h = box.querySelector('#pu-h');
    const nice = s => s.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/-/g, ' − ').replace(/\+/g, ' + ').replace(/\./g, ',');
    const show = () => { q.textContent = `Calcule : ${C[n][2]}`; e.innerHTML = expr ? nice(expr) : '&nbsp;'; };
    show();
    bindInput(box, tok => {
      if (tok === 'BS'){ expr = expr.slice(0, -1); show(); return; }
      if (tok === 'E'){
        const m = expr.match(/^(\d+(?:\.\d+)?)([+\-*\/])(\d+(?:\.\d+)?)$/);
        if (!m){ f.innerHTML = '<div class="fz-fb bad">Il faut un nombre, un signe, puis un autre nombre. Efface avec Retour arrière et recommence.</div>'; return; }
        const a = +m[1], b = +m[3], r = m[2] === '+' ? a + b : m[2] === '-' ? a - b : m[2] === '*' ? a * b : a / b;
        h.textContent = nice(expr) + ' ='; e.textContent = String(Math.round(r * 100) / 100).replace('.', ',');
        if (Math.abs(r - C[n][1]) < 1e-9){
          n++; expr = '';
          if (n >= C.length){ keyFn = null; f.innerHTML = '<div class="fz-fb good"><b>Oui.</b> Les quatre calculs sont justes.</div>'; box.insertAdjacentHTML('beforeend', endCard("Partie 3 terminée", "Tu sais encoder des montants, des dates, des numéros de téléphone, et faire un calcul avec +, −, × et ÷. Une ligne de plus sur ta fiche.")); onEnd(); return; }
          f.innerHTML = '<div class="fz-fb good"><b>Juste.</b> Calcul suivant.</div>'; setTimeout(() => { f.innerHTML = ''; h.textContent = ''; show(); }, 900);
        } else { f.innerHTML = `<div class="fz-fb bad">Pas tout à fait : tu as tapé « ${nice(expr)} ». Le calcul demandé est ${C[n][2]}. Recommence.</div>`; expr = ''; setTimeout(show, 1500); }
        return;
      }
      if (expr.length >= 14) return;
      expr += tok; f.innerHTML = ''; show();
    }, box.querySelector('.pv-msg'));
  }
  task();
}

/* ---------------- Partie 4 : vitesse et précision ---------------- */
const BEST_PAVE = 'kp-pave-best';
function initDefi(el, onEnd){
  el.innerHTML = say("Dernier exercice : un défi de dix nombres. Précision d'abord, vitesse ensuite.") + `<div class="fz-card" id="pf"></div>`;
  const box = el.querySelector('#pf');
  const rnd = n => { let s = ''; for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10); return s; };
  function start(blind){
    const items = Array.from({ length:10 }, (_, i) => rnd(i % 3 === 2 ? 6 : 4 + (i % 2)));
    box.innerHTML = `<div class="fz-cap">Le défi : 10 nombres</div><p class="fz-qh">Tape chaque nombre. Le chrono démarre à ta première touche. ${blind ? 'Les chiffres du pavé sont cachés : fie-toi à tes doigts.' : 'Tu peux cacher les chiffres du pavé pour t\'entraîner à ne pas regarder.'}</p>
      <div style="text-align:center;margin-bottom:6px"><label style="font-size:13.5px;cursor:pointer"><input type="checkbox" id="pf-blind" ${blind ? 'checked' : ''}> Cacher les chiffres du pavé à l'écran</label></div><div id="pf-d"></div><div id="pf-r" style="text-align:center;margin-top:12px"></div>`;
    box.querySelector('#pf-blind').onchange = ev => { keyFn = null; start(ev.target.checked); };
    drill(box.querySelector('#pf-d'), { items, ctx:'Sans regarder le clavier', hint:false, fingers:false, blind, onDone: r => {
      let best = 0; try{ best = +localStorage.getItem(BEST_PAVE) || 0; }catch(e){}
      const acc = r.chars / (r.chars + r.errors), score = Math.round(r.chars / r.ms * 60000 * acc);
      const isBest = score > best; if (isBest){ try{ localStorage.setItem(BEST_PAVE, String(score)); }catch(e){} }
      box.querySelector('#pf-r').innerHTML = `<p style="font-weight:700">Score : ${score} (touches par minute multipliées par la précision)${isBest ? ' : nouveau record !' : `. Record : ${Math.max(best, score)}`}</p><div class="btnrow" style="justify-content:center;margin-top:10px"><button class="btn" id="pf-again">Rejouer</button></div>`;
      box.querySelector('#pf-again').onclick = () => start(blind);
      if (!box.querySelector('.fz-card')) box.insertAdjacentHTML('beforeend', endCard("Partie 4 terminée", "Tu as relevé le défi. Pour progresser : précision d'abord, regard sur l'écran, et rejoue pour battre ton record. Ta fiche est complète : place au quiz final."));
      onEnd();
    } });
  }
  start(false);
}

route();
