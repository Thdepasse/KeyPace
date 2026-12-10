/* Module « Remplir un formulaire » : même moteur que les modules fichiers, données, mail et CV. Rien de ce que l'élève tape n'est envoyé ni enregistré.
   Tous les exemples (noms, adresses, formulaires, clubs) sont inventés pour l'exercice. Les outils cités (Sphinx, Tally, Google Forms) sont présentés sans prix : les offres changent. */

const GRILLE = [
  { k:'champs', t:"Le bon champ", q:"Texte court ou long, choix, liste, date, fichier : le bon type pour chaque question." },
  { k:'oblig', t:"Obligatoire ou facultatif", q:"L'étoile, les messages d'erreur, la touche Tab." },
  { k:'infos', t:"Les bonnes informations", q:"Ce qu'on donne, ce qu'on vérifie, ce qu'on ne donne jamais." },
  { k:'creer', t:"Créer un formulaire", q:"Trois outils et les erreurs à éviter." }
];

const BANK = () => [
  { part:1, q:"Quel type de champ permet de cocher plusieurs réponses ?", o:["Choix multiples (cases carrées)","Choix unique (ronds)","Date"], a:0, why:"Les cases carrées se cochent plusieurs à la fois. Les ronds n'en laissent qu'un." },
  { part:1, q:"Pour une date de naissance, quel champ est le mieux adapté ?", o:["Date","Texte long","Fichier à joindre"], a:0, why:"Un champ date propose un calendrier et évite les formats mélangés." },
  { part:1, q:"Pourquoi un champ e-mail vaut mieux qu'un texte libre ?", o:["Il vérifie que l'adresse a une forme correcte, avec un @","Il raccourcit l'adresse","Il écrit le mail à ta place"], a:0, why:"Le formulaire peut te prévenir si l'adresse est mal écrite." },
  { part:2, q:"Que veut dire une étoile rouge à côté d'un champ ?", o:["Le champ est obligatoire","Le champ est faux","Le champ est déjà rempli"], a:0, why:"Sans réponse dans ce champ, le formulaire ne part pas." },
  { part:2, q:"À l'envoi, un champ devient rouge avec un message. Que fais-tu ?", o:["Je lis le message et je corrige ce champ","J'actualise la page","J'envoie encore plusieurs fois"], a:0, why:"Le message dit ce qui manque ou ce qui ne va pas. Actualiser peut même effacer ce que tu as tapé." },
  { part:2, q:"Quelle touche passe au champ suivant ?", o:["Tab","Verr Maj","Échap"], a:0, why:"Tab avance d'un champ. Maj + Tab revient au champ précédent." },
  { part:3, q:"Un sondage te demande ton mot de passe. Que fais-tu ?", o:["Je ne le donne jamais","Je le donne s'il y a une étoile","Je le donne si le sondage est court"], a:0, why:"Un mot de passe ne se donne dans aucun formulaire de sondage ou d'inscription." },
  { part:3, q:"Un SMS inconnu t'envoie un lien vers un formulaire « urgent ». Quel bon réflexe ?", o:["Ne pas cliquer et passer par le site officiel","Remplir vite avant la fin du délai","Le transférer à tous ses contacts"], a:0, why:"Un message surprise, un lien et de l'urgence : c'est souvent une arnaque." },
  { part:3, q:"Avant de donner une information, que te demandes-tu ?", o:["Qui la reçoit et pourquoi on la demande","Combien de temps ça prend","Si le formulaire est joli"], a:0, why:"On donne l'information utile à quelqu'un qu'on connaît, pour une raison claire." },
  { part:4, q:"Lequel de ces outils sert à créer des formulaires ?", o:["Tally","La corbeille","L'explorateur de fichiers"], a:0, why:"Tally, Google Forms et Sphinx permettent de créer un formulaire et de lire les réponses." },
  { part:4, q:"Tu crées un formulaire. Quand rendre un champ obligatoire ?", o:["Seulement si on ne peut pas se passer de la réponse","Pour tous les champs, par sécurité","Jamais"], a:0, why:"Trop de champs obligatoires fatiguent et font abandonner. Le reste reste facultatif." },
  { part:4, q:"Quelle question n'a pas sa place dans ton formulaire d'inscription ?", o:["Quel est ton mot de passe ?","Quel est ton prénom ?","Dans quelle classe es-tu ?"], a:0, why:"Un formulaire ne demande que ce dont il a besoin, jamais un mot de passe." }
];
const FQ_COUNT = 8;

