/* Espace enseignant : accueil prof, liste des classes et page d'une classe (onglets Suivi, Devoirs, Réglages).
   Chargé à la demande par index.html (app._kpProfLoad) : le site reste un fichier unique sous son budget de poids.
   Pas de shadow DOM : la page d'une classe réutilise les fonctions de l'appli (réglages, devoirs, exports),
   qui cherchent leurs éléments dans le document. Tous les styles sont donc préfixés (.kpp, k-*).
   L'en-tête (nav#main-nav) et le pied de page restent ceux de l'appli.
   Données : api/classes.js (teacher-overview, teacher-today, class-feed, class-detail, student-detail).
   Source de travail : maquettes/prof-accueil.html et maquettes/prof-classe-v2.html. */
(function(){
'use strict';
var CSS=`
.kpp{--violet:#6D5DF5;--blue:#2F7DF6;--green:#1FA971;--red:#E5484D;--accent2:#FF8A3D;--soft:#8A8275;--line:#F1ECE4;--mut:#5E574C;max-width:1120px;margin:0 auto;padding:0 24px 70px;color:var(--txt);font-size:16px;line-height:1.5}
@media(max-width:700px){.kpp{padding:0 16px 60px}}
.kpp *{box-sizing:border-box}
.kpp h1,.kpp h2,.kpp h3,.kpp h4{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;letter-spacing:-.025em;margin:0}
.kpp p{margin:0}
.kpp button{font-family:inherit;cursor:pointer;color:inherit}
.kpp .k-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:12px;padding:11px 16px;font:inherit;font-weight:700;font-size:14.5px;border:1.5px solid var(--border);background:#fff;color:var(--txt);transition:transform .15s,border-color .15s,box-shadow .15s;white-space:nowrap;text-decoration:none}
.kpp .k-btn:hover{transform:translateY(-1px);border-color:#D6CCBB}
.kpp .k-acc{background:var(--accent);border-color:var(--accent);color:#fff;box-shadow:0 4px 0 #C2341B}
.kpp .k-acc:hover{border-color:var(--accent)}
.kpp .k-acc:active{transform:translateY(2px);box-shadow:0 1px 0 #C2341B}
.kpp .k-btn:disabled{opacity:.6;cursor:default;transform:none}
.kpp .k-sm{padding:8px 12px;font-size:13.5px}
.kpp .k-link{font:inherit;font-weight:700;font-size:14px;color:var(--accent);background:none;border:none;padding:0}
.kpp .k-in{opacity:0;transform:translateY(16px);animation:kppUp .6s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:var(--d,0s)}
@keyframes kppUp{to{opacity:1;transform:none}}
.kpp .k-fade{animation:kppFade .45s ease both}
@keyframes kppFade{from{opacity:0;transform:translateY(8px)}}
@keyframes kppPulse{50%{opacity:.25}}
.kpp .k-eyebrow{font:700 12px 'JetBrains Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--accent)}
.kpp .k-card{background:#fff;border:1.5px solid var(--border);border-radius:24px}
.kpp .k-live{flex:none;display:inline-flex;align-items:center;gap:7px;font:700 11px 'JetBrains Mono',monospace;letter-spacing:.08em;color:var(--accent)}
.kpp .k-live::before{content:'';width:7px;height:7px;border-radius:50%;background:var(--accent);animation:kppPulse 1.3s infinite}

/* Bandeau de bienvenue avec Kiko */
.kpp .k-hello{position:relative;display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center;background:linear-gradient(135deg,#FFF3EC,#FFFAF6);border:1.5px solid #FFE0D3;border-radius:30px;padding:34px 36px;margin:34px 0 22px;overflow:hidden}
.kpp .k-hello::before{content:'';position:absolute;right:-80px;top:-120px;width:420px;height:420px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,138,61,.25),transparent);pointer-events:none}
.kpp .k-hello h1{font-size:clamp(32px,4vw,46px);line-height:1.02;margin:8px 0}
.kpp .k-hello p{color:var(--mut);font-size:17px}
.kpp .k-hello p b{color:var(--txt)}
.kpp .k-hello .k-acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:20px;position:relative}
.kpp .k-kiko{position:relative;width:200px;height:170px}
.kpp .k-kiko img{position:absolute;right:0;bottom:-34px;width:170px;filter:drop-shadow(0 18px 20px rgba(0,0,0,.15));animation:kppWave 3.4s ease-in-out infinite;transform-origin:50% 100%}
@keyframes kppWave{0%,100%{transform:rotate(0)}10%{transform:rotate(-5deg)}20%{transform:rotate(3deg)}30%{transform:rotate(0)}}
.kpp .k-bubble{position:absolute;right:120px;top:0;background:var(--txt);color:#fff;font-weight:700;font-size:14px;line-height:1.35;border-radius:16px;padding:10px 14px;width:200px;animation:kppPop .5s .6s cubic-bezier(.3,1.6,.5,1) both}
.kpp .k-bubble::after{content:'';position:absolute;right:-7px;top:22px;border:8px solid transparent;border-left-color:var(--txt);border-right:none}
@keyframes kppPop{from{opacity:0;transform:scale(.8)}}
@media(max-width:820px){.kpp .k-hello{grid-template-columns:1fr;padding:26px 22px}.kpp .k-kiko{display:none}}

.kpp .k-sec{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:30px 0 14px}
.kpp .k-sec h2{font-size:24px}
.kpp .k-sec small,.kpp .k-sec .k-link{font-size:14px;font-weight:700;color:var(--soft)}

/* À faire aujourd'hui : chaque carte a sa couleur (--c), sa teinte (--t) et sa bordure (--b) */
.kpp .k-todo{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.kpp .k-td{position:relative;background:#fff;border:1.5px solid var(--b,var(--border));border-radius:22px;padding:18px 18px 16px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left;font:inherit;transition:transform .2s,border-color .2s,box-shadow .2s;overflow:hidden}
.kpp .k-td:hover{transform:translateY(-4px);border-color:var(--c);box-shadow:0 22px 34px -24px var(--c)}
.kpp .k-td.zero{cursor:default}
.kpp .k-td.zero:hover{transform:none;border-color:var(--b);box-shadow:none}
.kpp .k-td .n{font:700 52px/1 'JetBrains Mono',monospace;color:var(--c);letter-spacing:-.04em}
.kpp .k-td.zero .n{opacity:.45}
.kpp .k-td .ic{position:absolute;right:14px;top:14px;z-index:1;width:38px;height:38px;border-radius:12px;background:var(--t);box-shadow:0 6px 14px -8px var(--c);display:grid;place-items:center;font-size:18px}
.kpp .k-td .dot{position:absolute;right:10px;top:10px;z-index:2;width:10px;height:10px;border-radius:50%;background:var(--red);box-shadow:0 0 0 3px #fff;animation:kppBeat 1.6s ease-in-out infinite}
@keyframes kppBeat{50%{transform:scale(1.25)}}
.kpp .k-td b{font-family:'Bricolage Grotesque',sans-serif;font-size:17px;line-height:1.15}
.kpp .k-td small{color:var(--soft);font-size:13px;line-height:1.35}
.kpp .k-td .go{margin-top:auto;font-weight:700;font-size:14px;color:var(--c)}
.kpp .k-td:not(.zero) .go::after{content:' →'}
.kpp .k-td.zero .go{color:var(--soft)}
@media(max-width:900px){.kpp .k-todo{grid-template-columns:1fr 1fr}}
@media(max-width:520px){.kpp .k-todo{grid-template-columns:1fr}}

/* Cette semaine */
.kpp .k-kpis{display:grid;grid-template-columns:repeat(4,1fr);background:#fff;border:1.5px solid var(--border);border-radius:26px;overflow:hidden}
.kpp .k-kpi{position:relative;padding:22px 24px;border-right:1.5px solid #F2EDE5}
.kpp .k-kpi:last-child{border-right:none}
.kpp .k-kpi small{display:flex;align-items:center;gap:7px;font:700 11px 'JetBrains Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
.kpp .k-kpi small::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--c,var(--txt))}
.kpp .k-kpi>b{display:block;font:700 clamp(44px,5vw,60px)/1 'JetBrains Mono',monospace;letter-spacing:-.05em;margin:10px 0 6px;color:var(--c,var(--txt))}
.kpp .k-kpi>b em{font-style:normal;font-size:18px;color:var(--soft);margin-left:4px;letter-spacing:0}
.kpp .k-kpi>span{font-size:14px;color:var(--mut)}
.kpp .k-kpi u{display:block;height:6px;border-radius:6px;background:#F1ECE4;overflow:hidden;text-decoration:none;margin-top:10px}
.kpp .k-kpi u i,.kpp .k-act u i{display:block;height:100%;width:0;border-radius:6px;background:linear-gradient(90deg,var(--accent2),var(--accent));transition:width 1.2s cubic-bezier(.2,.8,.2,1)}
@media(max-width:900px){.kpp .k-kpis{grid-template-columns:1fr 1fr}.kpp .k-kpi:nth-child(2){border-right:none}.kpp .k-kpi:nth-child(-n+2){border-bottom:1.5px solid #F2EDE5}}
@media(max-width:520px){.kpp .k-kpis{grid-template-columns:1fr}.kpp .k-kpi{border-right:none;border-bottom:1.5px solid #F2EDE5}.kpp .k-kpi:last-child{border-bottom:none}}

/* Activité + historique des classes */
.kpp .k-grid2{display:grid;grid-template-columns:1.25fr .75fr;gap:18px;margin-top:18px;align-items:start}
.kpp .k-grid2>.k-card{padding:22px;min-width:0}
.kpp .k-grid2 h3{font-size:19px;display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.kpp .k-grid2 h3 small{font:700 12px 'JetBrains Mono',monospace;color:var(--soft)}
.kpp .k-chart{display:flex;align-items:flex-end;gap:10px;height:170px;margin-top:26px}
.kpp .k-bar{flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;height:100%;justify-content:flex-end}
.kpp .k-bar u{position:relative;width:100%;max-width:46px;border-radius:10px 10px 4px 4px;background:#FFD2C4;height:0;transition:height 1s cubic-bezier(.2,.8,.2,1);text-decoration:none}
.kpp .k-bar u::after{content:attr(data-v);position:absolute;top:-22px;left:50%;transform:translateX(-50%);font:700 12px 'JetBrains Mono',monospace;color:var(--txt);opacity:0;transition:opacity .3s .8s}
.kpp .k-chart.run .k-bar u::after{opacity:1}
.kpp .k-bar.today u{background:var(--accent)}
.kpp .k-bar span{font:700 12px 'JetBrains Mono',monospace;color:var(--soft)}
.kpp .k-bar.today span{color:var(--txt)}
.kpp .k-legend{display:flex;gap:16px;margin-top:14px;font-size:13px;color:var(--mut)}
.kpp .k-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.kpp .k-fchips,.kpp .k-chips{display:flex;gap:6px;flex-wrap:wrap}
.kpp .k-fchips{margin-top:12px}
.kpp .k-fchips button,.kpp .k-chips button{border:1.5px solid var(--border);background:#fff;border-radius:20px;padding:4px 11px;font-size:12.5px;font-weight:700;color:var(--mut)}
.kpp .k-fchips button.on,.kpp .k-chips button.on{background:var(--txt);border-color:var(--txt);color:#fff}
.kpp .k-feed{position:relative;display:flex;flex-direction:column;margin-top:10px;max-height:236px;overflow:hidden}
.kpp .k-feed::after{content:'';position:absolute;left:0;right:0;bottom:0;height:46px;background:linear-gradient(transparent,#fff);pointer-events:none}
.kpp .k-ev{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid #F2EDE5;font-size:14px;line-height:1.35}
.kpp .k-ev:first-child{border-top:none}
.kpp .k-ev.new{animation:kppSlide .5s cubic-bezier(.2,.8,.2,1)}
@keyframes kppSlide{from{opacity:0;transform:translateY(-10px);background:#FFF3EE}}
.kpp .k-ev .cb{flex:none;min-width:40px;text-align:center;border-radius:8px;padding:2px 6px;font:700 11px 'JetBrains Mono',monospace;color:#fff;background:var(--c)}
.kpp .k-ev .tx{flex:1;min-width:0;overflow-wrap:anywhere}
.kpp .k-ev em,.kpp .k-ticker em,.kpp .k-hist em{font-style:normal;color:var(--soft)}
.kpp .k-ev time{flex:none;font:700 11.5px 'JetBrains Mono',monospace;color:var(--soft)}
.kpp .k-none{padding:14px 0;color:var(--soft);font-size:14px}
.kpp .k-all{display:inline-block;margin-top:10px}
@media(max-width:900px){.kpp .k-grid2{grid-template-columns:1fr}}

/* Cartes de classe : --c, --c2 (dégradé) et --t (teinte du haut de carte) */
.kpp .k-classes{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.kpp .k-cl{position:relative;background:linear-gradient(180deg,var(--t) 0,#fff 118px);border:1.5px solid var(--border);border-radius:24px;padding:20px;display:flex;flex-direction:column;gap:14px;transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .25s,box-shadow .25s;cursor:pointer;overflow:hidden;min-width:0}
.kpp .k-cl::before{content:'';position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,var(--c),var(--c2))}
.kpp .k-cl:hover,.kpp .k-cl:focus-visible{transform:translateY(-6px);border-color:var(--c);box-shadow:0 28px 44px -30px var(--c);outline:none}
.kpp .k-cltop{display:flex;align-items:center;gap:12px;min-width:0}
.kpp .k-clb{flex:none;width:48px;height:48px;border-radius:15px;background:linear-gradient(135deg,var(--c2),var(--c));color:#fff;display:grid;place-items:center;font:700 14px 'JetBrains Mono',monospace;box-shadow:0 8px 16px -8px var(--c)}
.kpp .k-cltop>div{min-width:0}
.kpp .k-cltop b{display:block;font-family:'Bricolage Grotesque',sans-serif;font-size:21px;line-height:1.05;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kpp .k-cltop>div span{font-size:13px;color:var(--soft)}
.kpp .k-chip{margin-left:auto;flex:none;display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:#B8282D;white-space:nowrap}
.kpp .k-chip::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--red)}
.kpp .k-chip.ok{color:var(--soft)}
.kpp .k-chip.ok::before{background:var(--green)}
.kpp .k-act{display:flex;flex-direction:column;gap:6px}
.kpp .k-act div{display:flex;justify-content:space-between;font-size:13px;color:var(--mut)}
.kpp .k-act div b{color:var(--txt)}
.kpp .k-act u{display:block;height:9px;border-radius:9px;background:#F1ECE4;overflow:hidden;text-decoration:none}
.kpp .k-act u i{background:linear-gradient(90deg,var(--c2),var(--c))}
.kpp .k-cls{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.kpp .k-cls div{padding:8px 10px;border-radius:14px;background:var(--light);min-width:0}
.kpp .k-cls small{display:block;font:700 10px 'JetBrains Mono',monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--soft)}
.kpp .k-cls b{font:700 24px/1.1 'JetBrains Mono',monospace;letter-spacing:-.03em}
.kpp .k-clf{display:flex;align-items:center;justify-content:space-between;gap:10px}
.kpp .k-clf .open{font-weight:700;font-size:14px;color:var(--c)}
.kpp .k-clf .open::after{content:'→';display:inline-block;margin-left:5px;transition:transform .2s}
.kpp .k-cl:hover .open::after{transform:translateX(4px)}
.kpp .k-arch{background:none;border:none;padding:4px 6px;border-radius:8px;font-size:12.5px;font-weight:700;color:var(--soft)}
.kpp .k-arch:hover{color:var(--red);background:#FDEBEC}
@media(max-width:900px){.kpp .k-classes{grid-template-columns:1fr 1fr}}
@media(max-width:600px){.kpp .k-classes{grid-template-columns:1fr}}

/* Nouveau prof, sans classe */
.kpp .k-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:8px}
.kpp .k-st{background:#fff;border:1.5px solid var(--border);border-radius:24px;overflow:hidden}
.kpp .k-st .art{height:150px;background:var(--t);display:grid;place-items:center}
.kpp .k-st .art img{height:130px}
.kpp .k-st .bd{padding:18px 20px 22px}
.kpp .k-st .bd b{display:flex;gap:10px;align-items:center;font-family:'Bricolage Grotesque',sans-serif;font-size:19px;margin-bottom:6px}
.kpp .k-st .bd b i{flex:none;width:32px;height:32px;border-radius:10px;background:var(--c);color:#fff;display:grid;place-items:center;font:700 14px 'JetBrains Mono',monospace;font-style:normal}
.kpp .k-st .bd p{color:var(--mut);font-size:15px}
.kpp .k-code{font:700 26px 'JetBrains Mono',monospace;letter-spacing:.12em;background:#fff;border:2px dashed var(--violet);border-radius:14px;padding:10px 16px;color:var(--violet)}
@media(max-width:820px){.kpp .k-steps{grid-template-columns:1fr}}

/* Liste des classes */
.kpp .k-lh{margin:34px 0 22px}
.kpp .k-lh h1{font-size:clamp(32px,4vw,44px);line-height:1.05;margin:6px 0}
.kpp .k-lh p{color:var(--soft)}
.kpp .k-lh p a{color:var(--soft);text-decoration:underline}
.kpp .k-inst{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap;background:#fff;border:1.5px solid var(--border);border-radius:18px;padding:12px 18px;margin-bottom:20px;font-size:13.5px;color:var(--mut)}
.kpp .k-inst b{color:var(--txt)}
.kpp .k-emptyc{text-align:center;padding:50px 20px;color:var(--mut)}
.kpp .k-emptyc img{width:130px;margin-bottom:10px}
.kpp .k-emptyc b{display:block;font-size:18px;color:var(--txt);margin-bottom:6px}

/* Page d'une classe : en-tête */
.kpp .k-back{display:inline-block;margin:28px 0 10px;font-size:14px;font-weight:700;color:var(--soft);background:none;border:none;padding:0}
.kpp .k-back:hover{color:var(--txt)}
.kpp .k-chead{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap}
.kpp .k-chead .t{display:flex;align-items:center;gap:14px;min-width:0}
.kpp .k-cbadge{flex:none;width:56px;height:56px;border-radius:18px;background:linear-gradient(135deg,var(--c2),var(--c));color:#fff;display:grid;place-items:center;font:700 16px 'JetBrains Mono',monospace;box-shadow:0 10px 20px -10px var(--c)}
.kpp .k-chead h1{font-size:clamp(32px,4.4vw,44px);line-height:1;overflow-wrap:anywhere}
.kpp .k-chead p{color:var(--soft);margin-top:4px}
.kpp .k-chead .k-acts{display:flex;gap:8px}
.kpp .k-more{position:relative}
.kpp .k-menu{display:none;position:absolute;right:0;top:calc(100% + 6px);background:#fff;border:1.5px solid var(--border);border-radius:14px;padding:6px;min-width:220px;box-shadow:0 18px 30px -18px rgba(0,0,0,.3);z-index:20}
.kpp .k-more.open .k-menu{display:block}
.kpp .k-menu button{display:block;width:100%;text-align:left;border:none;background:none;padding:9px 12px;border-radius:9px;font-weight:600;font-size:14px}
.kpp .k-menu button:hover{background:var(--light)}
.kpp .k-menu button:disabled{opacity:.5;cursor:default}
.kpp .cls-tabs{display:flex;gap:26px;border-bottom:1.5px solid var(--border);margin:26px 0;overflow-x:auto;scrollbar-width:none}
.kpp .cls-tab{border:none;background:none;padding:10px 0;font-weight:700;font-size:15.5px;color:var(--soft);border-bottom:2.5px solid transparent;margin-bottom:-1.5px;display:flex;gap:8px;align-items:center;white-space:nowrap}
.kpp .cls-tab:hover{color:var(--txt)}
.kpp .cls-tab[aria-selected="true"]{color:var(--txt);border-bottom-color:var(--accent)}
.kpp .cls-tab-n{font:700 11px 'JetBrains Mono',monospace;background:var(--light);color:var(--soft);border-radius:8px;padding:1px 7px}
.kpp .cls-tab-n.late{color:var(--red);background:#FDEBEC}

/* Suivi : chiffres clés */
.kpp .k-figs{display:grid;grid-template-columns:repeat(4,1fr);background:#fff;border:1.5px solid var(--border);border-radius:24px;overflow:hidden}
.kpp .k-fig{padding:18px 22px;border-right:1.5px solid var(--line)}
.kpp .k-fig:last-child{border-right:none}
.kpp .k-fig small{display:flex;align-items:center;gap:7px;font:700 11px 'JetBrains Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
.kpp .k-fig small::before{content:'';width:8px;height:8px;border-radius:50%;background:var(--c,var(--txt))}
.kpp .k-fig b{display:block;font:700 clamp(38px,4.4vw,52px)/1 'JetBrains Mono',monospace;letter-spacing:-.05em;margin-top:8px;color:var(--c,var(--txt))}
.kpp .k-fig b em{font-style:normal;font-size:16px;color:var(--soft);letter-spacing:0;margin-left:3px}
@media(max-width:760px){.kpp .k-figs{grid-template-columns:1fr 1fr}.kpp .k-fig:nth-child(2){border-right:none}.kpp .k-fig:nth-child(-n+2){border-bottom:1.5px solid var(--line)}}

/* En direct + historique */
.kpp .k-ticker{display:flex;align-items:center;gap:12px;margin-top:14px;background:#fff;border:1.5px solid var(--border);border-radius:16px;padding:11px 16px;font-size:14.5px;overflow:hidden}
.kpp .k-ticker .msg{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kpp .k-ticker .msg span{animation:kppFade .45s ease both}
.kpp .k-new{flex:none;border:1.5px solid var(--accent);background:#FFF3EE;color:var(--accent);border-radius:10px;padding:4px 10px;font-size:13px;font-weight:700}
.kpp .k-hist{display:none;margin-top:8px;background:#fff;border:1.5px solid var(--border);border-radius:16px;padding:4px 16px;max-height:360px;overflow-y:auto;overscroll-behavior:contain}
.kpp .k-hist.open{display:block;animation:kppFade .3s ease both}
.kpp .k-hist>div{display:flex;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:14.5px;line-height:1.4}
.kpp .k-hist>div:first-child{border-top:none}
.kpp .k-hist time{flex:none;font:700 12px 'JetBrains Mono',monospace;color:var(--soft);min-width:96px;padding-top:2px}
.kpp .k-hist span{min-width:0;overflow-wrap:anywhere}

.kpp .k-h2{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 12px;margin:34px 0 12px;scroll-margin-top:90px}
.kpp .k-detail{scroll-margin-top:84px}
.kpp .k-h2 h2{font-size:22px}
.kpp .k-h2 .sub{font-size:14px;color:var(--soft)}
.kpp .k-av{flex:none;width:34px;height:34px;border-radius:50%;background:var(--c,var(--light));display:grid;place-items:center;font:700 11.5px 'JetBrains Mono',monospace;color:#fff}
.kpp .k-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--red);flex:none}
.kpp .k-pbar{display:block;height:7px;border-radius:7px;background:var(--line);overflow:hidden}
.kpp .k-pbar i{display:block;height:100%;border-radius:7px;background:var(--accent)}

/* Ils ont besoin de vous */
.kpp .k-need{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.kpp .k-nd{background:linear-gradient(165deg,var(--t),#fff 60%);border:1.5px solid var(--b);border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:10px;transition:transform .2s,border-color .2s;min-width:0}
.kpp .k-nd:hover{transform:translateY(-3px);border-color:var(--k)}
.kpp .k-nd .top{display:flex;align-items:center;gap:10px;min-width:0}
.kpp .k-nd .top b{font-size:16.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kpp .k-nd .tag{margin-left:auto;flex:none;font:700 11px 'JetBrains Mono',monospace;color:var(--k);background:#fff;border-radius:8px;padding:2px 8px}
.kpp .k-nd p{font-size:14.5px;color:var(--mut);overflow-wrap:anywhere}
.kpp .k-nd .k-acts{display:flex;gap:8px;margin-top:auto;flex-wrap:wrap}
.kpp .k-ok{display:flex;align-items:center;gap:14px;background:#fff;border:1.5px solid var(--border);border-radius:22px;padding:16px 20px;color:var(--mut)}
.kpp .k-ok img{width:64px}
@media(max-width:900px){.kpp .k-need{grid-template-columns:1fr}}

/* Toute la classe : liste + fiche */
.kpp .k-md{display:grid;grid-template-columns:300px 1fr;gap:16px;align-items:start}
.kpp .k-md>*{min-width:0}
.kpp .k-side{overflow:hidden;position:sticky;top:84px}
.kpp .k-search{display:block;width:calc(100% - 24px);margin:12px 12px 8px;border:1.5px solid var(--border);border-radius:12px;padding:9px 12px;font:inherit;font-size:14px;background:var(--bg);outline:none}
.kpp .k-search:focus{border-color:var(--accent)}
.kpp .k-chips{padding:0 12px 10px}
.kpp .k-list{max-height:560px;overflow:auto;border-top:1px solid var(--line)}
.kpp .k-item{display:flex;align-items:center;gap:10px;width:100%;border:none;background:none;text-align:left;padding:9px 14px;border-left:3px solid transparent;font-size:14.5px}
.kpp .k-item:hover{background:#FFFAF7}
.kpp .k-item.on{background:#FFF3EE;border-left-color:var(--accent)}
.kpp .k-item .k-av{width:28px;height:28px;font-size:10px}
.kpp .k-item b{font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kpp .k-item .v{font:700 13px 'JetBrains Mono',monospace;color:var(--soft)}
.kpp .k-gone{border-top:1px solid var(--line);padding:10px 14px;font-size:13.5px}
.kpp .k-gone summary{cursor:pointer;font-weight:700;color:var(--soft)}
.kpp .k-gone div{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;color:var(--mut)}
.kpp .k-gone .k-link{font-size:13px}
.kpp .k-detail{padding:24px 26px;min-height:600px}
.kpp .k-who{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.kpp .k-who .k-av{width:54px;height:54px;font-size:16px}
.kpp .k-who>div{min-width:0}
.kpp .k-who h3{font-size:28px;line-height:1.05;overflow-wrap:anywhere}
.kpp .k-who p{color:var(--soft);font-size:14px;margin-top:4px}
.kpp .k-who p.warn{color:#B8282D;font-weight:600}
.kpp .k-who .k-acts{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.kpp .k-mini{display:grid;grid-template-columns:repeat(3,1fr);border:1.5px solid var(--line);border-radius:18px;margin:20px 0 6px}
.kpp .k-mini div{padding:14px 18px;border-right:1.5px solid var(--line);min-width:0}
.kpp .k-mini div:last-child{border-right:none}
.kpp .k-mini small{display:block;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
.kpp .k-mini b{font:700 34px/1.15 'JetBrains Mono',monospace;letter-spacing:-.04em;color:var(--c,var(--txt))}
.kpp .k-mini b em{font-style:normal;font-size:14px;color:var(--soft);margin-left:3px;letter-spacing:0}
.kpp .k-detail h4{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:17px;margin:24px 0 10px}
.kpp .k-detail h4 small{font:600 12.5px -apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;color:var(--soft);letter-spacing:0}
.kpp .k-seg{display:inline-flex;background:var(--light);border-radius:12px;padding:3px}
.kpp .k-seg button{border:none;background:none;border-radius:9px;padding:5px 12px;font-size:13px;font-weight:700;color:var(--mut)}
.kpp .k-seg button.on{background:#fff;color:var(--txt);box-shadow:0 2px 6px -3px rgba(0,0,0,.25)}
.kpp .k-evo{position:relative}
.kpp .k-evo svg{display:block;width:100%;height:auto;overflow:visible}
.kpp .k-tip{position:absolute;pointer-events:none;background:var(--txt);color:#fff;border-radius:10px;padding:6px 10px;font-size:12.5px;white-space:nowrap;transform:translate(-50%,-120%);opacity:0;transition:opacity .15s}
.kpp .k-tip b{font-family:'JetBrains Mono',monospace}
.kpp .k-evsum{display:flex;gap:18px;flex-wrap:wrap;font-size:13.5px;color:var(--mut);margin-top:6px}
.kpp .k-evsum b{color:var(--txt)}
.kpp .k-evsum .up{color:var(--green)}
.kpp .k-mods{display:grid;grid-template-columns:repeat(2,1fr);gap:9px 26px}
.kpp .k-mods div{display:grid;grid-template-columns:150px 1fr 40px;gap:10px;align-items:center;font-size:13.5px}
.kpp .k-mods div span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kpp .k-mods div span:last-child{font:700 12px 'JetBrains Mono',monospace;color:var(--soft);text-align:right}
.kpp .k-alist div{display:flex;gap:12px;padding:9px 0;border-top:1px solid var(--line);font-size:14.5px}
.kpp .k-alist div:first-child{border-top:none}
.kpp .k-alist time{flex:none;font:700 12px 'JetBrains Mono',monospace;color:var(--soft);min-width:110px;padding-top:2px}
.kpp .k-alist span{min-width:0;overflow-wrap:anywhere}
.kpp .k-essay{display:flex;align-items:center;gap:12px;width:100%;border:none;border-top:1px solid var(--line);background:none;text-align:left;padding:10px 0;font-size:14px}
.kpp .k-essay:first-child{border-top:none}
.kpp .k-essay small{display:block;color:var(--soft);font-size:12px}
.kpp .k-essay .ok{margin-left:auto;font:700 11px 'JetBrains Mono',monospace;color:var(--green);background:#E8F6EF;border-radius:8px;padding:2px 8px}
.kpp .k-rm{display:block;margin:26px 0 0 auto;background:none;border:none;color:var(--soft);font-size:12.5px;font-weight:600;text-decoration:underline}
.kpp .k-rm:hover{color:var(--red)}
.kpp .k-empty{text-align:center;padding:40px 10px;color:var(--mut)}
.kpp .k-empty img{width:120px;margin-bottom:8px}
.kpp .k-loading{padding:60px 10px;text-align:center;color:var(--soft);font-size:14px}
@media(max-width:860px){.kpp .k-md{grid-template-columns:1fr}.kpp .k-side{position:static}.kpp .k-mods{grid-template-columns:1fr}.kpp .k-list{max-height:280px}.kpp .k-detail{padding:20px 18px;min-height:0}}
@media(max-width:520px){.kpp .k-mini b{font-size:24px}.kpp .k-mini div{padding:12px}.kpp .k-mods div{grid-template-columns:120px 1fr 36px}.kpp .k-alist time{min-width:84px}}

/* Devoirs : mêmes informations que l'appli, habillées dans la nouvelle DA */
.kpp .k-asg{overflow:hidden}
.kpp .k-asgh{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 20px;border-bottom:1.5px solid var(--line)}
.kpp .k-asgh h3{font-size:18px}
.kpp .k-asgh h3 span{font:700 13px 'JetBrains Mono',monospace;color:var(--soft);margin-left:4px}
.kpp .asg-row{display:grid;grid-template-columns:48px minmax(0,1fr) 150px 190px auto;align-items:center;gap:14px;padding:15px 20px;border-bottom:1px solid var(--line);transition:background .15s}
.kpp .asg-row:last-child{border-bottom:none}
.kpp .asg-row:hover{background:#FFFCFA}
.kpp .k-asgic{width:48px;height:48px;border-radius:15px;display:grid;place-items:center;font-size:21px;background:var(--t)}
.kpp .asg-row .tt{font-weight:700;font-size:15px;overflow-wrap:anywhere}
.kpp .k-tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:5px}
.kpp .k-tag{font:600 11.5px 'JetBrains Mono',monospace;padding:3px 9px;border-radius:99px;background:var(--light);color:var(--mut);white-space:nowrap}
.kpp .k-tag.late{background:#FDEBEC;color:var(--red)}
.kpp .k-tag.done{background:#E8F6EF;color:var(--green)}
.kpp .asg-due{font-size:12.5px;font-weight:600;color:var(--mut)}
.kpp .asg-due.late{color:var(--red)}
.kpp .asg-prog div{font-size:13px;font-weight:700}
.kpp .asg-prog .k-pbar{margin-top:6px}
.kpp .k-asgb{display:flex;align-items:center;gap:2px}
.kpp .k-asgb .open{background:var(--light);border:1.5px solid var(--border);border-radius:11px;padding:7px 12px;font-size:12.5px;font-weight:700;white-space:nowrap;margin-right:4px;display:inline-flex;align-items:center;gap:6px}
.kpp .k-asgb .open:hover{border-color:var(--accent)}
.kpp .k-asgb .open svg{color:var(--accent)}
.kpp .k-asgb .ico{background:none;border:none;color:var(--soft);font-size:14px;padding:5px;border-radius:8px;display:inline-flex}
.kpp .k-asgb .ico:hover{color:var(--accent);background:var(--light)}
.kpp .k-asgb .ico.del:hover{color:var(--red)}
.kpp .k-asg0{padding:34px 20px;text-align:center;color:var(--mut);font-size:14px}
@media(max-width:760px){.kpp .asg-row{grid-template-columns:48px minmax(0,1fr) auto}.kpp .asg-row .asg-due,.kpp .asg-row .asg-prog{grid-column:2 / -1}.kpp .asg-row .k-asgb{grid-column:2 / -1;grid-row:auto}}

/* Réglages : ceux de l'appli (app._classSettingsPanel), même ordre, habillés dans la nouvelle DA */
.kpp .cset{background:#fff;border:1.5px solid var(--border);border-radius:22px;padding:0 26px;margin:0}
.kpp .cset-sec{grid-template-columns:minmax(0,250px) minmax(0,1fr);gap:12px 34px;padding:26px 0;border-top:1.5px solid var(--line)}
.kpp .cset-sec:first-child{border-top:0}
.kpp .cset-h::before{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:16px;background:var(--t);margin-bottom:4px}
.kpp .cset-sec:nth-child(1) .cset-h::before{content:'⌨️';--t:#FFF1EA}
.kpp .cset-sec:nth-child(2) .cset-h::before{content:'🎯';--t:#E5F5EE}
.kpp .cset-sec:nth-child(3) .cset-h::before{content:'✒️';--t:#F1ECFE}
.kpp .cset-sec:nth-child(4) .cset-h::before{content:'🔓';--t:#E8F1FF}
.kpp .cset-h h3{font-size:18px;font-weight:800}
.kpp .cset-h p{font-size:13px}
.kpp .cset-saved{display:none;font-size:12px;background:#E8F6EF;border-radius:8px;padding:2px 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',system-ui,sans-serif;letter-spacing:0}
.kpp .cset-saved.on{display:inline-block;opacity:1;animation:kppFade .25s ease both}
.kpp .cset-saved.err{background:#FDEBEC}
.kpp .cset-opts{gap:12px}
.kpp .cset-opt{background:#fff;border:2px solid var(--border);border-radius:20px;padding:15px 16px;gap:10px;box-shadow:0 3px 0 var(--line);transition:border-color .15s,background .15s,transform .15s,box-shadow .15s}
.kpp .cset-opt:hover{border-color:#FFB9A6;transform:translateY(-2px)}
.kpp .cset-opt[aria-checked="true"]{border-color:var(--accent);background:linear-gradient(165deg,#FFF1EA,#fff 75%);box-shadow:0 3px 0 #FFD2C4}
.kpp .cset-opt-t{font-size:14.5px;gap:10px}
.kpp .cset-opt-t::before{width:18px;height:18px;border:2px solid #CFC5B5;background:#fff;transition:border .15s}
.kpp .cset-opt[aria-checked="true"] .cset-opt-t::before{border:5.5px solid var(--accent)}
.kpp .cset-opt-d{font-size:13px}
.kpp .cset-kb>span:nth-child(2){padding-left:8px}
.kpp .cset-kb>span:nth-child(3){padding-left:19px}
.kpp .cset-kb i{width:21px;height:21px;border-radius:6px;background:#fff;box-shadow:0 2px 0 var(--border);line-height:19px}
.kpp .cset-kb i.on{background:var(--accent);border-color:var(--accent);color:#fff;box-shadow:0 2px 0 #C2341B}
.kpp .cset-sample{border-radius:10px;padding:8px 11px}
.kpp .cset-sample u{background:rgba(255,138,61,.35);border-radius:3px}
.kpp .cset-step label{font-size:12.5px}
.kpp .cset-stepper{gap:4px;border:2px solid var(--border);border-radius:16px;background:#fff;padding:4px;box-shadow:0 3px 0 var(--line);overflow:visible}
.kpp .cset-stepper button{width:38px;height:38px;border-radius:12px;background:var(--light);font-size:19px;transition:background .15s,color .15s}
.kpp .cset-stepper button:hover{background:#FFE6DC;color:var(--accent)}
.kpp .cset-stepper input{width:56px;font-size:20px;outline:none}
.kpp .cset-link,.kpp .cset-def{padding-bottom:13px;font-size:13px}
.kpp .cset-dist{height:46px;margin:6px 6px 0;background:linear-gradient(90deg,#FFF1EA,#E8F6EF);border-radius:14px}
.kpp .cset-dist .ax{left:10px;right:10px;top:24px;background:rgba(0,0,0,.08)}
.kpp .cset-dist .dt{top:18px;width:14px;height:14px;margin-left:-7px;border:2.5px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,.12)}
.kpp .cset-dist .th{top:6px;bottom:6px;width:3px;margin-left:-1.5px;border-radius:3px}
.kpp .cset-dist .th b{background:#fff;border-radius:6px;padding:1px 5px}
.kpp .cset-note{font-size:13px}
.kpp .cset-foot{display:flex;gap:10px;font-size:13px;color:var(--mut);line-height:1.55;padding:18px 0 22px;border-top:1.5px solid var(--line)}
.kpp .cset-foot::before{content:'💡'}
@media(max-width:760px){.kpp .cset{padding:0 16px}.kpp .cset-sec{grid-template-columns:minmax(0,1fr)}}

@media(prefers-reduced-motion:reduce){.kpp *,.kpp *::before,.kpp *::after{animation:none!important;transition:none!important}.kpp .k-in{opacity:1;transform:none}}
.kpp-pop{position:fixed;z-index:1200;background:#fff;border:1.5px solid #E7E1D5;border-radius:16px;padding:6px;min-width:240px;max-width:min(340px,calc(100vw - 24px));box-shadow:0 22px 40px -18px rgba(22,20,15,.35);font-size:14px;animation:kppFade .2s ease both}
.kpp-pop>small{display:block;padding:6px 10px 4px;font:700 11px 'JetBrains Mono',monospace;letter-spacing:.06em;text-transform:uppercase;color:#8A8275}
.kpp-pop button{display:block;width:100%;text-align:left;border:none;background:none;border-radius:10px;padding:9px 10px;font:inherit;font-weight:700;color:#16140F;cursor:pointer}
.kpp-pop button:hover,.kpp-pop button:focus-visible{background:#F4F1EA;outline:none}
.kpp-pop button span{display:block;font-weight:500;font-size:12.5px;color:#8A8275}
`;

/* ---------- Commun ---------- */
var PAL=[['#FF4D2E','#FF9A5C','#FFF1EA'],['#6D5DF5','#A99CFF','#F1EFFF'],['#2F7DF6','#6FB1FF','#EAF3FF'],['#1FA971','#5FD3A0','#E8F6EF'],['#E5722B','#F5A56B','#FEF0E3'],['#D946A8','#F08BD0','#FCEAF6'],['#0E9BC4','#5CC8E6','#E3F4FA']];
var AV=['#FF4D2E','#6D5DF5','#2F7DF6','#1FA971','#E5722B','#D946A8','#0E9BC4','#8B5CF6'];
var $=function(id){return document.getElementById(id);};
var E=function(s){return app._esc(String(s==null?'':s));};
var pl=function(n,one,many){return n>1?many:one;};
var still=function(){try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
function css(){if($('kpp-css'))return;var s=document.createElement('style');s.id='kpp-css';s.textContent=CSS;document.head.appendChild(s);}
function post(action,body){
  return fetch('/api/classes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({action:action,token:currentToken},body||{}))})
    .then(function(r){return r.json().catch(function(){return{};}).then(function(d){if(!r.ok)throw new Error(d.error||'Erreur réseau.');return d;});});
}
function palOf(id){var cl=(app.etab&&app.etab.classes)||[];var i=cl.findIndex(function(c){return c.id===id;});return PAL[Math.max(0,i)%PAL.length];}
function badge(name){var n=String(name||'?').replace(/\s+/g,'');return n.length<=4?n:String(name).trim().split(/\s+/).map(function(w){return/\d/.test(w)?w:w[0];}).join('').slice(0,4).toUpperCase();}
function ini(n){return String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(function(w){return w[0];}).join('').toUpperCase()||'?';}
function ago(d){return d==null?'jamais':d===0?"aujourd'hui":d===1?'hier':'il y a '+d+' j';}
function nameOf(st){return(st&&(st.fullName||st.username))||'?';}
// Compteurs et barres qui se remplissent à l'arrivée.
function animate(root){
  var nums=root.querySelectorAll('[data-to]'),bars=root.querySelectorAll('[data-w]');
  if(still()){nums.forEach(function(el){el.textContent=el.dataset.to;});bars.forEach(function(i){i.style.width=i.dataset.w+'%';});return;}
  nums.forEach(function(el){var to=+el.dataset.to,t0=performance.now();var f=function(t){var k=Math.min(1,(t-t0)/1100);el.textContent=Math.round(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f);};requestAnimationFrame(f);});
  setTimeout(function(){bars.forEach(function(i){i.style.width=i.dataset.w+'%';});},120);
}
// Phrase d'un événement du fil (api/_class-feed.js) : [texte, détail].
function evText(e){
  var who='<b>'+E(e.name)+'</b>',q=function(s){return'« '+E(s)+' »';},L=function(id){return app._feedLessonTitle(id);};
  var M={essay:'Rédaction',module:'Module',vocal:'Dictée',written:'Exercice',lesson:'Leçon',test:'Test de vitesse'};
  switch(e.type){
    case'lesson':return[who+' a validé la leçon '+q(L(e.lessonId)),e.wpm!=null?e.wpm+' mpm':''];
    case'record':return[who+' bat son record : '+e.wpm+' mpm','Test de vitesse'];
    case'assignment':return[who+' a rendu '+q(e.title),(M[e.mode]||'Devoir')+(e.words?' · '+e.words+' mots':'')];
    case'stuck_lesson':return[who+' bloque sur '+q(L(e.lessonId)),e.attempts+' essais · précision '+e.acc+' %'];
    case'stuck':return[who+" n'a encore validé aucune leçon",'après '+e.sessions+' séances'];
    case'inactive':return[who+" n'a plus travaillé depuis "+e.days+' jours',''];
    case'never':return[who+" n'a pas encore commencé",'dans la classe depuis '+e.days+' jours'];
    case'member_add':return[e.source==='restore'?who+' a été remis dans la classe':who+' a rejoint la classe',e.source==='join-code'?'avec le code de classe':''];
    case'member_remove':return[who+' a été retiré de la classe',e.by?'par '+E(e.by):''];
  }
  return null;
}
// Petit menu de choix (plusieurs copies, plusieurs classes…), ouvert sous le bouton.
var POP=null,POPF=[];
function popClose(){if(POP){POP.remove();POP=null;}}
function pop(anchor,title,items){
  popClose();POPF=items.map(function(it){return it.fn;});
  var m=document.createElement('div');m.className='kpp-pop';m.setAttribute('role','menu');
  m.innerHTML=(title?'<small>'+E(title)+'</small>':'')+items.map(function(it,i){return'<button type="button" role="menuitem" data-i="'+i+'">'+E(it.label)+(it.sub?'<span>'+E(it.sub)+'</span>':'')+'</button>';}).join('');
  document.body.appendChild(m);POP=m;
  var r=anchor.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight;
  var x=Math.max(12,Math.min(r.left,innerWidth-w-12)),y=r.bottom+6;if(y+h>innerHeight-12)y=Math.max(12,r.top-h-6);
  m.style.left=x+'px';m.style.top=y+'px';
  m.addEventListener('click',function(e){var b=e.target.closest('button[data-i]');if(!b)return;var f=POPF[+b.dataset.i];popClose();if(f)f();});
  var first=m.querySelector('button');if(first)first.focus();
}
document.addEventListener('click',function(e){
  if(POP&&!POP.contains(e.target)&&!e.target.closest('[data-pop]'))popClose();
  var mo=document.querySelector('.kpp .k-more.open');if(mo&&!mo.contains(e.target))mo.classList.remove('open');
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){popClose();var mo=document.querySelector('.kpp .k-more.open');if(mo)mo.classList.remove('open');}});
addEventListener('scroll',popClose,{passive:true});

/* ---------- Carte d'une classe (accueil et liste) ---------- */
function clCard(c,i,del){
  var p=palOf(c.id),ag=c.agg||{},tot=c.memberCount||0,act=ag.activeThisWeek||0;
  var al=((c.alerts&&c.alerts.inactive)||[]).length+((c.alerts&&c.alerts.stuck)||[]).length;
  return'<div class="k-cl k-in" role="link" tabindex="0" aria-label="Ouvrir la classe '+E(c.name)+'" onclick="app.viewClass(\''+c.id+'\')" onkeydown="if(event.key===\'Enter\')app.viewClass(\''+c.id+'\')" style="--c:'+p[0]+';--c2:'+p[1]+';--t:'+p[2]+';--d:'+(.05+i*.06).toFixed(2)+'s">'
    +'<div class="k-cltop"><span class="k-clb">'+E(badge(c.name))+'</span><div><b>'+E(c.name)+'</b><span>'+tot+' '+pl(tot,'élève','élèves')+'</span></div><span class="k-chip'+(al?'':' ok')+'">'+(al?al+' à aider':'Tout va bien')+'</span></div>'
    +'<div class="k-act"><div><span>Actifs cette semaine</span><b>'+act+' / '+tot+'</b></div><u><i data-w="'+(tot?Math.round(act/tot*100):0)+'"></i></u></div>'
    +'<div class="k-cls"><div><small>Vitesse</small><b>'+(ag.avgWpm!=null?ag.avgWpm:'-')+'</b></div><div><small>Précision</small><b>'+(ag.avgAcc!=null?ag.avgAcc+'%':'-')+'</b></div><div><small>Sessions</small><b>'+(ag.totalSessions||0)+'</b></div></div>'
    +'<div class="k-clf"><span class="open">Ouvrir la classe</span>'+(del?'<button type="button" class="k-arch" title="Archiver la classe" onclick="event.stopPropagation();app.deleteClass(\''+c.id+'\')">Archiver</button>':'')+'</div></div>';
}

/* ---------- Accueil prof ---------- */
var H={feed:[],key:'',filt:'all',timer:null,today:null,items:{}};
function firstName(){var f=(app.stats&&(app.stats.fullName||app.stats.full_name))||'';return f?String(f).trim().split(/\s+/)[0]:currentUser;}
function emptyHome(){
  return'<div class="kpp"><section class="k-hello k-in"><div><div class="k-eyebrow">Espace enseignant</div><h1>Bienvenue, '+E(firstName())+' !</h1>'
    +"<p>Votre établissement prépare vos classes. Dès qu'elles arrivent, vous suivez ici la progression de chaque élève.</p>"
    +'<div class="k-acts"><button type="button" class="k-btn k-acc" onclick="app._skipModulesHub=false;go(\'lessons\')">Tester comme un élève</button><a class="k-btn" href="/ecoles">Découvrir le programme</a></div></div>'
    +'<div class="k-kiko" aria-hidden="true"><div class="k-bubble">Vos classes arrivent bientôt ici !</div><img src="/images/keypace-mascot-idea.webp" alt=""></div></section>'
    +'<div class="k-sec"><h2>Comment ça se passe</h2></div><div class="k-steps">'
    +'<div class="k-st" style="--c:var(--accent);--t:#FFF1EA"><div class="art"><img src="/images/keypace-pose-2.webp" alt="" loading="lazy"></div><div class="bd"><b><i>1</i>Votre école crée vos classes</b><p>Classe par classe, avec le prof de chaque classe. Elles arrivent ici avec un code d\'invitation.</p></div></div>'
    +'<div class="k-st" style="--c:var(--violet);--t:#F0EEFF"><div class="art"><span class="k-code">KP-7Q2M</span></div><div class="bd"><b><i>2</i>Vos élèves rejoignent la classe</b><p>Avec leur adresse scolaire et le code de la classe.</p></div></div>'
    +'<div class="k-st" style="--c:var(--green);--t:#E8F6EF"><div class="art"><img src="/images/keypace-pose-6.webp" alt="" loading="lazy"></div><div class="bd"><b><i>3</i>Vous suivez et vous assignez</b><p>Vitesse, précision, devoirs et alertes, classe par classe.</p></div></div>'
    +'</div></div>';
}
function home(a){
  css();
  var el=$('page-home');if(!el)return;
  var etab=a.etab,classes=etab.classes||[],g=etab.global||{},series=(etab.series||[]).slice(-7);
  if(!classes.length){el.innerHTML=emptyHome();return;}
  var stuck=[],inactive=[];
  classes.forEach(function(c){((c.alerts&&c.alerts.stuck)||[]).forEach(function(x){stuck.push({cls:c,x:x});});((c.alerts&&c.alerts.inactive)||[]).forEach(function(x){inactive.push({cls:c,x:x});});});
  var help=stuck.length+inactive.length,tot=g.total||0,act=g.activeThisWeek||0;
  var day='';try{day=new Date().toLocaleDateString(kpLoc(),{weekday:'long',day:'numeric',month:'long'});day=day.charAt(0).toUpperCase()+day.slice(1)+' · ';}catch(e){}
  var sess=series.reduce(function(s,p){return s+(p.sessions||0);},0);
  var DN=['D','L','M','M','J','V','S'],now=new Date();
  var bars=series.map(function(p,i){var d=new Date(now);d.setDate(now.getDate()-(series.length-1-i));var last=i===series.length-1;
    return'<div class="k-bar'+(last?' today':'')+'" title="'+p.sessions+' '+pl(p.sessions,'session','sessions')+(p.avgWpm!=null?' · '+p.avgWpm+' mpm':'')+'"><u data-v="'+p.sessions+'" data-h="'+p.sessions+'"></u><span>'+DN[d.getDay()]+'</span></div>';}).join('');
  H.stuck=stuck;H.inactive=inactive;
  el.innerHTML='<div class="kpp">'
    +'<section class="k-hello k-in"><div><div class="k-eyebrow">Espace enseignant</div><h1>Bonjour '+E(firstName())+' 👋</h1>'
    +'<p>'+E(day)+classes.length+' '+pl(classes.length,'classe','classes')+' · <b>'+tot+' '+pl(tot,'élève','élèves')+'</b> · <b>'+act+' '+pl(act,'actif','actifs')+'</b> cette semaine.</p>'
    +'<div class="k-acts"><button type="button" class="k-btn k-acc" data-pop onclick="KPProf._assign(this)">+ Assigner un devoir</button><button type="button" class="k-btn" onclick="go(\'classes\')">Gestion de classes</button><button type="button" class="k-btn" onclick="app._skipModulesHub=false;go(\'lessons\')">Tester comme un élève</button></div></div>'
    +'<div class="k-kiko" aria-hidden="true"><div class="k-bubble">'+(help?help+' '+pl(help,"élève a besoin d'un coup de pouce aujourd'hui.","élèves ont besoin d'un coup de pouce aujourd'hui."):'Tout roule : aucun élève en difficulté cette semaine.')+'</div><img src="/images/keypace-mascot-cheer.webp" alt=""></div></section>'
    +'<div class="k-sec k-in" style="--d:.1s"><h2>À faire aujourd\'hui</h2><small>tout est cliquable</small></div>'
    +'<div class="k-todo k-in" style="--d:.15s" id="kpp-todo"></div>'
    +'<div class="k-sec k-in" style="--d:.3s"><h2>Cette semaine</h2><small>toutes classes confondues</small></div>'
    +'<div class="k-kpis k-in" style="--d:.35s">'
    +'<div class="k-kpi" style="--c:var(--accent)"><small>Élèves actifs</small><b><span data-to="'+act+'">0</span><em>/ '+tot+'</em></b><span>se sont entraînés cette semaine</span><u><i data-w="'+(tot?Math.round(act/tot*100):0)+'"></i></u></div>'
    +'<div class="k-kpi"><small>Sessions</small><b data-to="'+sess+'">0</b><span>sessions de frappe en 7 jours</span></div>'
    +'<div class="k-kpi" style="--c:var(--violet)"><small>Vitesse moyenne</small><b>'+(g.avgWpm!=null?'<span data-to="'+g.avgWpm+'">0</span><em>mpm</em>':'-')+'</b><span>'+(g.avgWpm!=null?'tous élèves confondus':'pas encore de données')+'</span></div>'
    +'<div class="k-kpi" style="--c:var(--green)"><small>Précision moyenne</small><b>'+(g.avgAcc!=null?'<span data-to="'+g.avgAcc+'">0</span><em>%</em>':'-')+'</b><span>'+(g.avgAcc!=null?'tous élèves confondus':'pas encore de données')+'</span></div></div>'
    +'<div class="k-grid2"><div class="k-card k-in" style="--d:.45s"><h3>Activité des 7 derniers jours <small>sessions par jour</small></h3><div class="k-chart" id="kpp-chart">'+bars+'</div>'
    +'<div class="k-legend"><span><i style="background:#FFD2C4"></i>Jours précédents</span><span><i style="background:var(--accent)"></i>Aujourd\'hui</span></div></div>'
    +'<div class="k-card k-in" style="--d:.5s"><h3>Historique des classes <span class="k-live">EN DIRECT</span></h3>'
    +'<div class="k-fchips" id="kpp-fchips">'+[{id:'all',name:'Toutes'}].concat(classes).map(function(c){return'<button type="button" data-c="'+c.id+'" class="'+(H.filt===c.id?'on':'')+'">'+E(c.id==='all'?c.name:badge(c.name))+'</button>';}).join('')+'</div>'
    +'<div class="k-feed" id="kpp-feed"><div class="k-none">Chargement…</div></div><button type="button" class="k-link k-all" onclick="go(\'classes\')">Tout l\'historique →</button></div></div>'
    +'<div class="k-sec k-in" style="--d:.55s"><h2>Mes classes</h2><button type="button" class="k-link" onclick="go(\'classes\')">Gestion de classes →</button></div>'
    +'<div class="k-classes">'+classes.map(function(c,i){return clCard(c,i,false);}).join('')+'</div></div>';
  if(!classes.some(function(c){return c.id===H.filt;}))H.filt='all';
  $('kpp-fchips').querySelectorAll('button').forEach(function(b){b.classList.toggle('on',b.dataset.c===H.filt);});
  $('kpp-fchips').onclick=function(e){var b=e.target.closest('button');if(!b)return;H.filt=b.dataset.c;this.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b);});drawFeed();};
  drawTodo();loadToday();
  if(H.key)drawFeed();loadFeed(true);
  clearInterval(H.timer);H.timer=setInterval(function(){if(!$('kpp-feed')||app.view!=='home'){clearInterval(H.timer);H.timer=null;return;}if(!document.hidden)loadFeed(false);},30000);
  var root=el.querySelector('.kpp');
  setTimeout(function(){animate(root);var max=Math.max(1,Math.max.apply(null,series.map(function(p){return p.sessions;})));
    root.querySelectorAll('.k-bar u').forEach(function(u,i){setTimeout(function(){u.style.height=Math.max(4,u.dataset.h/max*100)+'%';},still()?0:i*70);});var ch=$('kpp-chart');if(ch)ch.classList.add('run');},still()?0:400);
}
function drawTodo(){
  var box=$('kpp-todo');if(!box)return;
  var t=H.today,cid=function(n){var c=((app.etab&&app.etab.classes)||[]).find(function(x){return x.name===n;});return c&&c.id;};
  var sum=function(a,k){return a.reduce(function(s,x){return s+(x[k]||0);},0);};
  var ug=t?t.ungradedItems||[]:null,ns=t?t.notSubmitted||[]:null;
  var byClass=function(list,f){var m={};list.forEach(function(o){(m[o.cls.id]=m[o.cls.id]||{c:o.cls,n:0}).n++;});return Object.keys(m).map(function(k){var v=m[k];return{label:v.c.name,sub:v.n+' '+pl(v.n,'élève','élèves'),fn:function(){app._kppFilt={cid:v.c.id,f:f};app.viewClass(v.c.id);}};});};
  var openAsg=function(x){var id=cid(x.className);if(!id)return;app._classTabFor=id;app._classTab='devoirs';app.viewClass(id);};
  H.items={
    copies:(ug||[]).map(function(x){return{label:x.title,sub:x.className+' · '+x.count+' '+pl(x.count,'copie','copies'),fn:function(){app.viewEssays(x.assignmentId);}};}),
    rendus:(ns||[]).map(function(x){return{label:x.title,sub:x.className+' · '+x.missing+' '+pl(x.missing,'élève','élèves'),fn:function(){openAsg(x);}};}),
    bloques:byClass(H.stuck,'aide'),
    inactifs:byClass(H.inactive,'inactif')
  };
  var uniq=function(l){return l.map(function(o){return o.cls.name;}).filter(function(v,i,a){return a.indexOf(v)===i;}).join(', ');};
  var nCop=ug?sum(ug,'count'):null,nRen=ns?sum(ns,'missing'):null;
  var card=function(k,ic,c,tint,b,n,title,sub,go,dot){var z=n===0;
    return'<button type="button" class="k-td'+(z?' zero':'')+'" data-k="'+k+'" data-pop'+(z?' aria-disabled="true"':'')+' style="--c:'+c+';--t:'+tint+';--b:'+b+'"><span class="ic" aria-hidden="true">'+ic+'</span>'+(dot&&n?'<span class="dot" title="Urgent"></span>':'')+'<span class="n">'+(n==null?'…':n)+'</span><b>'+title+'</b><small>'+sub+'</small><span class="go">'+(z?'Rien à faire':go)+'</span></button>';};
  box.innerHTML=card('copies','✍️','var(--accent)','#FFEDE5','#FFDCCD',nCop,'Copies à corriger',ug==null?'Vérification…':ug.length?E(ug[0].title)+' · '+E(ug[0].className):'Aucune copie en attente','Corriger')
    +card('rendus','📮','var(--violet)','#EFEDFF','#E0DCFF',nRen,'Devoirs non rendus',ns==null?'Vérification…':ns.length?E(ns[0].title)+' · '+E(ns[0].className):'Tous les devoirs sont rendus','Voir qui')
    +card('bloques','🚧','var(--red)','#FDEBEC','#F9D5D7',H.stuck.length,'Élèves bloqués',H.stuck.length?'Plusieurs sessions, aucune leçon validée':'Personne ne bloque','Voir',true)
    +card('inactifs','💤','var(--blue)','#E8F1FF','#D4E4FD',H.inactive.length,'Inactifs depuis 7 jours',H.inactive.length?E(uniq(H.inactive)):'Tout le monde s\'entraîne','Voir');
  box.onclick=function(e){var b=e.target.closest('.k-td');if(!b||b.classList.contains('zero'))return;var it=H.items[b.dataset.k]||[];if(!it.length)return;
    if(it.length===1)it[0].fn();else pop(b,{copies:'Copies à corriger',rendus:'Devoirs non rendus',bloques:'Élèves bloqués',inactifs:'Élèves inactifs'}[b.dataset.k],it);};
}
function loadToday(){
  post('teacher-today').then(function(d){H.today=d;},function(){H.today=H.today||{ungradedItems:[],notSubmitted:[]};}).then(function(){if(app.view==='home')drawTodo();});
}
function loadFeed(first){
  var classes=(app.etab&&app.etab.classes)||[];
  Promise.all(classes.map(function(c){return post('class-feed',{classId:c.id}).then(function(r){return(r.feed||[]).map(function(e){return Object.assign({cid:c.id},e);});},function(){return[];});}))
    .then(function(lists){
      var all=[].concat.apply([],lists).sort(function(x,y){return y.t-x.t;}).slice(0,40);
      var key=all.map(function(e){return e.cid+e.id;}).join('|');
      if(key===H.key&&!first)return;
      var old=new Set(H.key.split('|'));H.key=key;H.feed=all;
      drawFeed(first?null:new Set(all.filter(function(e){return!old.has(e.cid+e.id);}).map(function(e){return e.cid+e.id;})));
    });
}
function drawFeed(fresh){
  var box=$('kpp-feed');if(!box)return;
  var cl=(app.etab&&app.etab.classes)||[],byId={};cl.forEach(function(c){byId[c.id]=c;});
  var rows=H.feed.filter(function(e){return H.filt==='all'||e.cid===H.filt;}).map(function(e){var t=evText(e);if(!t)return'';var c=byId[e.cid]||{},p=palOf(e.cid);
    return'<div class="k-ev'+(fresh&&fresh.has(e.cid+e.id)?' new':'')+'"><span class="cb" style="--c:'+p[0]+'" title="'+E(c.name)+'">'+E(badge(c.name))+'</span><span class="tx">'+t[0]+(t[1]?' <em>· '+t[1]+'</em>':'')+'</span><time datetime="'+new Date(e.t).toISOString()+'">'+E(app._feedTime(e.t))+'</time></div>';}).join('');
  box.innerHTML=rows||'<div class="k-none">Rien de neuf ces 14 derniers jours. Les leçons validées, les records et les devoirs rendus s\'afficheront ici.</div>';
}
// « + Assigner un devoir » : directement s'il n'y a qu'une classe, sinon choix de la classe.
// La fenêtre d'assignation lit la classe dans app._classDetail (nom, élèves, rangée de repos) : on la charge d'abord.
function openAsg(cid){
  if(app._classDetail&&app._classDetail.id===cid)return app.openAssignModal(cid);
  post('class-detail',{classId:cid}).then(function(d){if(d&&d.id===cid)app._classDetail=d;},function(){}).then(function(){app.openAssignModal(cid);});
}
function assign(btn){
  var cl=(app.etab&&app.etab.classes)||[];
  if(cl.length===1)return openAsg(cl[0].id);
  pop(btn,'Pour quelle classe ?',cl.map(function(c){return{label:c.name,sub:c.memberCount+' '+pl(c.memberCount,'élève','élèves'),fn:function(){openAsg(c.id);}};}));
}

/* ---------- Liste des classes ---------- */
function list(a){
  css();
  var el=$('page-classes');if(!el)return;
  var etab=a.etab,classes=etab.classes||[],inst='';
  if(!isAdmin()&&etab.institution){
    var i=etab.institution,left=i.seatCount!=null?i.seatCount-i.seatsUsed:null,soon=i.licenseExpiresAt&&(new Date(i.licenseExpiresAt)-Date.now())<30*864e5;
    inst='<div class="k-inst"><span>'+ICONS.school+' <b>'+E(i.name)+'</b></span>'
      +(i.seatCount!=null?'<span>'+i.seatsUsed+'/'+i.seatCount+' places utilisées'+(left!=null&&left<=3?' <b style="color:var(--warning)">('+left+' '+pl(left,'restante','restantes')+')</b>':'')+'</span>':'')
      +(i.licenseExpiresAt?'<span'+(soon?' style="color:var(--warning);font-weight:700"':'')+'>Licence jusqu\'au '+new Date(i.licenseExpiresAt).toLocaleDateString(kpLoc())+'</span>':'')+'</div>';
  }
  el.innerHTML='<div class="kpp"><div class="k-lh"><div class="k-eyebrow">Espace enseignant</div><h1>Gestion de classes</h1>'
    +'<p>Suivez les performances de vos élèves, classe par classe. <a href="#" onclick="event.preventDefault();app.viewArchivedClasses()">Classes archivées</a></p></div>'
    +inst+a._royaleHistoryPanelHTML()
    +(classes.length?'<div class="k-classes">'+classes.map(function(c,i){return clCard(c,i,true);}).join('')+'</div>'
      :'<div class="k-card k-emptyc"><img src="/images/keypace-mascot-idea.webp" alt=""><b>Aucune classe encore</b>Les classes sont créées par votre établissement. Dès qu\'une classe vous est attribuée, elle apparaît ici avec son code d\'invitation.</div>')
    +'</div>';
  animate(el.querySelector('.kpp'));
}