const PARTS = [
  { k:'champs', n:1, title:"Les champs d'un formulaire", hl:"champs", img:'keypace-perso-formulaire', desc:"Un formulaire est une suite de champs. Tu découvres les principaux types, puis tu choisis le bon champ pour chaque question.", prev:['11 types de champs','5 questions'] },
  { k:'oblig', n:2, title:"Obligatoire ou facultatif", hl:"Obligatoire", img:'keypace-mascot-idea', desc:"L'étoile, les messages d'erreur, la touche Tab. Tu remplis un vrai formulaire d'inscription et tu vois ce qui bloque l'envoi.", prev:['Étoile rouge','Erreurs','Touche Tab'] },
  { k:'infos', n:3, title:"Quelles informations donner ?", hl:"informations", img:'keypace-perso-mot-de-passe', desc:"Je donne, je vérifie d'abord, je ne donne pas. Six situations pour savoir quoi répondre quand un formulaire te demande quelque chose.", prev:['6 situations','3 réflexes'] },
  { k:'creer', n:4, title:"Créer un formulaire", hl:"Créer", img:'keypace-mascot-cheer', desc:"Sphinx, Tally, Google Forms : à quoi ils servent. Puis tu répares un mauvais formulaire en repérant ses erreurs.", prev:['3 outils','Formulaire à réparer'] }
];
const hlTitle = p => p.title.replace(p.hl, `<em>${p.hl}</em>`);

const $ = s => document.querySelector(s);
const shuffle = a => a.map(x => [Math.random(), x]).sort((x,y) => x[0]-y[0]).map(x => x[1]);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const store = { get(){ try{ return JSON.parse(localStorage.getItem('kp-formulaire-done')||'{}'); }catch(e){ return {}; } }, set(o){ try{ localStorage.setItem('kp-formulaire-done', JSON.stringify(o)); }catch(e){} } };
let done = store.get(), io = null;
const BEST_KEY = 'kp-formulaire-quiz-best';
const getBest = () => { try{ return +localStorage.getItem(BEST_KEY) || 0; }catch(e){ return 0; } };
const setBest = n => { try{ localStorage.setItem(BEST_KEY, String(n)); }catch(e){} };
const allDone = () => PARTS.every(p => done[p.k]);
function completePart(k){
  done[k] = true; store.set(done);
  const f = $('#finish'), p = PARTS.find(x => x.k === k);
  if (f && '#formulaire/'+p.n === location.hash){ f.textContent = 'Terminée ✓'; f.className = 'btn ok'; const r = $('#restart'); if (r) r.hidden = false; refreshNext(); }
}
function refreshNext(){ const nx = $('#next4'); if (!nx) return; if (allDone()){ nx.textContent = 'Quiz final →'; nx.onclick = () => { location.hash = 'formulaire/quiz'; }; } }
function show(id){ document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === id)); window.scrollTo(0,0); }

function route(){
  if (io){ io.disconnect(); io = null; }
  const h = location.hash.replace('#','');
  if (h === 'formulaire') return renderHub();
  if (h === 'formulaire/quiz') return allDone() ? renderFinalQuiz() : renderHub();
  const m = h.match(/^formulaire\/(\d)$/);
  if (m && PARTS[m[1]-1]) return renderLesson(PARTS[m[1]-1]);
  renderHub();
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g){ if (g.dataset.go === 'cours'){ location.href = '/?view=lessons'; return; } location.hash = g.dataset.go === 'hub' ? 'formulaire' : g.dataset.go; return; }
  if (e.target.id === 'restart'){ const p = PARTS.find(x => '#formulaire/'+x.n === location.hash); if (p) renderLesson(p); return; }
  if (e.target.id === 'reset-all'){ if (confirm("Effacer ta progression dans ce module ? Tu pourras tout refaire depuis le début.")){ done = {}; store.set(done); try{ localStorage.removeItem(BEST_KEY); }catch(err){} renderHub(); } return; }
  if (e.target.id === 'finish'){ const p = PARTS.find(x => '#formulaire/'+x.n === location.hash); if (p){ completePart(p.k); location.hash = 'formulaire'; } }
});

/* ---------------- Grille ---------------- */
function grilleHtml(){
  return `<div class="fz-grille"><h4>Ta fiche du rangement</h4>${GRILLE.map(r => `<div class="fz-g ${done[r.k]?'done':'todo'}"><div class="fz-tick">${done[r.k]?'✓':''}</div><div><b>${r.t}</b><span>${r.q}</span></div></div>`).join('')}</div>`;
}

/* ---------------- Hub ---------------- */
function partCard(p){
  const d = done[p.k];
  return `<button class="part ${d?'done':''}" onclick="location.hash='formulaire/${p.n}'">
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
    <div class="qb-txt"><span class="qb-tag">Quiz final · 🔒 Verrouillé</span><h2>Le quiz du formulaire</h2><p>Termine les 4 parties pour le débloquer. Il reprend tout le module, question après question, au hasard.</p></div>
    <div class="qb-act"><div class="qb-prog"><i style="width:${n/PARTS.length*100}%"></i></div><span style="font-size:12.5px;color:var(--muted)">${n}/${PARTS.length} parties terminées</span></div></section>`;
  return `<section class="qbanner"><img src="/images/keypace-pose-6.webp" alt="">
    <div class="qb-txt"><span class="qb-tag">Module terminé, bravo !</span><h2>Teste-toi avec le quiz <em>du formulaire</em></h2><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties, une à la fois. Tu peux rejouer autant de fois que tu veux.</p>
      <div class="qb-meta"><span>${FQ_COUNT} questions</span><span>Au hasard</span>${best ? `<span>Meilleur score : ${best}/${FQ_COUNT}</span>` : ''}</div></div>
    <div class="qb-act"><button class="btn primary" onclick="location.hash='formulaire/quiz'" style="font-size:16px;padding:14px 26px">Jouer →</button></div></section>`;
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
  $('#lesson-hero').innerHTML = `<div class="hero small"><div class="wrap"><div class="txt"><span class="tag">Quiz final</span><h1>Le quiz <em>du formulaire</em></h1><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties. Une à la fois, dans un ordre différent à chaque fois.</p></div><img src="/images/keypace-mascot-cheer.webp" alt=""></div></div>`;
  $('#lesson-root').innerHTML = `<div id="fq"></div><div class="lesson-foot"><button class="btn" onclick="location.hash='formulaire'">← Retour au module</button><span></span></div>`;
  show('v-lesson'); initFinalQuiz($('#fq'));
}
function initFinalQuiz(el){
  let deck = drawFinalDeck(), i = 0, picked = null, res = [];
  const draw = () => {
    if (i >= deck.length){
      const sc = res.filter(Boolean).length, N = deck.length, best = getBest(), isBest = sc > best;
      if (isBest) setBest(sc);
      const msg = sc === N ? 'Sans faute ! Tu sais remplir un formulaire sans te tromper.' : sc >= N*0.8 ? 'Excellent, presque parfait.' : sc >= N*0.5 ? 'Bien joué, encore quelques points à revoir.' : 'Pas facile ! Reprends les parties puis retente.';
      const missed = deck.map((q,k) => ({ q, ok:res[k] })).filter(x => !x.ok);
      el.innerHTML = `<section class="qz" style="margin-top:34px"><div class="qz-top"><h2>Résultat du quiz</h2></div>
        <div class="res"><div class="score">${sc}/${N}</div><div><p style="font-size:17px;font-weight:600">${msg}</p><p style="color:var(--muted);font-size:14px">${isBest && sc > 0 ? 'Nouveau meilleur score !' : `Meilleur score : ${Math.max(best, sc)}/${N}`}</p></div></div>
        ${missed.length ? `<div class="miss-list"><b style="font-family:'Bricolage Grotesque',sans-serif;font-size:17px">À revoir</b>${missed.map(x => `<div><span class="fq-part">Partie ${x.q.part}</span> ${x.q.q}<small>Bonne réponse : ${x.q.o[x.q.a]}. ${x.q.why}</small></div>`).join('')}</div>` : ''}
        <div class="btnrow" style="margin-top:22px"><button class="btn primary" id="fq-again">Rejouer avec de nouvelles questions</button><button class="btn" onclick="location.hash='formulaire'">Retour au module</button></div></section>`;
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
  ({ champs:initChamps, oblig:initOblig, infos:initInfos, creer:initCreer })[p.k]($('#lesson-body'), () => completePart(p.k));
}
function footer(p){
  const prev = PARTS[p.n-2], next = PARTS[p.n];
  const nextBtn = next ? `<button class="btn dark" onclick="location.hash='formulaire/${next.n}'">${next.title} →</button>`
    : (allDone() ? `<button class="btn dark" id="next4" onclick="location.hash='formulaire/quiz'">Quiz final →</button>` : `<button class="btn dark" id="next4" onclick="location.hash='formulaire'">Retour au module</button>`);
  return `<div class="lesson-foot">
    ${prev ? `<button class="btn" onclick="location.hash='formulaire/${prev.n}'">← ${prev.title}</button>` : `<button class="btn" onclick="location.hash='formulaire'">← Retour au module</button>`}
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


const FORMIMG = '/images/keypace-perso-formulaire.webp';
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const say = t => `<div class="fc-say"><img src="${FORMIMG}" alt=""><div class="fc-bubble">${t}</div></div>`;
let uid = 0;
/* Enchaîne plusieurs questions dans une boîte ; label = texte du bouton après la dernière bonne réponse. */
function seq(box, list, onLast, labelLast){
  let i = 0;
  const go = () => {
    box.innerHTML = `<div class="fz-cap">Question ${i + 1} sur ${list.length}</div><div class="q-here"></div>`;
    ask(box.querySelector('.q-here'), list[i], () => { i++; if (i < list.length) go(); else onLast(); }, i < list.length - 1 ? 'Question suivante' : (labelLast || 'Suite'));
  };
  go();
}

/* ---------------- Hub : aperçus ---------------- */
const MINI = {
  champs:`<div class="fc-mn"><span>Prénom ____</span><span>○ Oui  ○ Non</span></div>`,
  oblig:`<div class="fc-mn"><span>Prénom <b style="color:#d93025">*</b></span><span>Tél. (facultatif)</span></div>`,
  infos:`<div class="fc-mn f"><span>Je donne</span><span>Je vérifie</span><span>Jamais</span></div>`,
  creer:`<div class="fc-mn f"><img src="/images/tool-sphinx.png" alt="" style="width:26px;height:26px"><img src="/images/tool-tally.svg" alt="" style="width:26px;height:26px"><img src="/images/tool-google-forms.png" alt="" style="width:26px;height:26px"></div>`
};
const REFLEX = ["Le bon type de champ pour chaque question.", "Une étoile veut dire obligatoire.", "Je donne seulement ce qui est utile, à quelqu'un que je connais."];

/* ---------------- Partie 1 : les champs ---------------- */
function fieldGallery(){
  const n = 'g' + (++uid);
  const T = [
    ['Texte court', `<input class="fm-in" placeholder="Léa" aria-label="Texte court">`, "Une réponse courte : prénom, ville, un mot."],
    ['Texte long', `<textarea class="fm-ta" placeholder="Écris ici…" aria-label="Texte long"></textarea>`, "Une réponse de plusieurs phrases : un avis, un message."],
    ['E-mail', `<input class="fm-in" type="email" placeholder="lea@exemple.be" aria-label="E-mail">`, "Une adresse mail. Le champ vérifie qu'il y a un @."],
    ['Téléphone', `<input class="fm-in" type="tel" placeholder="0470 12 34 56" aria-label="Téléphone">`, "Un numéro de téléphone, avec des chiffres."],
    ['Nombre', `<input class="fm-in" type="number" placeholder="12" aria-label="Nombre">`, "Un âge, une quantité : seulement des chiffres."],
    ['Date', `<input class="fm-in" type="date" aria-label="Date">`, "Un jour précis : le calendrier t'évite les erreurs de format."],
    ['Choix unique', `<div class="fm-ch"><label><input type="radio" name="${n}r"> 1re</label><label><input type="radio" name="${n}r"> 2e</label><label><input type="radio" name="${n}r"> 3e</label></div>`, "Une seule réponse parmi quelques choix. Ronds : un seul se coche."],
    ['Choix multiples', `<div class="fm-ch"><label><input type="checkbox"> Foot</label><label><input type="checkbox"> Danse</label><label><input type="checkbox"> Musique</label></div>`, "Plusieurs réponses possibles. Cases carrées : on en coche autant qu'on veut."],
    ['Liste déroulante', `<select class="fm-sel" aria-label="Liste déroulante"><option>Choisis…</option><option>Belgique</option><option>France</option><option>Canada</option></select>`, "Une seule réponse dans une longue liste : pays, ville, école."],
    ['Échelle', `<div class="fm-scale">${[1,2,3,4,5].map(i => `<button type="button">${i}</button>`).join('')}</div>`, "Une note : de 1 (pas du tout) à 5 (tout à fait)."],
    ['Fichier à joindre', `<input type="file" class="fm-in" aria-label="Fichier à joindre">`, "Une photo, un document. Ici, rien n'est envoyé : c'est un exercice."]
  ];
  return `<div class="fm-gal">${T.map(t => `<div class="fm-t"><span class="fm-tag">${t[0]}</span>${t[1]}<small>${t[2]}</small></div>`).join('')}</div>`;
}
function initChamps(el, onEnd){
  el.innerHTML = say("Un formulaire, c'est une suite de champs. Voici les principaux : essaie-les !") +
    `<div class="fz-card"><div class="fz-cap">Étape 1 sur 2 : les types de champs</div>
    <p class="fz-qh">Chaque champ est fait pour un genre de réponse. Clique dedans, tape, coche : tout fonctionne vraiment. Retiens : <b>ronds = un seul choix</b>, <b>carrés = plusieurs choix</b>.</p>
    ${fieldGallery()}<div style="margin-top:14px"><button class="btn primary" id="fm-go1">J'ai tout essayé : les questions</button></div></div>
    <div class="fz-card" id="fm-s2" hidden></div>`;
  const s2 = el.querySelector('#fm-s2');
  el.querySelector('#fm-go1').onclick = () => { s2.hidden = false; s2.scrollIntoView({ behavior:'smooth', block:'start' }); run(); };
  function run(){
    const Q = [
      { q:"Tu dois indiquer UNE classe : 1re, 2e, 3e ou 4e. Quel champ ?", opts:["Texte long", "Choix unique (ronds)", "Choix multiples (carrés)"], ok:1, why:"Une seule réponse parmi quelques choix : des ronds, ou une liste déroulante.", nope:"Il faut qu'on ne puisse choisir qu'une classe à la fois." },
      { q:"Tu dois cocher tous les sports que tu pratiques. Quel champ ?", opts:["Choix unique (ronds)", "Choix multiples (carrés)", "Nombre"], ok:1, why:"Plusieurs réponses possibles : des cases carrées.", nope:"On peut pratiquer plusieurs sports : il faut pouvoir cocher plusieurs cases." },
      { q:"On te demande ton avis sur le spectacle, en quelques phrases. Quel champ ?", opts:["Texte court", "Texte long", "Échelle"], ok:1, why:"Une réponse de plusieurs phrases demande un grand champ : le texte long.", nope:"Pense à la place nécessaire pour écrire plusieurs phrases." },
      { q:"On te demande ta date de naissance. Quel champ est le plus sûr ?", opts:["Date", "Nombre", "Fichier à joindre"], ok:0, why:"Le champ date évite les formats mélangés (12/05, 12-5, « le douze mai »).", nope:"Un champ existe spécialement pour les jours du calendrier." },
      { q:"Tu dois joindre la photo de ton devoir. Quel champ ?", opts:["Fichier à joindre", "Texte long", "Liste déroulante"], ok:0, why:"Le champ fichier ouvre ton ordinateur pour choisir la photo.", nope:"Il faut envoyer un fichier, pas écrire du texte." }
    ];
    seq(s2, Q, () => {
      s2.insertAdjacentHTML('beforeend', endCard("Partie 1 terminée", "Tu reconnais les principaux types de champs et tu sais lequel choisir : texte court ou long, e-mail, téléphone, nombre, date, choix unique ou multiple, liste, échelle, fichier. Une ligne de plus sur ta fiche."));
      onEnd();
    }, 'Terminer');
  }
}

/* ---------------- Partie 2 : obligatoire ou facultatif ---------------- */
function initOblig(el, onEnd){
  el.innerHTML = say("Certains champs bloquent l'envoi, d'autres non. Voyons comment les reconnaître.") +
    `<div class="fz-card" id="fo-1"></div><div class="fz-card" id="fo-2" hidden></div>`;
  const s1 = el.querySelector('#fo-1'), s2 = el.querySelector('#fo-2');
  s1.innerHTML = `<div class="fz-cap">Étape 1 sur 2 : l'étoile</div>
    <div class="fm-form" style="max-width:420px">
      <div class="fm-f"><label>Prénom<span class="fm-req">*</span></label><input class="fm-in" placeholder="Léa" aria-label="Prénom"></div>
      <div class="fm-f"><label>Téléphone<span class="fm-opt">(facultatif)</span></label><input class="fm-in" placeholder="0470 12 34 56" aria-label="Téléphone"></div>
    </div><div id="fo-q" style="margin-top:14px"></div>`;
  ask(s1.querySelector('#fo-q'), { q:"Comment reconnais-tu un champ obligatoire ?", opts:["Une petite étoile rouge à côté du nom", "Il est plus grand que les autres", "Il est toujours tout en haut"], ok:0,
    why:"L'étoile (ou le mot « obligatoire ») veut dire : sans réponse, le formulaire ne part pas. Les champs sans étoile sont facultatifs. Certains formulaires écrivent plutôt « facultatif » : lis bien.",
    nope:"Regarde le formulaire ci-dessus : qu'est-ce qui distingue Prénom de Téléphone ?" }, () => { s2.hidden = false; build(); s2.scrollIntoView({ behavior:'smooth', block:'start' }); }, "Remplir un formulaire");
  function build(){
    s2.innerHTML = `<div class="fz-cap">Étape 2 sur 2 : inscris-toi au tournoi</div>
      <p class="fz-qh">Commence par cliquer sur Envoyer sans rien écrire, pour voir ce que le formulaire te dit. Puis remplis-le : utilise la touche <b>Tab</b> pour passer d'un champ au suivant (<b>Maj + Tab</b> pour revenir en arrière). Tout est inventé : rien n'est envoyé.</p>
      <form class="fm-form" novalidate style="max-width:460px">
        <h4>Tournoi de jeux de société</h4><div class="fm-intro">Les champs marqués d'une étoile sont obligatoires.</div>
        <div class="fm-f" data-k="pre"><label for="fo-pre">Prénom<span class="fm-req">*</span></label><input id="fo-pre" class="fm-in" autocomplete="off"><div class="fm-e">Ce champ est obligatoire.</div></div>
        <div class="fm-f" data-k="nom"><label for="fo-nom">Nom<span class="fm-req">*</span></label><input id="fo-nom" class="fm-in" autocomplete="off"><div class="fm-e">Ce champ est obligatoire.</div></div>
        <div class="fm-f" data-k="mail"><label for="fo-mail">Adresse e-mail<span class="fm-req">*</span></label><input id="fo-mail" class="fm-in" autocomplete="off" placeholder="par exemple : lea.martin@exemple.be"><div class="fm-e">Ce champ est obligatoire.</div></div>
        <div class="fm-f" data-k="tel"><label for="fo-tel">Téléphone<span class="fm-opt">(facultatif)</span></label><input id="fo-tel" class="fm-in" autocomplete="off"></div>
        <div class="fm-f" data-k="msg"><label for="fo-msg">Un mot pour l'organisateur<span class="fm-opt">(facultatif)</span></label><textarea id="fo-msg" class="fm-ta"></textarea></div>
        <div class="fm-f" data-k="ok"><label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="fo-ok"> J'ai lu le règlement<span class="fm-req">*</span></label><div class="fm-e">Coche cette case pour continuer.</div></div>
        <button class="fm-send" type="submit">Envoyer</button>
      </form><div class="fc-msg"></div>`;
    const form = s2.querySelector('form'), msg = s2.querySelector('.fc-msg');
    let tries = 0, sent = false;
    form.addEventListener('submit', e => {
      e.preventDefault(); if (sent) return;
      const v = k => form.querySelector('#fo-' + k), box = k => form.querySelector(`[data-k="${k}"]`);
      const bad = [];
      const chk = (k, ok, text) => { const b = box(k); b.classList.toggle('err', !ok); if (!ok){ if (text) b.querySelector('.fm-e').textContent = text; bad.push(k); } };
      chk('pre', v('pre').value.trim().length > 0, "Ce champ est obligatoire.");
      chk('nom', v('nom').value.trim().length > 0, "Ce champ est obligatoire.");
      const m = v('mail').value.trim();
      chk('mail', /^\S+@\S+\.\S+$/.test(m), m ? "Cette adresse n'a pas la bonne forme : il manque le @ ou le point. Exemple : lea@exemple.be" : "Ce champ est obligatoire.");
      chk('ok', v('ok').checked, "Coche cette case pour continuer.");
      tries++;
      if (bad.length){
        const first = v(bad[0]); if (first) first.focus();
        msg.innerHTML = `<div class="fz-fb bad"><b>Le formulaire ne part pas.</b> ${bad.length === 1 ? 'Un champ rouge' : bad.length + ' champs rouges'} à corriger : lis le message sous chaque champ. Le curseur est déjà placé sur le premier. ${tries === 1 ? 'Remarque : Téléphone et Un mot pour l\'organisateur ne sont pas rouges, car ils sont facultatifs.' : ''}</div>`;
        return;
      }
      sent = true; form.querySelectorAll('input,textarea,button').forEach(x => x.disabled = true);
      msg.innerHTML = `<div class="fz-fb good"><b>Envoyé (pour de faux).</b> Les champs obligatoires étaient remplis et l'adresse avait la bonne forme. Les champs facultatifs ${v('tel').value.trim() || v('msg').value.trim() ? 'auraient pu rester vides.' : 'sont restés vides, et ce n\'était pas un problème.'}</div>` +
        endCard("Partie 2 terminée", "Une étoile veut dire obligatoire. Un champ rouge te dit ce qui bloque, et le message explique pourquoi. Tab passe au champ suivant, Maj + Tab revient en arrière. Une ligne de plus sur ta fiche.");
      onEnd();
    });
  }
}

/* ---------------- Partie 3 : quelles informations donner ? ---------------- */
function initInfos(el, onEnd){
  el.innerHTML = say("Un formulaire demande, mais tu n'es pas obligé de tout donner. Voyons quoi répondre.") +
    `<div class="fz-card"><div class="fz-cap">Trois réponses possibles</div>
    <div class="fm-bin"><div class="g"><b>Je donne</b>L'information est utile, je sais qui la reçoit.</div><div class="v"><b>Je vérifie d'abord</b>C'est parfois normal, mais je contrôle avant.</div><div class="n"><b>Je ne donne pas</b>Cette information ne se donne pas ici.</div></div></div>
    <div class="fz-card" id="fi-q" style="margin-top:16px"></div>`;
  const Q = [
    { q:"Tu t'inscris au club de foot de ton quartier, que tu connais. Le formulaire demande ton prénom, ton nom et ta date de naissance.", opts:["Je donne", "Je vérifie d'abord", "Je ne donne pas"], ok:0, why:"Ce sont des informations utiles pour t'inscrire, et tu sais qui les reçoit.", nope:"Le club est connu et ces informations servent à t'inscrire. Réfléchis à ce qui est utile." },
    { q:"Un « sondage avec cadeau à gagner » demande ton adresse mail ET le mot de passe de ta boîte mail.", opts:["Je donne", "Je vérifie d'abord", "Je ne donne pas"], ok:2, why:"Un mot de passe ne se donne dans aucun formulaire. Personne de sérieux ne le demande.", nope:"Pense à ce que permet un mot de passe : entrer dans ton compte à ta place." },
    { q:"Sur une boutique en ligne que tu connais, la page de paiement demande le numéro de ta carte bancaire.", opts:["Je donne", "Je vérifie d'abord", "Je ne donne pas"], ok:1, why:"C'est normal pour payer, mais seulement sur une vraie page de paiement : bonne adresse du site, petit cadenas, boutique connue. Demande à un adulte si tu hésites.", nope:"Ce n'est ni à donner les yeux fermés, ni toujours à refuser : il y a des choses à contrôler." },
    { q:"Le sondage de l'école sur la cantine demande ton numéro de registre national.", opts:["Je donne", "Je vérifie d'abord", "Je ne donne pas"], ok:2, why:"Un sondage n'a pas besoin de ce numéro. Un formulaire ne doit demander que ce dont il a besoin. Ce numéro se donne seulement pour une démarche officielle.", nope:"Pour un sondage sur la cantine, est-ce vraiment nécessaire ?" },
    { q:"Un SMS inconnu dit : « Ton colis est bloqué, remplis vite ce formulaire » avec un lien.", opts:["Je donne", "Je vérifie d'abord", "Je ne donne pas"], ok:2, why:"Message surprise, lien et urgence : c'est souvent une arnaque. Ne clique pas. Si tu attends un colis, va sur le site officiel du transporteur, que tu tapes toi-même.", nope:"Un message que tu n'attendais pas, avec un lien et de l'urgence : méfiance." },
    { q:"L'école te fait remplir l'inscription à un stage : le numéro de téléphone d'un parent est obligatoire.", opts:["Je donne", "Je vérifie d'abord", "Je ne donne pas"], ok:0, why:"L'organisateur en a besoin pour prévenir en cas de souci, et tu sais qui reçoit l'information et pourquoi.", nope:"L'école est connue et le numéro sert à joindre ta famille en cas de besoin." }
  ];
  seq(el.querySelector('#fi-q'), Q, () => {
    el.querySelector('#fi-q').insertAdjacentHTML('beforeend', endCard("Partie 3 terminée", "Trois réflexes : je donne seulement ce qui est utile, à quelqu'un que je connais, pour une raison claire. Je vérifie avant un paiement ou une démarche officielle. Je ne donne jamais un mot de passe. Une ligne de plus sur ta fiche."));
    onEnd();
  }, 'Terminer');
}

/* ---------------- Partie 4 : créer un formulaire ---------------- */
const TOOLS = [
  { k:'sphinx', name:'Sphinx', img:'/images/tool-sphinx.png', line:"Pour des enquêtes plus poussées.",
    li:["Un éditeur français (Le Sphinx) : Sphinx Declic pour les enquêtes en ligne, Sphinx iQ 3 pour concevoir, diffuser et analyser une enquête en détail.", "Fait pour les enquêtes et les études : questionnaires longs, analyse des réponses.", "Le prix est donné sur demande : à vérifier auprès de l'éditeur."], warn:"Je n'ai pas vérifié les conditions pour les écoles : renseigne-toi sur le site de l'éditeur." },
  { k:'tally', name:'Tally', img:'/images/tool-tally.svg', line:"Un formulaire écrit comme un document.",
    li:["On ajoute les champs en tapant la touche « / », comme dans un éditeur de notes.", "Des champs variés : texte, choix, liste à choix multiples, classement, grille.", "Chaque question peut être rendue obligatoire dans ses réglages.", "On peut faire apparaître une question selon une réponse précédente (logique conditionnelle)."], warn:"Les offres et les fonctions changent : vérifie sur le site de l'outil." },
  { k:'google', name:'Google Forms', img:'/images/tool-google-forms.png', line:"Le plus répandu, avec un compte Google.",
    li:["Il faut un compte Google.", "Types de questions : réponse courte, paragraphe, choix multiples, cases à cocher, liste déroulante, échelle, date, heure, fichier à importer.", "Un interrupteur « Obligatoire » se trouve sous chaque question.", "Les réponses se lisent dans un tableau, et on peut partager le formulaire par un lien."], warn:"Les offres et les fonctions changent : vérifie sur le site de l'outil." }
];
function initCreer(el, onEnd){
  el.innerHTML = say("Un jour, c'est toi qui poseras les questions. Voici trois outils pour créer un formulaire.") +
    `<div class="fz-card"><div class="fz-cap">Étape 1 sur 2 : trois outils</div>
    <p class="fz-qh">Touche chaque outil pour voir à quoi il sert. Les principes sont les mêmes partout : un champ par question, le bon type de champ, obligatoire seulement si nécessaire.</p>
    <div class="fm-tools">${TOOLS.map((t, i) => `<button class="fm-tool" data-i="${i}"><img src="${t.img}" alt="Logo ${t.name}"><b>${t.name}</b><span>${t.line}</span></button>`).join('')}</div>
    <div id="fm-det"></div><div id="fm-go" style="margin-top:12px" hidden><button class="btn primary" id="fm-go2">Réparer un formulaire</button></div></div>
    <div class="fz-card" id="fm-s2" hidden></div>`;
  const det = el.querySelector('#fm-det'), seen = new Set(), s2 = el.querySelector('#fm-s2');
  el.querySelectorAll('.fm-tool').forEach(b => b.onclick = () => {
    const t = TOOLS[+b.dataset.i]; seen.add(b.dataset.i);
    el.querySelectorAll('.fm-tool').forEach(x => x.classList.toggle('on', x === b));
    det.innerHTML = `<div class="fm-det"><b style="font-size:17px">${t.name}</b><ul>${t.li.map(x => `<li>${x}</li>`).join('')}</ul><div class="fm-warn">${t.warn}</div></div>`;
    if (seen.size === TOOLS.length) el.querySelector('#fm-go').hidden = false;
  });
  el.querySelector('#fm-go2').onclick = () => { s2.hidden = false; repair(); s2.scrollIntoView({ behavior:'smooth', block:'start' }); };
  function repair(){
    const S = [
      ["Il demande un mot de passe", true], ["La classe est à écrire à la main alors qu'il y a seulement quatre choix", true],
      ["Tous les champs sont obligatoires, même le commentaire", true], ["Il ne dit pas qui reçoit les réponses ni pourquoi", true],
      ["Le titre dit clairement de quoi il s'agit", false], ["Le prénom est obligatoire", false], ["Le champ e-mail est un vrai champ e-mail", false]
    ];
    s2.innerHTML = `<div class="fz-cap">Étape 2 sur 2 : répare ce formulaire</div>
      <p class="fz-qh">Voici un formulaire mal fait. Touche toutes les phrases qui sont des <b>erreurs</b>, puis vérifie.</p>
      <div class="fm-form" style="max-width:440px">
        <h4>Inscription au tournoi de jeux vidéo</h4>
        <div class="fm-f"><label>Prénom<span class="fm-req">*</span></label><input class="fm-in" placeholder="Prénom" aria-label="Prénom" disabled></div>
        <div class="fm-f"><label>Adresse e-mail<span class="fm-req">*</span></label><input class="fm-in" type="email" placeholder="exemple@mail.be" aria-label="E-mail" disabled></div>
        <div class="fm-f"><label>Classe<span class="fm-req">*</span></label><input class="fm-in" placeholder="1re, 2e, 3e ou 4e" aria-label="Classe" disabled></div>
        <div class="fm-f"><label>Mot de passe de ton compte<span class="fm-req">*</span></label><input class="fm-in" placeholder="••••••••" aria-label="Mot de passe" disabled></div>
        <div class="fm-f"><label>Commentaire<span class="fm-req">*</span></label><textarea class="fm-ta" aria-label="Commentaire" disabled></textarea></div>
        <button class="fm-send" type="button" disabled>Envoyer</button>
      </div>
      <div class="fc-lieux" id="fm-l"></div><button class="btn primary" id="fm-v">Vérifier</button><div class="fc-msg"></div>`;
    const wrap = s2.querySelector('#fm-l'), msg = s2.querySelector('.fc-msg'), sel = new Set();
    S.forEach((s, i) => {
      const b = document.createElement('button'); b.className = 'fc-lieu'; b.innerHTML = `<span>${s[0]}</span>`;
      b.onclick = () => { if (b.dataset.lock) return; sel.has(i) ? (sel.delete(i), b.classList.remove('sel')) : (sel.add(i), b.classList.add('sel')); };
      wrap.appendChild(b);
    });
    s2.querySelector('#fm-v').onclick = function(){
      const ok = S.every((s, i) => s[1] === sel.has(i));
      [...wrap.children].forEach((b, i) => { b.dataset.lock = 1; b.classList.remove('sel'); b.classList.add(S[i][1] ? 'ko' : 'ok'); });
      this.disabled = true;
      msg.innerHTML = (ok ? '<div class="fz-fb good"><b>Oui.</b> ' : '<div class="fz-fb bad"><b>Pas tout à fait.</b> ') +
        "En rouge, les quatre erreurs : un mot de passe ne se demande jamais, un choix parmi quelques-uns se propose en ronds ou en liste, le commentaire doit rester facultatif, et un bon formulaire dit qui reçoit les réponses et pourquoi. En vert, ce qui était bien fait.</div>" +
        endCard("Partie 4 terminée", "Tu connais trois outils (Sphinx, Tally, Google Forms) et les erreurs à éviter : pas de mot de passe, le bon type de champ, obligatoire seulement si nécessaire, et dire à quoi servent les réponses. Ta fiche est complète : place au quiz final.");
      onEnd();
    };
  }
}

route();