/* ---------- Page d'une classe ---------- */
var S={cid:null,sel:null,f:'tous',q:'',metric:'wpm',det:{},seq:0,feed:[],fkey:'',ti:0,timer:null,hist:false};
var NEED={stuck:['Bloqué','var(--red)','#FDEBEC','#F9D5D7'],never:['Pas commencé','var(--blue)','#E8F1FF','#D4E4FD'],inactive:['Inactif','var(--blue)','#E8F1FF','#D4E4FD'],lowacc:['Précision','var(--warning)','#FEF0E3','#FBDDC4']};
// Élèves à aider : signalés par la classe (bloqué, inactif, jamais commencé, précision sous 80 %), avec le détail du fil s'il existe.
function needOf(students,feed){
  var ev={};feed.forEach(function(e){if(!e.act||!/^(stuck_lesson|stuck|inactive|never)$/.test(e.type))return;var o=ev[e.studentId];if(!o||(o.type!=='stuck_lesson'&&e.type==='stuck_lesson'))ev[e.studentId]=e;});
  var out=[],rank={stuck:0,never:1,inactive:2,lowacc:3};
  students.forEach(function(st,i){
    var e=ev[st.studentId],k=null;
    if(st.alertStuck||(e&&/^stuck/.test(e.type)))k='stuck';
    else if(st.daysSinceActive==null||(e&&e.type==='never'))k='never';
    else if(st.alertInactive||(e&&e.type==='inactive'))k='inactive';
    else if(st.avgAcc!=null&&st.avgAcc<80)k='lowacc';
    if(!k)return;
    var L=function(id){return'« '+E(app._feedLessonTitle(id))+' »';},txt;
    if(k==='stuck')txt=e&&e.type==='stuck_lesson'?'Bloque sur '+L(e.lessonId)+' : '+e.attempts+' essais, précision '+e.acc+' %':'Aucune leçon validée'+(e&&e.sessions?' après '+e.sessions+' séances':' après plusieurs séances');
    else if(k==='never')txt="N'a pas encore commencé"+(e&&e.days?' (dans la classe depuis '+e.days+' jours)':'');
    else if(k==='inactive')txt="N'a plus travaillé depuis "+(e&&e.days?e.days:st.daysSinceActive)+' jours';
    else txt='Précision moyenne de '+st.avgAcc+' %, sous le seuil de 80 %';
    if(e&&e.assignmentId)txt+=' · devoir « '+E(e.assignmentTitle)+' » pas encore fait';
    out.push({st:st,i:i,k:k,txt:txt,asg:e&&e.assignmentId?e.assignmentId:null});
  });
  return out.sort(function(x,y){return rank[x.k]-rank[y.k];});
}
function cls(a,d,asg){
  css();
  var el=$('page-classes');if(!el)return;
  if(S.cid!==d.id){S.cid=d.id;S.sel=null;S.f='tous';S.q='';S.det={};S.hist=false;}
  if(a._kppPick){S.sel=a._kppPick;S.f='tous';S.q='';}
  if(a._kppFilt&&a._kppFilt.cid===d.id){S.f=a._kppFilt.f;S.q='';}
  a._kppFilt=null;
  var pick=a._kppPick;a._kppPick=null;
  var students=(d.students||[]).slice().sort(function(x,y){return nameOf(x).localeCompare(nameOf(y),'fr');});
  S.d=d;S.asg=asg;S.students=students;S.feed=d.feed||[];S.fkey=S.feed.map(function(e){return e.id;}).join('|');S.ti=0;
  S.color={};students.forEach(function(st,i){S.color[st.studentId]=AV[i%AV.length];});
  S.need=needOf(students,S.feed);
  S.needBy={};S.need.forEach(function(n){S.needBy[n.st.studentId]=n;});
  if(!S.sel||!students.some(function(s){return s.studentId===S.sel;})){var f0=students.find(function(st){return S.f==='tous'||flags(st)[S.f];})||students[0];S.sel=f0?f0.studentId:null;}
  var p=palOf(d.id),agg=d.agg||{},now=Date.now();
  var late=asg.filter(function(x){return x.dueDate&&x.total&&x.doneCount<x.total&&new Date(x.dueDate).getTime()+864e5<now;});
  var tab=['suivi','devoirs','reglages'].indexOf(a._classTab)>=0?a._classTab:'suivi';
  var tabB=function(k,label,extra){return'<button class="cls-tab" id="cls-tab-'+k+'" role="tab" data-ctab="'+k+'" aria-controls="cls-panel-'+k+'" aria-selected="'+(tab===k)+'" tabindex="'+(tab===k?0:-1)+'" onclick="app.setClassTab(\''+k+'\')">'+label+(extra||'')+'</button>';};
  var lessons=students.reduce(function(s,st){return s+(st.modulesProgress||[]).reduce(function(t,m){return t+((m&&m.c)||0);},0);},0);
  var tot=agg.total!=null?agg.total:students.length,act=agg.activeThisWeek||0,n=students.length,dis=n?'':' disabled';
  var gone=S.feed.filter(function(e){return e.type==='member_remove'&&e.restorable;});
  var suivi=!n?'<div class="k-card k-empty"><img src="/images/keypace-mascot-idea.webp" alt=""><p><b>Aucun élève encore.</b><br>Contactez votre établissement KeyPace pour ajouter vos élèves à cette classe.</p></div>'
    +(gone.length?'<div class="k-card" style="margin-top:14px">'+goneHtml(gone)+'</div>':'')
    :'<div class="k-figs k-fade">'
      +'<div class="k-fig" style="--c:var(--accent)"><small>Actifs cette semaine</small><b>'+act+'<em>/ '+tot+'</em></b></div>'
      +'<div class="k-fig" style="--c:var(--violet)"><small>Vitesse moyenne</small><b>'+(agg.avgWpm!=null?agg.avgWpm+'<em>mpm</em>':'-')+'</b></div>'
      +'<div class="k-fig" style="--c:var(--green)"><small>Précision moyenne</small><b>'+(agg.avgAcc!=null?agg.avgAcc+'<em>%</em>':'-')+'</b></div>'
      +'<div class="k-fig"><small>Leçons validées</small><b>'+lessons+'</b></div></div>'
    +'<div class="k-ticker"><span class="k-live">EN DIRECT</span><span class="msg" id="kpp-tick" aria-live="polite"></span><button type="button" class="k-new" id="kpp-new" hidden onclick="app.viewClass(\''+d.id+'\',{silent:true})">Nouveaux résultats · actualiser</button><button type="button" class="k-link" id="kpp-hb" aria-expanded="'+S.hist+'" aria-controls="kpp-hist" onclick="KPProf._hist()">'+(S.hist?'Masquer':'Historique')+'</button></div>'
    +'<div class="k-hist'+(S.hist?' open':'')+'" id="kpp-hist">'+histHtml()+'</div>'
    +'<div class="k-h2"><h2>Ils ont besoin de vous</h2><span class="sub">'+(S.need.length?S.need.length+' '+pl(S.need.length,'élève à aider','élèves à aider')+(S.need.length>3?' · <button type="button" class="k-link" onclick="KPProf._filter(\'aide\',true)">Voir les '+S.need.length+'</button>':''):'aucun cette semaine')+'</span></div>'
    +(S.need.length?'<div class="k-need">'+S.need.slice(0,3).map(needCard).join('')+'</div>':'<div class="k-ok"><img src="/images/keypace-mascot-cheer.webp" alt=""><span><b>Toute la classe avance.</b> Aucun élève bloqué, inactif ou sous 80 % de précision.</span></div>')
    +'<div class="k-h2" id="kpp-all"><h2>Toute la classe</h2><span class="sub">cliquez sur un élève pour ouvrir sa fiche</span></div>'
    +'<div class="k-md"><div class="k-card k-side"><input class="k-search" id="kpp-q" type="search" placeholder="Rechercher un élève" aria-label="Rechercher un élève" value="'+E(S.q)+'" oninput="KPProf._q(this.value)">'
    +'<div class="k-chips" id="kpp-chips">'+[['tous','Tous'],['aide','À aider'],['inactif','Inactifs']].map(function(c){return'<button type="button" data-f="'+c[0]+'" aria-pressed="'+(S.f===c[0])+'" class="'+(S.f===c[0]?'on':'')+'" onclick="KPProf._filter(\''+c[0]+'\')">'+c[1]+'</button>';}).join('')+'</div>'
    +'<div class="k-list" id="kpp-side"></div>'+goneHtml(gone)+'</div><div class="k-card k-detail" id="kpp-detail" aria-live="polite"></div></div>';
  var TY={module:['📘','#E3F4FA','Module'],essay:['✍️','#F1ECFE','Rédaction'],vocal:['🎧','#FEF0E3','Dictée']},TX=['⌨️','#E5F5EE','Exercice'];
  var devoirs='<div class="k-card k-asg"><div class="k-asgh"><h3>Devoirs'+(asg.length?'<span>· '+asg.length+'</span>':'')+'</h3><button type="button" class="k-btn k-acc k-sm" onclick="app.openAssignModal(\''+d.id+'\')">+ Assigner un devoir</button></div>'
    +(!asg.length?'<div class="k-asg0">Aucun devoir. Assignez un exercice à réaliser pour la classe.</div>':asg.map(function(x){
      var pct=x.total?Math.round(x.doneCount/x.total*100):0,lt=late.indexOf(x)>=0,ty=TY[x.mode]||TX,due=x.dueDate?new Date(x.dueDate).toLocaleDateString(kpLoc()):null;
      var bc=pct>=100?'var(--green)':lt?'var(--red)':'var(--warning)';
      return'<div class="asg-row"><div class="k-asgic" style="--t:'+ty[1]+'" aria-hidden="true">'+ty[0]+'</div>'
        +'<div style="min-width:0"><div class="tt">'+E(x.title)+'</div><div class="k-tags"><span class="k-tag">'+ty[2]+'</span>'+(x.studentId?'<span class="k-tag">'+kpT('asg.for_student',{name:E(x.studentName||'')})+'</span>':'')+(x.targetWpm?'<span class="k-tag">Objectif '+x.targetWpm+' mpm</span>':'')+(pct>=100?'<span class="k-tag done">Terminé ✓</span>':'')+(lt?'<span class="k-tag late">'+(x.total-x.doneCount)+' en retard</span>':'')+'</div></div>'
        +'<div class="asg-due'+(lt?' late':'')+'">'+(due?'Échéance '+due:'Sans échéance')+'</div>'
        +'<div class="asg-prog"><div style="color:'+(pct>=100?'var(--green)':'inherit')+'">'+x.doneCount+'/'+x.total+' '+pl(x.doneCount,'terminé','terminés')+'</div><span class="k-pbar"><i style="width:'+pct+'%;background:'+bc+'"></i></span></div>'
        +'<div class="k-asgb"><button type="button" class="open" onclick="app.'+(x.mode==='essay'?'viewEssays':'viewAssignmentDetail')+'(\''+x.id+'\')">'+ICONS.fileText+' '+(x.mode==='essay'?'Voir les copies':'Voir le détail')+'</button>'
        +'<button type="button" class="ico" title="Modifier" aria-label="Modifier le devoir" onclick="app.editAssignment(\''+x.id+'\',\''+d.id+'\')">'+ICONS.pencil+'</button>'
        +'<button type="button" class="ico del" title="Supprimer" aria-label="Supprimer le devoir" onclick="app.deleteAssignment(\''+x.id+'\',\''+d.id+'\')">✕</button></div></div>';}).join(''))+'</div>';
  el.innerHTML='<div class="kpp">'
    +'<button type="button" class="k-back" onclick="app.backFromClass()">'+(isAdmin()?'← Retour':'← Toutes les classes')+'</button>'
    +'<div class="k-chead"><div class="t"><span class="k-cbadge" aria-hidden="true" style="--c:'+p[0]+';--c2:'+p[1]+'">'+E(badge(d.name))+'</span><div><h1>'+E(d.name)+'</h1><p>'+n+' '+pl(n,'élève','élèves')+(d.inviteCode?' · code de classe <b style="font-family:\'JetBrains Mono\',monospace;color:var(--txt)">'+E(d.inviteCode)+'</b>':'')+'</p></div></div>'
    +'<div class="k-acts"><button type="button" class="k-btn k-acc" onclick="app.openAssignModal(\''+d.id+'\')">+ Assigner un devoir</button>'
    +'<div class="k-more" id="kpp-more"><button type="button" class="k-btn" aria-label="Plus d\'actions" aria-haspopup="true" onclick="event.stopPropagation();this.parentNode.classList.toggle(\'open\')">⋯</button><div class="k-menu" role="menu">'
    +'<button type="button" role="menuitem" onclick="KPProf._rename()">✎ Renommer la classe</button>'
    +'<button type="button" role="menuitem"'+dis+' onclick="app.exportClassCSV()">Exporter en CSV (Excel)</button>'
    +'<button type="button" role="menuitem"'+dis+' onclick="app.exportClassPDF()">Exporter en PDF</button>'
    +'<button type="button" role="menuitem" onclick="app.viewClass(\''+d.id+'\',{silent:true})">↻ Actualiser</button></div></div></div></div>'
    +'<div class="cls-tabs" id="cls-tabs" role="tablist" aria-label="'+E(d.name)+'" onkeydown="app._classTabKey(event)">'
    +tabB('suivi',kpT('cls.tab_follow'))+tabB('devoirs',kpT('cls.tab_asg'),late.length?'<span class="cls-tab-n late">'+kpT('cls.tab_late',{n:late.length})+'</span>':asg.length?'<span class="cls-tab-n">'+asg.length+'</span>':'')+tabB('reglages',kpT('cls.tab_settings'))+'</div>'
    +'<div class="cls-panel" id="cls-panel-suivi" role="tabpanel" aria-labelledby="cls-tab-suivi"'+(tab==='suivi'?'':' hidden')+'>'+suivi+'</div>'
    +'<div class="cls-panel" id="cls-panel-devoirs" role="tabpanel" aria-labelledby="cls-tab-devoirs"'+(tab==='devoirs'?'':' hidden')+'>'+devoirs+'</div>'
    +'<div class="cls-panel" id="cls-panel-reglages" role="tabpanel" aria-labelledby="cls-tab-reglages"'+(tab==='reglages'?'':' hidden')+'>'+a._classSettingsPanel()+'</div></div>';
  if(n){drawSide();drawDetail();tick();}
  clearInterval(S.timer);S.timer=setInterval(function(){if(!$('kpp-tick')){clearInterval(S.timer);S.timer=null;return;}if(!document.hidden)tick();},4000);
  if(pick){setTimeout(function(){var t=$('kpp-all');if(t)t.scrollIntoView({behavior:still()?'auto':'smooth',block:'start'});},60);}
}
function goneHtml(gone){
  if(!gone.length)return'';
  return'<details class="k-gone"><summary>'+pl(gone.length,'Élève retiré','Élèves retirés')+' ('+gone.length+')</summary>'+gone.map(function(e){return'<div><span>'+E(e.name)+'</span><button type="button" class="k-link" onclick="app._restoreStudent(\''+S.cid+'\',\''+E(e.studentId)+'\',this)">Remettre dans la classe</button></div>';}).join('')+'</details>';
}
function needCard(nd){
  var st=nd.st,K=NEED[nd.k],sid=st.studentId,cid=S.cid;
  var main=nd.asg?'<button type="button" class="k-btn k-acc k-sm" onclick="app._feedRemind(this,\''+E(nd.asg)+'\',\''+sid+'\')">Relancer</button>'
    :nd.k==='stuck'?'<button type="button" class="k-btn k-acc k-sm" onclick="app.openAssignModal(\''+cid+'\',{studentId:\''+sid+'\'})">'+kpT('asg.remediation_btn')+'</button>'
    :'<button type="button" class="k-btn k-acc k-sm" onclick="app.openAssignModal(\''+cid+'\',{studentId:\''+sid+'\'})">Assigner un devoir</button>';
  return'<div class="k-nd" style="--k:'+K[1]+';--t:'+K[2]+';--b:'+K[3]+'"><div class="top"><span class="k-av" style="--c:'+S.color[sid]+'">'+E(ini(nameOf(st)))+'</span><b>'+E(nameOf(st))+'</b><span class="tag">'+K[0]+'</span></div><p>'+nd.txt+'</p>'
    +'<div class="k-acts">'+main+'<button type="button" class="k-btn k-sm" onclick="KPProf.pick(app,\''+sid+'\',true)">Voir la fiche</button></div></div>';
}
function histHtml(){
  var rows=S.feed.map(function(e){var t=evText(e);return t?'<div><time datetime="'+new Date(e.t).toISOString()+'">'+E(app._feedTime(e.t))+'</time><span>'+t[0]+(t[1]?' <em>· '+t[1]+'</em>':'')+'</span></div>':'';}).join('');
  return rows||'<div><span style="color:var(--soft)">Rien de neuf ces 14 derniers jours. Les leçons validées, les records et les devoirs rendus s\'afficheront ici.</span></div>';
}
function tick(){
  var box=$('kpp-tick');if(!box)return;
  var f=S.feed.filter(function(e){return evText(e);});
  if(!f.length){box.innerHTML='<span><em>Rien de neuf ces 14 derniers jours.</em></span>';return;}
  var e=f[S.ti++%f.length],t=evText(e);
  box.innerHTML='<span>'+E(app._feedTime(e.t))+' · '+t[0]+(t[1]?' <em>· '+t[1]+'</em>':'')+'</span>';
}
// Appelé par le sondage de l'historique (index.html, _startFeedPoll) : seuls le bandeau et l'historique changent.
function feed(a,cid,f){
  if(S.cid!==cid)return;
  var key=f.map(function(e){return e.id;}).join('|');if(key===S.fkey)return;
  S.fkey=key;S.feed=f;S.ti=0;
  var h=$('kpp-hist');if(h)h.innerHTML=histHtml();
  tick();var nb=$('kpp-new');if(nb)nb.hidden=false;
}
function flags(st){var n=S.needBy[st.studentId];return{aide:!!n,inactif:!!n&&(n.k==='inactive'||n.k==='never')};}
function drawSide(){
  var box=$('kpp-side');if(!box)return;
  // Sans accents ni majuscules : « elise » trouve « Élise ».
  var fold=function(t){return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();};
  var q=fold(S.q.trim());
  var rows=S.students.filter(function(st){var f=flags(st);return(!q||fold(nameOf(st)+' '+(st.username||'')).indexOf(q)>=0)&&(S.f==='tous'||f[S.f]);}).map(function(st){
    var nd=S.needBy[st.studentId];
    return'<button type="button" class="k-item'+(S.sel===st.studentId?' on':'')+'" data-s="'+st.studentId+'" aria-current="'+(S.sel===st.studentId)+'"><span class="k-av" style="--c:'+S.color[st.studentId]+'">'+E(ini(nameOf(st)))+'</span><b>'+E(nameOf(st))+'</b>'+(nd?'<span class="k-dot" title="'+NEED[nd.k][0]+'"></span>':'')+'<span class="v" title="Vitesse moyenne">'+(st.avgWpm!=null?st.avgWpm:'-')+'</span></button>';}).join('');
  box.innerHTML=rows||'<p style="padding:16px;color:var(--soft);font-size:14px">Aucun élève.</p>';
  box.onclick=function(e){var b=e.target.closest('.k-item');if(!b)return;pickSid(b.dataset.s,false);};
}
function pickSid(sid,scroll){
  S.sel=sid;drawSide();drawDetail();
  // Sur téléphone, la fiche est sous la liste : on va directement à la fiche (et encore une fois quand elle est chargée).
  var narrow=innerWidth<=860;S.goTo=(scroll||narrow)?(narrow?'kpp-detail':'kpp-all'):null;goTo();
  var dt=S.det[sid];if(dt&&!dt.error)S.goTo=null;
}
function goTo(){var t=S.goTo&&$(S.goTo);if(t)t.scrollIntoView({behavior:still()?'auto':'smooth',block:'start'});}
function load(sid){
  var seq=++S.seq,cid=S.cid;
  post('student-detail',{classId:cid,studentId:sid}).then(function(r){return r;},function(e){return{error:e.message||'Erreur réseau.'};}).then(function(r){
    if(S.cid!==cid)return;S.det[sid]=r;
    if(seq!==S.seq||S.sel!==sid)return;
    if($('kpp-detail')){drawDetail();goTo();}
    S.goTo=null;
  });
}
function drawDetail(){
  var box=$('kpp-detail');if(!box)return;
  var st=S.students.find(function(s){return s.studentId===S.sel;});
  if(!st){box.innerHTML='<div class="k-empty">Choisissez un élève dans la liste.</div>';return;}
  var sid=st.studentId,nd=S.needBy[sid],det=S.det[sid],cid=S.cid;
  if(!det||det.error)load(sid);
  if(det&&!det.error)app._sd=Object.assign({classId:cid,studentId:sid},det);
  var acts='<button type="button" class="k-btn k-acc k-sm" onclick="app.openAssignModal(\''+cid+'\',{studentId:\''+sid+'\'})">'+(nd&&nd.k==='stuck'?kpT('asg.remediation_btn'):'Assigner un devoir')+'</button>'
    +(nd&&nd.asg?'<button type="button" class="k-btn k-sm" onclick="app._feedRemind(this,\''+E(nd.asg)+'\',\''+sid+'\')">Relancer</button>':'');
  var sub=st.fullName&&st.username?E(st.username)+' · ':'';
  var head='<div class="k-who"><span class="k-av" style="--c:'+S.color[sid]+'">'+E(ini(nameOf(st)))+'</span><div><h3>'+E(nameOf(st))+'</h3><p class="'+(nd?'warn':'')+'">'+(nd?nd.txt:sub+'Dernière activité : '+ago(st.daysSinceActive))+'</p></div><div class="k-acts">'+acts+'</div></div>';
  var rm='<button type="button" class="k-rm" onclick="app.removeStudentFromClass(\''+cid+'\',\''+sid+'\')">Retirer cet élève de la classe</button>';
  if(!det){box.innerHTML='<div class="k-fade">'+head+'<div class="k-loading">Chargement de la fiche…</div></div>';return;}
  if(det.error){box.innerHTML='<div class="k-fade">'+head+'<div class="k-loading">'+E(det.error)+'<br><button type="button" class="k-link" onclick="KPProf._retry()">Réessayer</button></div></div>';return;}
  var hist=(det.history||[]).filter(function(t){return t&&typeof t.wpm==='number'&&typeof t.acc==='number'&&t.t;});
  if(!hist.length&&st.daysSinceActive==null){box.innerHTML='<div class="k-fade">'+head+'<div class="k-empty"><img src="/images/keypace-mascot-idea.webp" alt=""><p><b>Pas encore de session.</b><br>Son compte est prêt : un devoir ou un rappel suffit souvent pour démarrer.</p></div>'+rm+'</div>';return;}
  var s=det.summary||{},mods=S.d.modules||[],mp=st.modulesProgress||[];
  var totL=mp.reduce(function(t,m){return t+((m&&m.t)||0);},0),wpm=s.avgWpm!=null?s.avgWpm:st.avgWpm,acc=s.avgAcc!=null?s.avgAcc:st.avgAcc;
  var recent=hist.slice(-6).reverse().map(function(t){var les=t.mode==='lesson';
    return'<div><time>'+E(app._feedTime(t.t))+'</time><span>'+(les?'Leçon « '+E(app._feedLessonTitle(t.lessonId))+' »':'Test de vitesse')+' · '+t.wpm+' mpm, '+t.acc+' %</span></div>';}).join('');
  var essays=(det.essays||[]).map(function(e){return'<button type="button" class="k-essay" onclick="app.viewEssays(\''+E(e.assignmentId)+'\')"><span>'+E(e.title)+'<small>'+e.words+' mots · '+new Date(e.updatedAt).toLocaleDateString(kpLoc())+'</small></span>'+(e.graded?'<span class="ok">✓ noté</span>':'')+'</button>';}).join('');
  box.innerHTML='<div class="k-fade">'+head
    +'<div class="k-mini"><div style="--c:var(--violet)"><small>Vitesse</small><b>'+(wpm!=null?wpm+'<em>mpm</em>':'-')+'</b></div><div style="--c:var(--green)"><small>Précision</small><b>'+(acc!=null?acc+'<em>%</em>':'-')+'</b></div><div><small>Leçons validées</small><b>'+(s.clearedLessons||0)+(totL?'<em>/ '+totL+'</em>':'')+'</b></div></div>'
    +'<h4>Évolution <span class="k-seg" id="kpp-seg" role="group" aria-label="Courbe affichée"><button type="button" data-m="wpm" aria-pressed="'+(S.metric==='wpm')+'" class="'+(S.metric==='wpm'?'on':'')+'">Vitesse</button><button type="button" data-m="acc" aria-pressed="'+(S.metric==='acc')+'" class="'+(S.metric==='acc'?'on':'')+'">Précision</button></span></h4>'
    +'<div class="k-evo" id="kpp-evo">'+chart(hist)+'</div>'
    +(mods.length?'<h4>Progression par module</h4><div class="k-mods">'+mods.map(function(m,k){var x=mp[k]||{},pc=x.t?Math.round((x.c||0)/x.t*100):0,nm=String(m.name||'').replace(/^\d+\.\s*/,'');
      return'<div title="'+E(nm)+' : '+(x.c||0)+'/'+(x.t||0)+' leçons"><span>'+(k+1)+'. '+E(nm)+'</span><span class="k-pbar"><i style="width:'+pc+'%;background:'+(pc>=100?'var(--green)':'linear-gradient(90deg,var(--accent2),var(--accent))')+'"></i></span><span>'+pc+'%</span></div>';}).join('')+'</div>':'')
    +(recent?'<h4>Dernières activités</h4><div class="k-alist">'+recent+'</div>':'')
    +'<h4>Touches à travailler <small>taux de fautes par touche</small></h4>'+app._keyHeatmap(det.keyStats)
    +(essays?'<h4>Rédactions rendues</h4><div>'+essays+'</div>':'')
    +rm+'</div>';
  $('kpp-seg').onclick=function(e){var b=e.target.closest('button');if(!b)return;S.metric=b.dataset.m;this.querySelectorAll('button').forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});$('kpp-evo').innerHTML=chart(hist);bindTip();};
  bindTip();
}
// Courbe des dernières sessions (cours et tests) : vitesse avec l'objectif de la classe, ou précision avec le seuil d'alerte (80 %).
function chart(hist){
  var m=S.metric,pts0=hist.slice(-12);
  if(pts0.length<2)return'<p style="color:var(--soft);font-size:14px;padding:18px 0">Pas encore assez de sessions pour tracer une courbe.</p>';
  var d=pts0.map(function(t){return m==='wpm'?t.wpm:t.acc;}),W=600,H=200,P={l:34,r:14,t:22,b:26};
  var goal=m==='wpm'?((S.d.goals&&S.d.goals.minWpm)||20):80,unit=m==='wpm'?' mpm':' %';
  var lo=m==='wpm'?0:Math.max(0,Math.min.apply(null,[goal-10].concat(d))-2),hi=m==='wpm'?Math.max.apply(null,[goal+10].concat(d))+4:100;
  var x=function(i){return P.l+i*(W-P.l-P.r)/(d.length-1);},y=function(v){return P.t+(1-(v-lo)/(hi-lo))*(H-P.t-P.b);};
  var col=m==='wpm'?'#6D5DF5':'#1FA971',pts=d.map(function(v,i){return[x(i),y(v)];});
  var line=pts.map(function(p,i){return(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
  var area=line+' L'+x(d.length-1)+' '+(H-P.b)+' L'+x(0)+' '+(H-P.b)+' Z';
  var ticks=[lo,(lo+hi)/2,hi].map(function(v){return Math.round(v);});
  var days=pts0.map(function(t){return new Date(t.t).toLocaleDateString(kpLoc(),{day:'numeric',month:'short'});});
  var lab=pts0.map(function(t){return t.mode==='lesson'?'Leçon':'Test';});
  var gid='kppg'+m,len=2000,anim=!still();
  return'<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Évolution '+(m==='wpm'?'de la vitesse':'de la précision')+' sur les '+d.length+' dernières sessions">'
    +'<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".28"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'
    +ticks.map(function(v){return'<line x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+y(v)+'" y2="'+y(v)+'" stroke="#F1ECE4"/><text x="'+(P.l-8)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="11" font-family="JetBrains Mono,monospace" fill="#8A8275">'+v+'</text>';}).join('')
    +'<line x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+y(goal)+'" y2="'+y(goal)+'" stroke="#FF4D2E" stroke-dasharray="5 5" stroke-width="1.5"/>'
    +'<path d="'+area+'" fill="url(#'+gid+')"/>'
    +'<path d="'+line+'" fill="none" stroke="'+col+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'+(anim?' stroke-dasharray="'+len+'" stroke-dashoffset="'+len+'"><animate attributeName="stroke-dashoffset" from="'+len+'" to="0" dur="1s" fill="freeze"/></path>':'/>')
    +pts.map(function(p,i){return'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(i===pts.length-1?6:4)+'" fill="#fff" stroke="'+col+'" stroke-width="2.5"/><circle class="hit" cx="'+p[0]+'" cy="'+p[1]+'" r="14" fill="transparent" data-tip="'+E(days[i]+' · '+lab[i])+' · <b>'+d[i]+unit+'</b>"/>';}).join('')
    +'<text x="'+(W-P.r)+'" y="'+(y(goal)-6)+'" text-anchor="end" font-size="11" font-weight="700" font-family="JetBrains Mono,monospace" fill="#FF4D2E" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">'+(m==='wpm'?'objectif de la classe · '+goal+' mpm':"seuil d'alerte · "+goal+' %')+'</text>'
    +[0,Math.floor((d.length-1)/2),d.length-1].map(function(i){return'<text x="'+x(i)+'" y="'+(H-6)+'" text-anchor="'+(i===0?'start':i===d.length-1?'end':'middle')+'" font-size="11" font-family="JetBrains Mono,monospace" fill="#8A8275">'+days[i]+'</text>';}).join('')
    +'</svg><div class="k-tip" id="kpp-tip"></div>'
    +'<div class="k-evsum"><span>'+d.length+' dernières sessions</span><span>Départ <b>'+d[0]+unit+'</b></span><span>Dernière <b>'+d[d.length-1]+unit+'</b></span><span class="'+(d[d.length-1]>=d[0]?'up':'')+'"><b style="color:inherit">'+(d[d.length-1]>=d[0]?'+':'')+(d[d.length-1]-d[0])+unit+'</b></span></div>';
}
function bindTip(){
  var box=$('kpp-evo'),tip=$('kpp-tip');if(!box||!tip)return;
  box.querySelectorAll('.hit').forEach(function(c){
    c.onmouseenter=function(){var r=c.getBoundingClientRect(),b=box.getBoundingClientRect();tip.innerHTML=c.dataset.tip;tip.style.left=(r.left+r.width/2-b.left)+'px';tip.style.top=(r.top+r.height/2-b.top)+'px';tip.style.opacity=1;};
    c.onmouseleave=function(){tip.style.opacity=0;};
  });
}


/* ---------- Langues (fr, en, nl) ----------
   Les textes de cette page sont écrits en français. En anglais et en néerlandais, chaque texte affiché (et chaque
   title, aria-label, placeholder) est remplacé par sa traduction juste après le dessin, par un observateur.
   Un mot seul n'est traduit que s'il forme à lui seul tout le texte ; les noms de classes et d'élèves ne bougent pas.
   {n} et {m} = un nombre. Ce qui n'est pas dans la liste reste en français. Source : scripts/_tr-prof.json. */
var TRL=[["Erreur réseau.","Network error.","Netwerkfout."],["jamais","never","nooit"],["aujourd'hui","today","vandaag"],["hier","yesterday","gisteren"],["il y a {n} j","{n} d ago","{n} d geleden"],["Rédaction","Writing","Schrijfopdracht"],["Module","Module","Module"],["Dictée","Dictation","Dictee"],["Exercice","Exercise","Oefening"],["Leçon","Lesson","Les"],["Test de vitesse","Speed test","Snelheidstest"],["a validé la leçon","completed the lesson","heeft de les afgerond"],["bat son record :","broke their record:","verbrak zijn/haar record:"],["a rendu","handed in","heeft ingediend:"],["Devoir","Assignment","Opdracht"],["bloque sur","is stuck on","zit vast bij"],["{n} essais · précision {m} %","{n} attempts · accuracy {m} %","{n} pogingen · nauwkeurigheid {m} %"],["essais · précision","attempts · accuracy","pogingen · nauwkeurigheid"],["essais, précision","attempts, accuracy","pogingen, nauwkeurigheid"],["n'a encore validé aucune leçon","hasn't completed any lesson yet","heeft nog geen enkele les afgerond"],["après {n} séances","after {n} sessions","na {n} sessies"],["après plusieurs séances","after several sessions","na meerdere sessies"],["après","after","na"],["séances","sessions","sessies"],["n'a plus travaillé depuis {n} jours","hasn't practised for {n} days","heeft al {n} dagen niet geoefend"],["n'a plus travaillé depuis","hasn't practised for","heeft niet meer geoefend sinds"],["n'a pas encore commencé","hasn't started yet","is nog niet begonnen"],["dans la classe depuis {n} jours","in the class for {n} days","al {n} dagen in de klas"],["dans la classe depuis","in the class for","al in de klas sinds"],["a été remis dans la classe","was put back in the class","is terug in de klas geplaatst"],["a rejoint la classe","joined the class","is bij de klas gekomen"],["avec le code de classe","with the class code","met de klascode"],["a été retiré de la classe","was removed from the class","is uit de klas verwijderd"],["^par {name}","by {name}","door {name}"],["Ouvrir la classe","Open the class","Klas openen"],["{n} élèves","{n} students","{n} leerlingen"],["{n} élève","{n} student","{n} leerling"],["élèves","students","leerlingen"],["élève","student","leerling"],["{n} à aider","{n} to help","{n} te helpen"],["à aider","to help","te helpen"],["Tout va bien","All good","Alles goed"],["Actifs cette semaine","Active this week","Actief deze week"],["Vitesse","Speed","Snelheid"],["Précision","Accuracy","Nauwkeurigheid"],["Sessions","Sessions","Sessies"],["Archiver la classe","Archive the class","Klas archiveren"],["Archiver","Archive","Archiveren"],["Espace enseignant","Teacher area","Leerkrachtenruimte"],["Bienvenue,","Welcome,","Welkom,"],["Votre établissement prépare vos classes. Dès qu'elles arrivent, vous suivez ici la progression de chaque élève.","Your school is preparing your classes. As soon as they arrive, you follow each student's progress here.","Je school bereidt je klassen voor. Zodra ze er zijn, volg je hier de voortgang van elke leerling."],["Tester comme un élève","Try it as a student","Uitproberen als leerling"],["Découvrir le programme","Discover the programme","Het programma ontdekken"],["Vos classes arrivent bientôt ici !","Your classes will arrive here soon!","Je klassen komen hier binnenkort aan!"],["Comment ça se passe","How it works","Hoe het werkt"],["Votre école crée vos classes","Your school creates your classes","Je school maakt je klassen aan"],["Classe par classe, avec le prof de chaque classe. Elles arrivent ici avec un code d'invitation.","Class by class, with each class's teacher. They arrive here with an invitation code.","Klas per klas, met de leerkracht van elke klas. Ze komen hier aan met een uitnodigingscode."],["Vos élèves rejoignent la classe","Your students join the class","Je leerlingen sluiten aan bij de klas"],["Avec leur adresse scolaire et le code de la classe.","With their school email address and the class code.","Met hun schoolmailadres en de klascode."],["Vous suivez et vous assignez","You follow up and assign","Je volgt op en geeft opdrachten"],["Vitesse, précision, devoirs et alertes, classe par classe.","Speed, accuracy, assignments and alerts, class by class.","Snelheid, nauwkeurigheid, opdrachten en meldingen, klas per klas."],["Bonjour","Hello","Hallo"],["cette semaine.","this week.","deze week."],["+ Assigner un devoir","+ Set an assignment","+ Een opdracht geven"],["Assigner un devoir","Set an assignment","Een opdracht geven"],["Gestion de classes →","Manage classes →","Klassen beheren →"],["Gestion de classes","Manage classes","Klassen beheren"],["{n} élève a besoin d'un coup de pouce aujourd'hui.","{n} student needs a hand today.","{n} leerling heeft vandaag een duwtje nodig."],["{n} élèves ont besoin d'un coup de pouce aujourd'hui.","{n} students need a hand today.","{n} leerlingen hebben vandaag een duwtje nodig."],["élève a besoin d'un coup de pouce aujourd'hui.","student needs a hand today.","leerling heeft vandaag een duwtje nodig."],["élèves ont besoin d'un coup de pouce aujourd'hui.","students need a hand today.","leerlingen hebben vandaag een duwtje nodig."],["Tout roule : aucun élève en difficulté cette semaine.","All good: no student struggling this week.","Alles loopt goed: geen enkele leerling in moeilijkheden deze week."],["À faire aujourd'hui","To do today","Te doen vandaag"],["tout est cliquable","everything is clickable","alles is klikbaar"],["Cette semaine","This week","Deze week"],["toutes classes confondues","all classes combined","alle klassen samen"],["Élèves actifs","Active students","Actieve leerlingen"],["se sont entraînés cette semaine","practised this week","hebben deze week geoefend"],["sessions de frappe en 7 jours","typing sessions in 7 days","typsessies in 7 dagen"],["Vitesse moyenne","Average speed","Gemiddelde snelheid"],["tous élèves confondus","all students combined","alle leerlingen samen"],["pas encore de données","no data yet","nog geen gegevens"],["Précision moyenne","Average accuracy","Gemiddelde nauwkeurigheid"],["Activité des 7 derniers jours","Activity over the last 7 days","Activiteit van de laatste 7 dagen"],["sessions par jour","sessions per day","sessies per dag"],["Jours précédents","Previous days","Vorige dagen"],["Aujourd'hui","Today","Vandaag"],["Historique des classes","Class history","Geschiedenis van de klassen"],["Historique","History","Geschiedenis"],["EN DIRECT","LIVE","LIVE"],["Toutes","All","Alle"],["Chargement…","Loading…","Laden…"],["Tout l'historique →","Full history →","Volledige geschiedenis →"],["Mes classes","My classes","Mijn klassen"],["Urgent","Urgent","Dringend"],["Rien à faire","Nothing to do","Niets te doen"],["Copies à corriger","Papers to mark","Te verbeteren opdrachten"],["Vérification…","Checking…","Controleren…"],["Aucune copie en attente","No paper waiting","Geen opdracht in afwachting"],["Corriger","Mark","Verbeteren"],["Devoirs non rendus","Assignments not handed in","Niet ingediende opdrachten"],["Tous les devoirs sont rendus","All assignments handed in","Alle opdrachten zijn ingediend"],["Voir qui","See who","Bekijk wie"],["Élèves bloqués","Stuck students","Vastzittende leerlingen"],["Plusieurs sessions, aucune leçon validée","Several sessions, no lesson completed","Meerdere sessies, geen enkele les afgerond"],["Personne ne bloque","Nobody is stuck","Niemand zit vast"],["Voir les {n}","See the {n}","Bekijk de {n}"],["Voir les copies","See the papers","Bekijk de opdrachten"],["Voir le détail","See the details","Bekijk de details"],["Voir la fiche","See the profile","Bekijk het dossier"],["Voir","See","Bekijk"],["Inactifs depuis 7 jours","Inactive for 7 days","7 dagen inactief"],["Tout le monde s'entraîne","Everyone is practising","Iedereen oefent"],["Élèves inactifs","Inactive students","Inactieve leerlingen"],["Rien de neuf ces 14 derniers jours. Les leçons validées, les records et les devoirs rendus s'afficheront ici.","Nothing new in the last 14 days. Completed lessons, records and assignments handed in will show up here.","Niets nieuws de laatste 14 dagen. Afgeronde lessen, records en ingediende opdrachten verschijnen hier."],["Rien de neuf ces 14 derniers jours.","Nothing new in the last 14 days.","Niets nieuws de laatste 14 dagen."],["Pour quelle classe ?","For which class?","Voor welke klas?"],["{n}/{m} places utilisées","{n}/{m} seats used","{n}/{m} plaatsen gebruikt"],["places utilisées","seats used","plaatsen gebruikt"],["({n} restante)","({n} left)","({n} over)"],["({n} restantes)","({n} left)","({n} over)"],["Licence jusqu'au","Licence until","Licentie tot"],["Suivez les performances de vos élèves, classe par classe.","Follow your students' performance, class by class.","Volg de prestaties van je leerlingen, klas per klas."],["Classes archivées","Archived classes","Gearchiveerde klassen"],["Aucune classe encore","No class yet","Nog geen klas"],["Les classes sont créées par votre établissement. Dès qu'une classe vous est attribuée, elle apparaît ici avec son code d'invitation.","Classes are created by your school. As soon as a class is assigned to you, it appears here with its invitation code.","De klassen worden aangemaakt door je school. Zodra een klas aan jou is toegewezen, verschijnt ze hier met haar uitnodigingscode."],["Bloqué","Stuck","Vast"],["Pas commencé","Not started","Niet begonnen"],["Inactif","Inactive","Inactief"],["Aucune leçon validée","No lesson completed","Geen enkele les afgerond"],["N'a pas encore commencé","Hasn't started yet","Is nog niet begonnen"],["N'a plus travaillé depuis {n} jours","Hasn't practised for {n} days","Heeft al {n} dagen niet geoefend"],["N'a plus travaillé depuis","Hasn't practised for","Heeft niet meer geoefend sinds"],["Bloque sur","Stuck on","Zit vast bij"],["(dans la classe depuis","(in the class for","(al in de klas sinds"],["%, sous le seuil de 80 %","%, below the 80 % threshold","%, onder de drempel van 80 %"],["· devoir «","· assignment «","· opdracht «"],["» pas encore fait","» not done yet","» nog niet gedaan"],["Aucun élève encore.","No student yet.","Nog geen leerlingen."],["Contactez votre établissement KeyPace pour ajouter vos élèves à cette classe.","Contact your KeyPace school to add your students to this class.","Neem contact op met je KeyPace-school om je leerlingen aan deze klas toe te voegen."],["Leçons validées","Lessons completed","Afgeronde lessen"],["Nouveaux résultats · actualiser","New results · refresh","Nieuwe resultaten · vernieuwen"],["Masquer","Hide","Verbergen"],["Ils ont besoin de vous","They need you","Zij hebben je nodig"],["élève à aider","student to help","leerling om te helpen"],["élèves à aider","students to help","leerlingen om te helpen"],["aucun cette semaine","none this week","geen deze week"],["Toute la classe avance.","The whole class is moving forward.","De hele klas gaat vooruit."],["Aucun élève bloqué, inactif ou sous 80 % de précision.","No student stuck, inactive or under 80 % accuracy.","Geen leerling vast, inactief of onder 80 % nauwkeurigheid."],["Toute la classe","Whole class","Hele klas"],["cliquez sur un élève pour ouvrir sa fiche","click a student to open their profile","klik op een leerling om zijn/haar dossier te openen"],["Rechercher un élève","Search for a student","Zoek een leerling"],["Tous","All","Alle"],["À aider","To help","Te helpen"],["Inactifs","Inactive","Inactief"],["Devoirs","Assignments","Opdrachten"],["Aucun devoir. Assignez un exercice à réaliser pour la classe.","No assignment. Assign an exercise for the class to complete.","Geen opdracht. Geef de klas een oefening om te maken."],["Objectif {n} mpm","Goal {n} wpm","Doel {n} wpm"],["Terminé ✓","Done ✓","Klaar ✓"],["{n} en retard","{n} late","{n} te laat"],["Échéance","Due","Deadline"],["Sans échéance","No deadline","Zonder deadline"],["{n} terminés","{n} done","{n} klaar"],["{n} terminé","{n} done","{n} klaar"],["terminés","done","klaar"],["terminé","done","klaar"],["Modifier le devoir","Edit the assignment","De opdracht aanpassen"],["Modifier","Edit","Aanpassen"],["Supprimer le devoir","Delete the assignment","De opdracht verwijderen"],["Supprimer","Delete","Verwijderen"],["← Retour","← Back","← Terug"],["← Toutes les classes","← All classes","← Alle klassen"],["· code de classe","· class code","· klascode"],["Plus d'actions","More actions","Meer acties"],["✎ Renommer la classe","✎ Rename the class","✎ De klas hernoemen"],["↻ Actualiser","↻ Refresh","↻ Vernieuwen"],["Élève retiré","Removed student","Verwijderde leerling"],["Élèves retirés","Removed students","Verwijderde leerlingen"],["Remettre dans la classe","Put back in the class","Terug in de klas zetten"],["Relancer","Remind","Herinneren"],["Aucun élève.","No student.","Geen leerlingen."],["Choisissez un élève dans la liste.","Choose a student from the list.","Kies een leerling uit de lijst."],["Dernière activité :","Last activity:","Laatste activiteit:"],["Retirer cet élève de la classe","Remove this student from the class","Deze leerling uit de klas verwijderen"],["Chargement de la fiche…","Loading the profile…","Dossier laden…"],["Réessayer","Try again","Opnieuw proberen"],["Pas encore de session.","No session yet.","Nog geen sessie."],["Son compte est prêt : un devoir ou un rappel suffit souvent pour démarrer.","Their account is ready: an assignment or a reminder is often enough to get started.","Zijn/haar account is klaar: een opdracht of een herinnering volstaat vaak om te beginnen."],["Leçon «","Lesson «","Les «"],["{n} mots ·","{n} words ·","{n} woorden ·"],["✓ noté","✓ graded","✓ beoordeeld"],["Évolution de la vitesse sur les {n} dernières sessions","Speed trend over the last {n} sessions","Verloop van de snelheid over de laatste {n} sessies"],["Évolution de la précision sur les {n} dernières sessions","Accuracy trend over the last {n} sessions","Verloop van de nauwkeurigheid over de laatste {n} sessies"],["Évolution","Trend","Verloop"],["Courbe affichée","Curve shown","Getoonde curve"],["Progression par module","Progress by module","Voortgang per module"],["Dernières activités","Latest activities","Laatste activiteiten"],["Touches à travailler","Keys to work on","Toetsen om aan te werken"],["taux de fautes par touche","error rate per key","foutenpercentage per toets"],["Rédactions rendues","Writing handed in","Ingediende schrijfopdrachten"],["Pas encore assez de sessions pour tracer une courbe.","Not enough sessions yet to draw a curve.","Nog niet genoeg sessies om een curve te tekenen."],["objectif de la classe · {n} mpm","class goal · {n} wpm","doel van de klas · {n} wpm"],["seuil d'alerte · {n} %","alert threshold · {n} %","waarschuwingsdrempel · {n} %"],["{n} dernières sessions","last {n} sessions","laatste {n} sessies"],["Départ","Start","Start"],["Dernière","Latest","Laatste"],["mpm","wpm","wpm"],["mots","words","woorden"],["Test","Test","Test"],["classes","classes","klassen"],["classe","class","klas"],["Classe","Class","Klas"],["restante","left","over"],["restantes","left","over"],["sessions","sessions","sessies"],["Rédaction · {n} mots","Writing · {n} words","Schrijfopdracht · {n} woorden"],["Module · {n} mots","Module · {n} words","Module · {n} woorden"],["Dictée · {n} mots","Dictation · {n} words","Dictee · {n} woorden"],["Exercice · {n} mots","Exercise · {n} words","Oefening · {n} woorden"],["Leçon · {n} mots","Lesson · {n} words","Les · {n} woorden"],["Devoir · {n} mots","Assignment · {n} words","Opdracht · {n} woorden"],["Précision moyenne de","Average accuracy of","Gemiddelde nauwkeurigheid van"],["^Bonjour {name}","Hello {name}","Hallo {name}"],["{n} actifs","{n} active","{n} actief"],["{n} actif","{n} active","{n} actief"],["Exporter en CSV (Excel)","Export as CSV (Excel)","Exporteren als CSV (Excel)"],["Exporter en PDF","Export as PDF","Exporteren als PDF"],["{n}/{m} leçons","{n}/{m} lessons","{n}/{m} lessen"],["{n} classes","{n} classes","{n} klassen"],["{n} classe","{n} class","{n} klas"],["{n} sessions","{n} sessions","{n} sessies"],["{n} session","{n} session","{n} sessie"],["{n} élèves actifs","{n} active students","{n} actieve leerlingen"]];
var TRX={en:null,nl:null};
function trBuild(i){
  var exact={},ph=[];
  TRL.forEach(function(e){var fr=e[0].replace(/\u2019/g,"'");
    if(fr.indexOf(' ')<0&&fr.indexOf('{')<0&&fr.charAt(0)!=='^'){if(!(fr in exact))exact[fr]=e[i+1];return;}
    var anch=fr.charAt(0)==='^';if(anch)fr=fr.slice(1);
    var re=fr.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{(?:n|m)\}/g,'(\\d+)').replace(/\{name\}/g,'([^<]+?)');
    ph.push({fr:fr,anch:anch,out:e[i+1],rx:new RegExp((anch?'^':'(?<![\\p{L}\\d])')+re+'(?![\\p{L}\\d])','gu')});});
  ph.sort(function(a,b){return b.fr.length-a.fr.length;});
  return{exact:exact,ph:ph};
}
function trText(s,X){
  var t=s.trim();if(!t)return s;t=t.replace(/\u2019/g,"'");
  if(Object.prototype.hasOwnProperty.call(X.exact,t))return s.replace(s.trim(),X.exact[t]);
  var lead=s.match(/^\s*/)[0],trail=s.match(/\s*$/)[0],keep=[];
  var out=t;
  X.ph.forEach(function(p){p.rx.lastIndex=0;
    out=out.replace(p.rx,function(){var vals=[].slice.call(arguments,1,arguments.length-2),v=0;
      keep.push(p.out.replace(/\{(?:n|m|name)\}/g,function(){return vals[v++];}));return'\uE000'+(keep.length-1)+'\uE001';});});
  if(!keep.length)return s;
  out=out.replace(/\uE000(\d+)\uE001/g,function(m,k){return keep[+k];});
  return out===t?s:lead+out+trail;
}
function trNode(root,X){
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n,list=[];
  while((n=w.nextNode())){var p=n.parentNode;if(p&&/^(SCRIPT|STYLE)$/.test(p.nodeName))continue;list.push(n);}
  list.forEach(function(x){var r=trText(x.nodeValue,X);if(r!==x.nodeValue)x.nodeValue=r;});
  var els=root.nodeType===1?[root].concat([].slice.call(root.querySelectorAll('[title],[aria-label],[placeholder]'))):[];
  els.forEach(function(el){['title','aria-label','placeholder'].forEach(function(a){var v=el.getAttribute&&el.getAttribute(a);if(v){var r=trText(v,X);if(r!==v)el.setAttribute(a,r);}});});
}
function trLang(){try{var l=KPI18n.lang();return l==='en'?0:l==='nl'?1:-1;}catch(e){return -1;}}
var trObs=null;
function trStart(){
  if(trObs||typeof MutationObserver==='undefined')return;
  trObs=new MutationObserver(function(ms){var i=trLang();if(i<0)return;var X=TRX[i]||(TRX[i]=trBuild(i));
    ms.forEach(function(m){
      if(m.type==='characterData'){var p=m.target.parentNode;if(p&&p.closest&&p.closest('.kpp,.kpp-pop')){var r=trText(m.target.nodeValue,X);if(r!==m.target.nodeValue)m.target.nodeValue=r;}return;}
      m.addedNodes.forEach(function(nd){
        if(nd.nodeType===3){var q=nd.parentNode;if(q&&q.closest&&q.closest('.kpp,.kpp-pop')){var r2=trText(nd.nodeValue,X);if(r2!==nd.nodeValue)nd.nodeValue=r2;}}
        else if(nd.nodeType===1&&(nd.matches('.kpp,.kpp-pop')||nd.closest('.kpp,.kpp-pop')||nd.querySelector('.kpp,.kpp-pop')))trNode(nd,X);});});});
  trObs.observe(document.body,{childList:true,subtree:true,characterData:true});
  var i0=trLang();if(i0>=0){var X0=TRX[i0]||(TRX[i0]=trBuild(i0));document.querySelectorAll('.kpp,.kpp-pop').forEach(function(el){trNode(el,X0);});}
}
function kpLoc(){try{var l=KPI18n.lang();return l==='en'?'en-GB':l==='nl'?'nl-BE':'fr-BE';}catch(e){return 'fr-BE';}}
trStart();
window.KPProf={
  home:home,list:list,cls:cls,feed:feed,
  // Ouvre la fiche d'un élève de la classe affichée (liste remise sur « Tous »).
  pick:function(a,sid,scroll){S.f='tous';S.q='';var q=$('kpp-q');if(q)q.value='';var ch=$('kpp-chips');if(ch)ch.querySelectorAll('button').forEach(function(b){var on=b.dataset.f==='tous';b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});pickSid(sid,scroll);},
  _assign:assign,
  _q:function(v){S.q=v;drawSide();},
  _filter:function(f,scroll){S.f=f;var ch=$('kpp-chips');if(ch)ch.querySelectorAll('button').forEach(function(b){var on=b.dataset.f===f;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});drawSide();if(scroll){var t=$('kpp-all');if(t)t.scrollIntoView({behavior:still()?'auto':'smooth',block:'start'});}},
  _hist:function(){S.hist=!S.hist;var h=$('kpp-hist'),b=$('kpp-hb');if(h)h.classList.toggle('open',S.hist);if(b){b.textContent=S.hist?'Masquer':'Historique';b.setAttribute('aria-expanded',S.hist);}},
  _rename:function(){var mo=$('kpp-more');if(mo)mo.classList.remove('open');if(S.d)app.renameClass(S.d.id,S.d.name);},
  _retry:function(){if(S.sel){delete S.det[S.sel];drawDetail();}}
};
})();
