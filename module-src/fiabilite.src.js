/* Module « Vérifier une source » : même moteur que les modules données, mail et CV. Rien de ce que l'élève tape n'est envoyé ni enregistré.
   Tous les exemples (pages, sites, adresses, articles) sont inventés pour l'exercice et ne désignent aucun vrai site ni aucune vraie personne. */

/* =====================  GRILLE QUI SE REMPLIT, UNE LIGNE PAR CRITÈRE  ===================== */
const GRILLE = [
  { k:'page', t:"Auteur", q:"Qui a écrit, et sait-il de quoi il parle ?" },
  { k:'page', t:"Diffuseur et intérêt", q:"Qui publie, et qu'a-t-il à y gagner ?" },
  { k:'page', t:"Date", q:"Quand a-t-elle été publiée, est-ce encore à jour ?" },
  { k:'page', t:"Intention", q:"Veut-elle informer, donner un avis ou vendre ?" },
  { k:'adresse', t:"Adresse", q:"Quel est le vrai nom de ce site ?" },
  { k:'recouper', t:"Recoupement", q:"Qui d'autre le dit, de façon indépendante ?" }
];

/* =====================  PARTIE 1 : LES TYPES DE MÉDIAS (vue d'ensemble)  ===================== */
/* Définitions générales, sans exemple réel ni chiffre. Les types « institutions », « vérificateurs », « sponsorisé » et « faux sites » s'appuient sur les sources lues (EGE, Centre de crise). */
const TAGS = ["Informer", "Donner un avis", "Faire rire", "Vendre", "Partager", "Tromper"];
/* Exemples réels : seulement des noms vérifiés (Faky, La Source, AFP Factuel, Les Décodeurs cités par le Centre de crise ; Le Soir, La Libre Belgique, RTBF, L'Avenir, Statbel, Sciensano, Le Gorafi, Nordpresse retrouvés par recherche). Les extraits « ça ressemble à ça » sont inventés. */
const TYPES = [
  { id:'info', name:"Médias d'information", tag:"Informer", what:"Des journalistes cherchent, vérifient et publient des faits. Ils signent leurs articles et corrigent leurs erreurs.",
    sample:{ src:"Le Journal de Valmont (inventé)", title:"La piscine de Valmont rouvrira lundi, annonce la commune", lab:"Article signé et daté", kind:"ok" },
    real:["Le Soir","La Libre Belgique","L'Avenir","RTBF Info"], realNote:"Journaux et information de la RTBF, par exemple.",
    ok:"L'actualité : ce qui s'est passé, quand, où.", careful:"Chaque média a sa ligne éditoriale et peut se tromper. Distingue le reportage (des faits) de l'éditorial (un avis).",
    spot:["Un auteur signé","Une date","Des sources citées","Une page « À propos »"] },
  { id:'inst', name:"Institutions, universités, science", tag:"Informer", what:"Des organismes publient des données, des règles ou des recherches dans leur domaine. Ils offrent en général plus de garanties.",
    sample:{ src:"Office statistique (inventé)", title:"Population par commune : tableau, méthode et date de mise à jour", lab:"Source officielle", kind:"ok" },
    real:["Statbel (statistiques)","Sciensano (santé)","Une université","Une revue scientifique"], realNote:"Administrations, universités, organisations internationales.",
    ok:"Chiffres officiels, textes de loi, résultats de recherche : souvent la source première.", careful:"Elles défendent aussi une position, leur langage est parfois technique, et il faut regarder la date.",
    spot:["Le nom de l'organisme dans l'adresse","Des auteurs et des références","Une date de mise à jour"] },
  { id:'fact', name:"Vérificateurs de faits", tag:"Informer", what:"Des équipes examinent des affirmations qui circulent et expliquent ce qui est vrai, faux ou trompeur, sources à l'appui.",
    sample:{ src:"Rubrique de vérification (inventée)", title:"Non, la piscine de Valmont ne ferme pas : ce que dit le communiqué", lab:"Verdict : faux", kind:"ok" },
    real:["Faky (RTBF)","La Source (La Libre)","AFP Factuel","Les Décodeurs (Le Monde)"], realNote:"Cités par le Centre de crise.",
    ok:"Savoir si une rumeur ou une image qui circule a déjà été examinée.", careful:"Ils ne couvrent pas tout : ne rien y trouver ne veut pas dire que c'est vrai.",
    spot:["Ils montrent leurs sources","Ils expliquent leur méthode","Ils justifient leur verdict"] },
  { id:'opi', name:"Opinion et analyse", tag:"Donner un avis", what:"Un auteur défend un point de vue ou analyse une situation.",
    sample:{ src:"Journal de Valmont, rubrique Tribune (inventé)", title:"Pourquoi Valmont a raison de rénover sa piscine", lab:"Opinion", kind:"mid" },
    real:["L'éditorial d'un quotidien","Une tribune","Une chronique","Un billet de blog"], realNote:"Des genres plutôt que des titres précis.",
    ok:"Comprendre un argument, découvrir un autre point de vue.", careful:"Une opinion est un jugement : elle ne prouve rien. Les faits qu'elle cite se vérifient à part.",
    spot:["Les mots « opinion », « tribune », « édito » ou « chronique »","Un « je » ou un « nous »","Des mots qui jugent : « excellent », « scandaleux »"] },
  { id:'sat', name:"Satire et parodie", tag:"Faire rire", what:"De fausses informations inventées pour faire rire ou critiquer, en imitant le style d'un journal.",
    sample:{ src:"Journal humoristique (inventé)", title:"Valmont : la piscine rouvre, le maire promet de la remplir d'eau cette fois", lab:"Satire, pas une info", kind:"mid" },
    real:["Le Gorafi","Nordpresse (Belgique)"], realNote:"Des sites d'actualité parodiques, avec un style de vrai journal. Leurs articles sont parfois pris pour des vrais et partagés.",
    ok:"Rire et réfléchir. Elle n'est pas faite pour informer.", careful:"Sortie de son contexte, une satire est prise au sérieux et devient une fausse information partagée par erreur.",
    spot:["Un ton absurde ou exagéré","Une mention « humour » ou « satire » dans « À propos »","Une info trop énorme pour être vraie, sans source"] },
  { id:'spons', name:"Publicité et contenus sponsorisés", tag:"Vendre", what:"Une marque ou une entreprise paie, ou publie elle-même, pour mettre en avant un produit ou son image.",
    sample:{ src:"Le Quotidien du Bien-être (inventé)", title:"5 astuces pour retrouver de l'énergie, avec le sirop Vitalis", lab:"Contenu sponsorisé", kind:"warn" },
    real:["Un publireportage","Un contenu de marque","Un influenceur payé","Le site d'une entreprise"], realNote:"Ce qu'on rencontre le plus souvent.",
    ok:"Connaître un produit, ses prix, ses caractéristiques annoncées.", careful:"Elle veut te convaincre d'acheter et ne montre que le bon côté. Elle doit être signalée, mais pas toujours clairement.",
    spot:["Les mots « sponsorisé », « partenaire » ou « publicité »","Un bouton « acheter »","Un ton très enthousiaste"] },
  { id:'perso', name:"Blogs, réseaux sociaux, forums", tag:"Partager", what:"Des personnes partagent ce qu'elles vivent, pensent ou ont vu. N'importe qui peut publier.",
    sample:{ src:"Message dans un groupe (inventé)", title:"OMG la piscine de Valmont ferme !!! partagez à tout le monde", lab:"Aucune source", kind:"warn" },
    real:["Instagram","TikTok","YouTube","Un forum"], realNote:"Des endroits où chacun publie, vérifié ou non.",
    ok:"Un témoignage, une ambiance, un premier signal : parfois la première trace d'un événement.", careful:"Personne ne vérifie avant la publication. Une info qui tourne en boucle peut venir d'un seul message sans source.",
    spot:["Un compte récent ou anonyme","Aucune source","Un partage massif","Des « on m'a dit que »"] },
  { id:'faux', name:"Faux sites et désinformation", tag:"Tromper", what:"Des pages conçues pour tromper, manipuler ou gagner des clics avec de fausses informations, parfois en imitant un vrai média.",
    sample:{ src:"lequotidien-info.be (inventé)", title:"URGENT : la piscine de Valmont fermée pour toujours, la commune cache la vérité", lab:"Faux site", kind:"bad" },
    real:["Un faux site qui imite un média","Un site anonyme qui fabrique des articles","Une image créée par IA"], realNote:"On ne cite aucun vrai faux site ici : le but est de les reconnaître.",
    ok:"Rien : on les reconnaît pour ne pas les croire ni les partager.", careful:"Ils copient le logo et le style d'un média sérieux, et les images créées par IA sont de plus en plus réalistes.",
    spot:["Une adresse étrange","Un site créé depuis peu","Ni « À propos » ni mentions légales, ni auteur","Des titres alarmistes"] }
];

/* =====================  PARTIE 2 : LES ÉLÉMENTS À VÉRIFIER (parcours)  ===================== */
/* Un article fictif, annoté étape par étape. Les parties suivantes sont des exercices. */
const STEPS = [
  { z:'all', t:"Une source, une information", x:"Quand tu lis une page, deux questions se posent. La source est-elle habituellement digne de confiance ? Et cette information-là est-elle confirmée, cohérente, plausible ? Une source sérieuse peut se tromper, une source inconnue peut dire vrai. Une info fausse peut aussi circuler par erreur ou exprès, et une info vraie peut être sortie de son contexte.", tip:"Avant de croire ou de partager, prends quelques secondes pour parcourir la page de haut en bas.", a:"Croire une page parce qu'elle a l'air sérieuse, ou la rejeter parce qu'elle est inconnue.", ex:"Cet article mélange des faits, un avis et un partenaire. On va les retrouver un par un, en suivant les zones qui s'allument." },
  { z:'url', t:"L'adresse du site", x:"L'adresse dit chez qui tu es. Un faux site peut copier le logo et les titres d'un vrai média, mais pas son adresse : il change une lettre, ajoute un tiret ou prend une autre fin. La page « À propos » et les mentions légales disent qui édite le site.", tip:"Lis le nom du site juste avant le premier « / ». Tu t'entraînes dessus dans l'exercice sur l'adresse.", a:"Se fier au logo et aux couleurs sans regarder l'adresse.", ex:"L'adresse est celle d'un journal local : journal-valmont.be, sans lettre étrange ni tiret de trop." },
  { z:['site','sponsor'], t:"Qui publie ?", x:"Un diffuseur peut être un média, une institution, une université, une entreprise, une association ou un simple blog. Regarde sa réputation, sa page « À propos » et surtout ce qu'il a à y gagner : un site qui vend un produit parle de son produit avec intérêt. Un intérêt ne rend pas faux, mais il faut le savoir, et une source sérieuse dit clairement qui la finance.", tip:"Cherche les mots « sponsorisé », « partenaire » ou « publicité », et le nom de celui qui édite le site.", a:"Penser qu'un site est neutre parce qu'il ne dit rien de ses intérêts.", ex:"Le Journal de Valmont est un média local. Il affiche « À propos » et « Mentions légales », et il signale son partenaire dans un encadré : la Brasserie du Pont." },
  { z:'author', t:"Qui a écrit ?", x:"Un auteur identifié répond de ce qu'il écrit. Regarde son nom, sa fonction, ses études ou ses publications : sait-il de quoi il parle ? Un texte signé « la rédaction » ou sans nom ne te permet pas de le savoir. Un expert d'un domaine n'est pas expert de tous les autres.", tip:"Tape le nom de l'auteur et son métier dans un moteur de recherche.", a:"Croire un texte parce qu'il est signé : le nom doit dire quelque chose de vérifiable.", ex:"Julie Moreau est journaliste au service Société : un nom et une fonction, que tu peux aller chercher." },
  { z:'date', t:"Quand ?", x:"Regarde la date de publication et, si elle existe, la date de mise à jour. Une page sans date est un signal d'alerte. Pour la santé, la loi, l'actualité ou la technologie, une information de quelques mois peut déjà être dépassée.", tip:"Cherche la date près de l'auteur, ou tout en bas de la page.", a:"Partager un vieil article comme si c'était une nouvelle.", ex:"Publié le 9 novembre 2026 et mis à jour le 10 novembre : l'article est daté et suivi." },
  { z:['title','fait','opinion','sponsor'], t:"Fait, opinion ou publicité ?", x:"Un fait se vérifie : une date, un chiffre, une déclaration. Une opinion est un jugement : elle peut être intéressante, mais elle ne prouve rien. Un contenu sponsorisé est une publicité qui ressemble à un article, et il doit normalement être signalé. Méfie-toi des titres alarmistes, des mots très émotionnels, de l'absence de nuance et des « partage vite » : une forte émotion est un signal pour faire une pause.", tip:"Demande-toi : que veut cette page que je ressente, ou que je fasse ?", a:"Partager sous le coup de la colère ou de la peur.", ex:"Les deux premières phrases sont des faits, qu'on peut vérifier. « Notre avis » est une opinion, signalée comme telle. L'encadré de la brasserie est une publicité, étiquetée « Partenaire »." },
  { z:['sources','weak'], t:"Les sources citées", x:"Un bon texte dit d'où viennent ses chiffres et ses affirmations : une étude, un communiqué, un texte officiel. Essaie de remonter à la source première, celle qui a dit ou mesuré la chose en premier. Chaque reprise peut déformer l'information : plus tu t'éloignes de la source, moins tu peux t'y fier.", tip:"Ouvre la source citée : dit-elle vraiment ce que l'article prétend ?", a:"Se contenter de « selon des experts » sans pouvoir retrouver lesquels.", ex:"L'article cite le communiqué du collège communal : une source première. Mais « selon certains habitants, la fréquentation devrait doubler » ne dit pas qui parle : on ne le retient pas." },
  { z:'image', t:"Les images et vidéos", x:"Une photo peut être vraie mais ancienne, prise ailleurs ou créée par une intelligence artificielle. Fais une recherche d'image inversée pour retrouver où et quand elle est apparue. Regarde aussi ce qu'elle montre : noms de rues, inscriptions, bâtiments, ombres ou mains bizarres.", tip:"Cherche d'autres photos du même événement : si personne d'autre n'en a, méfie-toi.", a:"Croire une image parce qu'elle est choquante ou très réaliste.", ex:"La photo est légendée « archives du club, 2019 » : elle ne montre pas la réouverture. L'article le dit, mais un lecteur pressé pourrait s'y tromper." },
  { z:'more', t:"Recouper", x:"Une information qu'on ne trouve qu'à un endroit reste une hypothèse. Cherche d'autres sources, indépendantes : qui ne se copient pas entre elles. Dix articles qui reprennent la même dépêche ne valent qu'une source. Plus l'information est surprenante ou grave, plus tu dois recouper.", tip:"Compare au moins deux sources qui ne se citent pas l'une l'autre.", a:"Compter le nombre d'articles au lieu de compter les sources de départ.", ex:"Un autre journal confirme la date, et la commune publie son communiqué sur son site : plusieurs sources, pas seulement des reprises." },
  { z:'check', t:"Où vérifier ?", x:"Le fact-checking, c'est mener une petite enquête pour savoir si une affirmation correspond à la réalité. Des équipes de journalistes le font et publient leurs vérifications : en Belgique, Faky (RTBF), La Source (La Libre) ou la rubrique de Sudinfo avec l'AFP ; ailleurs, AFP Factuel, Les Décodeurs ou Vrai ou fake. Ils ne couvrent pas tout : ne rien y trouver ne veut pas dire que c'est vrai. Une IA peut aussi inventer ses sources : vérifie ce qu'elle te donne.", tip:"Pour t'entraîner : le quiz de fact-checking d'EDMO BELUX et Jedoute.be.", a:"Conclure qu'une rumeur est vraie parce qu'aucun vérificateur n'en parle.", ex:"Un doute sur la date de réouverture ? Cherche d'abord le site de la commune, puis un vérificateur de faits si l'info circule en boucle." }
];

/* =====================  PARTIE 3 : EXERCICE, LIRE LA PAGE  ===================== */
/* Une même question, trois pages à évaluer avec les mêmes quatre critères. */
const PAGE_A = `<div class="fz-mock">
  <div class="fz-z" data-z="diffuseur"><div class="fz-brand">Le Quotidien du Bien-être</div><small>conseils santé et forme</small></div>
  <h3 class="fz-z" data-z="intention">Ce sirop efface la fatigue en 3 jours. Les médecins se taisent !</h3>
  <div class="fz-meta"><span class="fz-z" data-z="auteur">Par la rédaction</span> <span class="fz-z" data-z="date"></span></div>
  <p>Des milliers de personnes ont retrouvé leur énergie. « Je dors 5 heures et je suis en forme », raconte une lectrice.</p>
  <p class="fz-z" data-z="intention"><span class="fz-cta">Commander avec -30 %</span> <small>Contenu proposé par Vitalis Labs</small></p>
  <footer class="fz-z" data-z="diffuseur">Site édité par Vitalis Labs, marque du sirop Vitalis.</footer></div>`;
const PAGE_B = `<div class="fz-mock">
  <div class="fz-brand" style="color:#1a4f9c">Royal Cercle Sportif des Tilleuls</div><small>le site du club</small>
  <h3>Énergik, la boisson de notre buvette : plus d'énergie en seconde mi-temps</h3>
  <div class="fz-meta">Par Marie D., secrétaire du club · Mis à jour le 12 novembre 2026</div>
  <p>Nos joueurs en raffolent : « Elle améliore beaucoup l'énergie. » Disponible à la buvette, 2 € la bouteille.</p>
  <footer>Site géré par le club lui-même.</footer></div>`;
const PAGE_C = `<div class="fz-mock">
  <div class="fz-brand" style="color:#7a2a2a">Laboratoire de nutrition, Université de Ranval</div><small>fiches d'information</small>
  <h3>Les boissons énergisantes donnent-elles vraiment plus d'énergie ?</h3>
  <div class="fz-meta">Par Dr Sophie Lambert, nutritionniste · Publié le 3 mars 2026, mis à jour le 9 novembre 2026</div>
  <p>Les effets observés sont limités et durent peu. La fatigue vient surtout du manque de sommeil. Trois études sont citées en fin de page.</p>
  <footer>Aucun produit n'est vendu sur ce site.</footer></div>`;
const CRIT = [
  { z:"auteur", hint:"Cherche sous le titre.", q:"Qui a écrit cet article ?", opts:["Une personne nommée, avec sa fonction","Un nom d'auteur sans autre précision","Personne n'est nommé : « la rédaction »"], ok:2, why:"Sans auteur identifiable, on ne sait ni qui répond de ce qui est dit, ni s'il s'y connaît." },
  { z:"diffuseur", hint:"Regarde le bas de la page et le nom du site.", q:"Qui publie cette page ?", opts:["Un média ou une institution connue","Un site de conseils indépendant","L'entreprise qui vend le sirop"], ok:2, why:"Le site est édité par la marque du sirop : elle parle de son propre produit et a intérêt à ce que tu l'achètes. Un intérêt ne rend pas faux, mais il faut le savoir." },
  { z:"date", hint:"Cherche près de l'auteur.", q:"Quand cette page a-t-elle été publiée ?", opts:["Récemment, avec une date de mise à jour","Il y a longtemps","Aucune date n'est visible"], ok:2, why:"Sans date, impossible de savoir si l'information est à jour. Pour la santé, une info ancienne peut être dépassée." },
  { z:"intention", hint:"Regarde le titre et le bouton.", q:"Que veut cette page de toi ?", opts:["T'informer de façon neutre","Te donner un avis","Te convaincre d'acheter"], ok:2, why:"Titre alarmiste, témoignage, bouton « Commander » : c'est une publicité qui ressemble à un article. Un fait se vérifie, un avis se discute, une publicité veut te vendre quelque chose." }
];
const VERDICT_A = { q:"Pour savoir si ce sirop donne vraiment de l'énergie, la page 1 est…", opts:["Fiable : elle donne des chiffres","À ne pas utiliser seule : je cherche ailleurs","Fiable : beaucoup de gens la partagent"], ok:1, why:"Elle n'a ni auteur ni date et vend ce qu'elle décrit. Ni les chiffres ni le nombre de partages ne prouvent quoi que ce soit." };
const FICHES = [
  { n:2, html:PAGE_B, rows:[
    { l:"Auteur", opts:["Une experte en santé","Une personne nommée, mais pas spécialiste de la santé","Personne n'est nommé"], ok:1, why:"Marie D. est identifiée, mais elle est secrétaire de club : elle n'a pas de formation en santé." },
    { l:"Diffuseur", opts:["Une institution de santé","Le club, qui vend la boisson à sa buvette","Un média indépendant"], ok:1, why:"Le club parle de ce qu'il vend : il a intérêt à ce qu'on l'achète." },
    { l:"Date", opts:["Aucune date","Récente, avec mise à jour","Ancienne"], ok:1, why:"La page est datée et mise à jour : sur ce point, elle est correcte." },
    { l:"Intention", opts:["Informer de façon neutre","Informer ses membres et vendre sa boisson","Donner un cours"], ok:1, why:"C'est un site de club : il informe ses membres, mais il fait aussi de la publicité pour sa buvette." } ],
    verdict:{ q:"Pour savoir si la boisson donne vraiment de l'énergie, la page 2 est…", opts:["Fiable : elle est datée et signée","À ne pas utiliser seule : elle vend ce qu'elle décrit","Fiable : les joueurs en raffolent"], ok:1, why:"Le club est fiable pour ce qu'il sait le mieux, comme ses horaires de match. Pas pour juger l'effet d'une boisson qu'il vend : une source se juge par rapport à la question posée." } },
  { n:3, html:PAGE_C, rows:[
    { l:"Auteur", opts:["Une experte nommée, avec sa fonction","Personne n'est nommé","Un nom sans autre précision"], ok:0, why:"Dr Sophie Lambert est nommée et nutritionniste : on sait qui répond du contenu." },
    { l:"Diffuseur", opts:["Une marque qui vend un produit","Un laboratoire universitaire, sans produit à vendre","Un blog anonyme"], ok:1, why:"Un laboratoire d'université n'a rien à vendre sur ce sujet." },
    { l:"Date", opts:["Aucune date","Ancienne","Récente, avec mise à jour"], ok:2, why:"Publiée en mars, mise à jour en novembre 2026 : l'information est suivie." },
    { l:"Intention", opts:["Vendre","Informer, avec des références","Donner un avis sans preuve"], ok:1, why:"Elle cite ses études : on peut aller les vérifier." } ],
    verdict:{ q:"Pour savoir si ces boissons donnent vraiment de l'énergie, la page 3 est…", opts:["Fiable : une bonne base, que je recoupe encore","Fiable à 100 % : je n'ai rien d'autre à faire","À rejeter : elle est trop compliquée"], ok:0, why:"Auteur, diffuseur, date et références sont clairs. Même une bonne page se recoupe avec une autre source : c'est le dernier exercice." } }
];
const COMPARE = [
  ["Auteur", "Aucun", "Nommée, pas spécialiste", "Experte nommée"],
  ["Diffuseur", "La marque", "Le club qui vend", "Laboratoire universitaire"],
  ["Date", "Aucune", "Récente", "Récente"],
  ["Intention", "Vendre", "Informer et vendre", "Informer, avec références"]
];
const CHOIX = { q:"Tu dois répondre à la question de départ. Laquelle de ces trois pages pèse le plus ?", opts:["La page 1, la plus enthousiaste","La page 2, celle du club","La page 3, le laboratoire"], ok:2, why:"Même grille, trois résultats très différents : c'est ça, évaluer une source. Et la meilleure page se recoupe encore." };

/* =====================  PARTIE 2 : LIRE L'ADRESSE  ===================== */
/* Apprentissage visé : trouver le NOM DU SITE dans une adresse (juste avant le premier « / », lu de droite à gauche) et le comparer à celui qu'on connaît. */
const REF = "lequotidien.be";
const URLS = [
  { m:"Regarde la météo de demain !", u:"https://www.lequotidien.be/actu/meteo", opts:["www.lequotidien.be","lequotidien.be","actu/meteo"], ok:1, same:true, why:"« www » n'est qu'un début d'adresse. Le nom du site est lequotidien.be : c'est bien ton journal." },
  { m:"Tu as vu cet article ? Je te l'envoie.", u:"https://lequotidien-info.be/actu/meteo", opts:["lequotidien-info.be","lequotidien","info.be"], ok:0, same:false, why:"Le nom du site est lequotidien-info.be, avec un tiret et un mot de plus. Ce n'est pas lequotidien.be : c'est un autre site." },
  { m:"Voilà l'article dont je te parlais.", u:"https://lequotidien.be.actu-direct.com/meteo", opts:["lequotidien.be","actu-direct.com","meteo"], ok:1, same:false, why:"On lit de droite à gauche, jusqu'au premier « / » : .com, puis actu-direct. Le vrai nom est actu-direct.com. « lequotidien.be » n'est qu'un décor placé devant." },
  { m:"Regarde, ils annoncent de la neige !", u:"https://www.lequotidlen.be/actu/meteo", opts:["lequotidien.be","lequotidlen.be","www"], ok:1, same:false, type:true, why:"Un « l » minuscule à la place du « i » : lequotidlen.be n'est pas lequotidien.be. À l'écran les deux se ressemblent ; en retapant, tu as passé sur chaque lettre." }
];

/* =====================  PARTIE 3 : RECOUPER ET VÉRIFIER  ===================== */
const ARTS = [
  { s:"Valmont Info", t:"La piscine de Valmont ferme pour de bon", chain:"Il cite : « un message publié sur un réseau social », auteur inconnu." },
  { s:"Le Journal de Valmont", t:"La piscine fermerait définitivement", chain:"Il cite : « d'après Valmont Info ». Donc le même message de départ." },
  { s:"Actu Région", t:"Valmont : adieu à la piscine ?", chain:"Il cite : « selon Le Journal de Valmont ». Toujours le même message." },
  { s:"Blog de Nico", t:"J'ai lu partout que la piscine ferme", chain:"Il dit : « j'ai lu partout ». En cherchant, tout remonte au même message." },
  { s:"Commune de Valmont (site officiel)", t:"Communiqué : travaux à la piscine", chain:"Source première : la commune gère la piscine. Elle annonce une fermeture de trois semaines pour travaux, puis la réouverture.", off:true }
];
const OUTILS = [
  { q:"Une photo « prise hier » montre une rue inondée. Tu doutes de la date. Quel outil ?", opts:["La recherche d'image inversée","Le site officiel de la commune","Un vérificateur de faits"], ok:0, why:"Elle retrouve où et quand l'image est apparue pour la première fois.", extra:`<div class="fz-sim">Résultat (exemple inventé) : première apparition en 2019, dans un autre pays.</div>` },
  { q:"Un message annonce qu'une chaîne de magasins annule une réduction. Où vérifier ?", opts:["La recherche d'image inversée","Le site ou la page officielle de la chaîne","Un vérificateur de faits"], ok:1, why:"Pour un fait précis qui concerne une organisation, la source première est la plus directe." },
  { q:"Une phrase choc sur la santé circule en boucle dans ton groupe de classe. Que faire en premier ?", opts:["La recherche d'image inversée","Le site officiel de la commune","Un vérificateur de faits"], ok:2, why:"Les vérificateurs ont déjà examiné beaucoup de rumeurs. Mais ils ne couvrent pas tout : ne rien trouver chez eux ne veut pas dire que c'est vrai." }
];
const VERIF = [
  { t:"En Belgique", l:["Faky (RTBF)","La Source (La Libre)","Fact-checking avec AFP (Sudinfo)","Disinfocheck (EDMO BELUX)"] },
  { t:"En France et en Europe", l:["AFP Factuel","Les Décodeurs (Le Monde)","Vrai ou fake (Franceinfo)","Info ou Intox (France 24)","EUvsDisinfo (Union européenne)"] },
  { t:"Pour t'entraîner", l:["Jedoute.be","Quiz de fact-checking EDMO BELUX"] }
];

/* =====================  QUIZ FINAL  ===================== */
const BANK = () => [
  { part:1, q:"Un site publie de fausses nouvelles pour faire rire, dans le style d'un journal. Que dit-on de lui ?", o:["C'est de la satire : il n'est pas fait pour informer","C'est un média d'information sérieux","C'est une institution officielle"], a:0, why:"La satire invente pour faire rire ou critiquer. Hors contexte, on la prend pour une vraie information." },
  { part:1, q:"Une tribune défend un point de vue. Qu'est-ce que c'est ?", o:["Une opinion : elle ne prouve rien par elle-même","Un fait vérifié","Une publicité"], a:0, why:"Une opinion est un jugement. Les faits qu'elle cite se vérifient à part." },
  { part:1, q:"Une publicité peut-elle ressembler à un article ?", o:["Oui, c'est un contenu sponsorisé","Non, jamais","Seulement à la télévision"], a:0, why:"Elle doit être signalée (« sponsorisé », « partenaire »), mais pas toujours clairement." },
  { part:1, q:"Un message circule sur un réseau social, sans aucune source. Que fais-tu ?", o:["Je le traite comme un signal à vérifier, pas comme une preuve","Je le crois : beaucoup le partagent","Je le partage pour prévenir mes amis"], a:0, why:"N'importe qui peut publier : un message sans source est un point de départ, pas une preuve." },
  { part:2, q:"Une source sérieuse peut-elle se tromper ?", o:["Oui : je vérifie aussi l'information elle-même","Non, jamais","Seulement les blogs"], a:0, why:"On juge la source et l'information séparément." },
  { part:2, q:"Qu'est-ce qu'un contenu sponsorisé ?", o:["Une publicité qui ressemble à un article","Un article écrit par un expert","Une information officielle"], a:0, why:"Il doit normalement être signalé, mais pas toujours clairement : cherche les mots « sponsorisé » ou « partenaire »." },
  { part:2, q:"Pourquoi remonter à la source première ?", o:["Chaque reprise peut déformer l'information","Parce que c'est plus long","Parce que les journaux se trompent toujours"], a:0, why:"Plus on s'éloigne de la source, moins on peut s'y fier." },
  { part:2, q:"Une image choquante circule. Que fais-tu avant de la partager ?", o:["Une recherche d'image inversée","Je la partage vite : c'est important","Je regarde seulement si elle est belle"], a:0, why:"Elle peut être ancienne, prise ailleurs ou fabriquée par une IA." },
  { part:2, q:"Un titre te met très en colère. Que fais-tu ?", o:["Je fais une pause et je vérifie avant de partager","Je partage tout de suite","Je commente en premier"], a:0, why:"Une forte émotion est un signal pour prendre du recul." },
  { part:3, q:"Un article n'a pas d'auteur nommé. Que retiens-tu ?", o:["On ne sait pas qui répond de ce qui est écrit","Ce n'est pas grave","C'est la preuve qu'il est neutre"], a:0, why:"Sans auteur identifiable, personne ne répond de ce qui est dit." },
  { part:3, q:"Une page ne montre aucune date. Pourquoi est-ce un signal d'alerte ?", o:["On ne sait pas si l'information est à jour","Les pages sans date sont toujours fausses","La date ne sert à rien"], a:0, why:"Une information ancienne peut être dépassée, surtout pour la santé ou l'actualité." },
  { part:3, q:"Un site de marque parle de son propre produit. Que fais-tu ?", o:["Je cherche aussi ailleurs, car il a intérêt à ce que j'achète","Je le crois, il connaît son produit","Je le rejette, il est forcément faux"], a:0, why:"Un intérêt ne rend pas faux, mais il faut en tenir compte et recouper." },
  { part:3, q:"Quelle est la différence entre un fait et une opinion ?", o:["Un fait se vérifie, une opinion est un avis","Il n'y en a pas","Une opinion est toujours fausse"], a:0, why:"On peut vérifier un fait (une date, un chiffre). Une opinion est un jugement, elle ne prouve rien." },
  { part:3, q:"Un titre alarmiste, un témoignage et un bouton « Commander » : que veut la page ?", o:["Te vendre quelque chose","T'informer de façon neutre","Te donner un cours"], a:0, why:"C'est une publicité qui a l'apparence d'un article." },
  { part:3, q:"Le site d'un club annonce ses horaires et vante une boisson. Pour quoi est-il le mieux placé ?", o:["Ses propres horaires","L'effet de la boisson sur la santé","Pour rien"], a:0, why:"Une source est fiable pour certaines questions et pas pour d'autres : c'est la fiabilité selon le contexte." },
  { part:4, q:"Où se lit le vrai nom d'un site ?", o:["Juste avant le premier « / », en partant de la droite","Tout au début de l'adresse","Après le dernier « / »"], a:0, why:"Dans https://lequotidien.be.actu-direct.com/meteo, le site est actu-direct.com." },
  { part:4, q:"Laquelle de ces adresses est celle de lequotidien.be ?", o:["https://www.lequotidien.be/actu","https://lequotidien.be.actu-direct.com/actu","https://lequotidien-info.be/actu"], a:0, why:"Les deux autres ont un autre nom de site derrière leur décor." },
  { part:4, q:"Pourquoi retaper une adresse aide-t-il à repérer un faux site ?", o:["On regarde chaque lettre, donc on voit celle qui change","Parce que c'est plus rapide","Parce que le faux site se bloque"], a:0, why:"Un « l » à la place d'un « i » passe inaperçu à la lecture, pas quand on tape." },
  { part:4, q:"Une adresse a un tiret et un mot de plus que celle du vrai site. C'est :", o:["Un autre site","Le même site","Une version mobile"], a:0, why:"Le moindre changement dans le nom, c'est un autre site." },
  { part:5, q:"Dix articles répètent le même message. Combien de sources de départ ?", o:["Une seule","Dix","Cinq"], a:0, why:"Les reprises ne comptent pas : on compte les sources indépendantes." },
  { part:5, q:"Que cherches-tu pour savoir ce qu'il en est vraiment ?", o:["La source première","Le plus grand nombre de partages","La réponse d'une IA"], a:0, why:"Une IA peut inventer ses sources, et le nombre de partages ne prouve rien." },
  { part:5, q:"Une photo « de hier » te semble ancienne. Quel outil ?", o:["La recherche d'image inversée","Un correcteur d'orthographe","Un antivirus"], a:0, why:"Elle retrouve la première apparition de l'image." },
  { part:5, q:"Un vérificateur de faits ne dit rien sur une rumeur. Que conclus-tu ?", o:["Rien : il ne couvre pas tous les sujets, je continue de vérifier","Que c'est vrai","Que c'est faux"], a:0, why:"Ne pas trouver chez eux ne veut pas dire que c'est vrai." }
];
const FQ_COUNT = 10;

const PARTS = [
  { k:'types', n:1, title:"Les types de médias", hl:"types de médias", img:'keypace-mascot-books', desc:"Une page n'a pas toujours pour but d'informer. Journal, institution, satire, publicité, réseau social, faux site : une vue d'ensemble pour savoir à quoi s'attendre avant de lire.", prev:['8 types','Intention de chacun'] },
  { k:'comprendre', n:2, title:"Les éléments à vérifier", hl:"à vérifier", img:'keypace-mascot-beanbag', desc:"Dix éléments à regarder pour vérifier une source : l'adresse, qui publie, qui écrit, la date, la nature du texte, les sources citées, les images, le recoupement, et où vérifier. Fais défiler : chaque étape allume la zone de l'article.", prev:['10 étapes','Un article annoté'] },
  { k:'page', n:3, title:"Exercice : lire la page", hl:"lire la page", img:'keypace-mascot-idea', desc:"Un produit promet de recharger l'énergie, et trois pages te répondent. Tu les évalues une par une avec quatre questions, puis tu choisis celle qui pèse le plus.", prev:['3 pages à évaluer','4 critères'] },
  { k:'adresse', n:4, title:"Exercice : lire l'adresse", hl:"lire l'adresse", img:'keypace-mascot-cheer', desc:"Un faux site copie tout, sauf son adresse. Tu apprends à trouver le nom du site dans une adresse, puis à le comparer à celui que tu connais.", prev:['Lire une adresse','4 liens à juger','Retaper au clavier'] },
  { k:'recouper', n:5, title:"Exercice : recouper et vérifier", hl:"recouper et vérifier", img:'keypace-mascot-books', desc:"Quand tout le monde répète la même chose, qui l'a dit en premier ? On remonte à la source, puis on choisit où vérifier.", prev:['5 articles','3 outils','Où vérifier'] }
];
const hlTitle = p => p.title.replace(p.hl, `<em>${p.hl}</em>`);

const $ = s => document.querySelector(s);
const shuffle = a => a.map(x => [Math.random(), x]).sort((x,y) => x[0]-y[0]).map(x => x[1]);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const store = { get(){ try{ return JSON.parse(localStorage.getItem('kp-fiabilite-done')||'{}'); }catch(e){ return {}; } }, set(o){ try{ localStorage.setItem('kp-fiabilite-done', JSON.stringify(o)); }catch(e){} } };
let done = store.get(), io = null;
const BEST_KEY = 'kp-fiabilite-quiz-best';
const getBest = () => { try{ return +localStorage.getItem(BEST_KEY) || 0; }catch(e){ return 0; } };
const setBest = n => { try{ localStorage.setItem(BEST_KEY, String(n)); }catch(e){} };
const allDone = () => PARTS.every(p => done[p.k]);
function completePart(k){
  done[k] = true; store.set(done);
  const f = $('#finish'), p = PARTS.find(x => x.k === k);
  if (f && '#fiabilite/'+p.n === location.hash){ f.textContent = 'Terminée ✓'; f.className = 'btn ok'; const r = $('#restart'); if (r) r.hidden = false; refreshNext(); }
}
function refreshNext(){ const nx = $('#next4'); if (!nx) return; if (allDone()){ nx.textContent = 'Quiz final →'; nx.onclick = () => { location.hash = 'fiabilite/quiz'; }; } }
function show(id){ document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === id)); window.scrollTo(0,0); }

function route(){
  if (io){ io.disconnect(); io = null; }
  const h = location.hash.replace('#','');
  if (h === 'fiabilite') return renderHub();
  if (h === 'fiabilite/quiz') return allDone() ? renderFinalQuiz() : renderHub();
  const m = h.match(/^fiabilite\/(\d)$/);
  if (m && PARTS[m[1]-1]) return renderLesson(PARTS[m[1]-1]);
  renderHub();
}
window.addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g){ if (g.dataset.go === 'cours'){ location.href = '/?view=lessons'; return; } location.hash = g.dataset.go === 'hub' ? 'fiabilite' : g.dataset.go; return; }
  if (e.target.id === 'restart'){ const p = PARTS.find(x => '#fiabilite/'+x.n === location.hash); if (p) renderLesson(p); return; }
  if (e.target.id === 'reset-all'){ if (confirm("Effacer ta progression dans ce module ? Tu pourras tout refaire depuis le début.")){ done = {}; store.set(done); try{ localStorage.removeItem(BEST_KEY); }catch(err){} renderHub(); } return; }
  if (e.target.id === 'finish'){ const p = PARTS.find(x => '#fiabilite/'+x.n === location.hash); if (p){ completePart(p.k); location.hash = 'fiabilite'; } }
});

/* ---------------- Grille ---------------- */
function grilleHtml(){
  return `<div class="fz-grille"><h4>Ta grille de fiabilité</h4>${GRILLE.map(r => `<div class="fz-g ${done[r.k]?'done':'todo'}"><div class="fz-tick">${done[r.k]?'✓':''}</div><div><b>${r.t}</b><span>${r.q}</span></div></div>`).join('')}</div>`;
}
const REFLEX = ["Qui parle, et que veut-il ?", "Où va vraiment cette adresse ?", "Qui d'autre le dit, de façon indépendante ?"];

/* ---------------- Hub ---------------- */
const MINI = {
  types:`<div class="fz-mt"><span>Info</span><span>Satire</span><span>Pub</span><span>Avis</span></div>`,
  comprendre:`<div class="mw"><div class="dots"><i></i><i></i><i></i></div><div class="ml"></div><div class="ml"></div><div class="ml"></div><div class="ml"></div></div>`,
  page:`<div class="mw"><div class="dots"><i></i><i></i><i></i></div><div class="ml"></div><div class="ml"></div><div class="ml"></div><div class="ml"></div></div>`,
  adresse:`<div class="fz-mu"><i>🔒</i>lequotidien.be</div>`,
  recouper:`<div class="mw"><div class="dots"><i></i><i></i><i></i></div><div class="ml"></div><div class="ml"></div><div class="ml"></div></div>`
};
function partCard(p){
  const d = done[p.k];
  return `<button class="part ${d?'done':''}" onclick="location.hash='fiabilite/${p.n}'">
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
    <div class="qb-txt"><span class="qb-tag">Quiz final · 🔒 Verrouillé</span><h2>Le quiz de la fiabilité</h2><p>Termine les 5 parties pour le débloquer. Il reprend tout le module, question après question, au hasard.</p></div>
    <div class="qb-act"><div class="qb-prog"><i style="width:${n/PARTS.length*100}%"></i></div><span style="font-size:12.5px;color:var(--muted)">${n}/${PARTS.length} parties terminées</span></div></section>`;
  return `<section class="qbanner"><img src="/images/keypace-pose-6.webp" alt="">
    <div class="qb-txt"><span class="qb-tag">Module terminé, bravo !</span><h2>Teste-toi avec le quiz <em>de la fiabilité</em></h2><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties, une à la fois. Tu peux rejouer autant de fois que tu veux.</p>
      <div class="qb-meta"><span>${FQ_COUNT} questions</span><span>Au hasard</span>${best ? `<span>Meilleur score : ${best}/${FQ_COUNT}</span>` : ''}</div></div>
    <div class="qb-act"><button class="btn primary" onclick="location.hash='fiabilite/quiz'" style="font-size:16px;padding:14px 26px">Jouer →</button></div></section>`;
}
function renderHub(){
  const n = PARTS.filter(p => done[p.k]).length, all = n === PARTS.length;
  $('#hub-prog').textContent = n + '/' + PARTS.length + ' parties';
  $('#hub-bar').style.width = (n/PARTS.length*100) + '%';
  $('#hub-meta').innerHTML = `<div class="ring" style="--p:${n/PARTS.length*100}"><i>${n}/${PARTS.length}</i></div><span>parties terminées</span>${n ? '<button class="linkbtn" id="reset-all">Réinitialiser ma progression</button>' : ''}`;
  const nextK = all ? null : (PARTS.find(p => !done[p.k]) || {}).k, mascots = ['books','beanbag','idea','cheer','books'];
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
  [1,2,3,4,5].forEach(pt => bank.filter(q => q.part === pt).slice(0,2).forEach(q => deck.push(q)));
  bank.filter(q => !deck.includes(q)).slice(0, FQ_COUNT - deck.length).forEach(q => deck.push(q));
  return shuffle(deck).map(q => { const idx = shuffle(q.o.map((_,i) => i)); return { ...q, o:idx.map(i => q.o[i]), a:idx.indexOf(q.a) }; });
}
function renderFinalQuiz(){
  $('#crumb-part').textContent = 'Quiz final'; $('#lesson-pos').textContent = 'Quiz final';
  $('#lesson-hero').innerHTML = `<div class="hero small"><div class="wrap"><div class="txt"><span class="tag">Quiz final</span><h1>Le quiz <em>de la fiabilité</em></h1><p>${FQ_COUNT} questions tirées au hasard dans toutes les parties. Une à la fois, dans un ordre différent à chaque fois.</p></div><img src="/images/keypace-mascot-cheer.webp" alt=""></div></div>`;
  $('#lesson-root').innerHTML = `<div id="fq"></div><div class="lesson-foot"><button class="btn" onclick="location.hash='fiabilite'">← Retour au module</button><span></span></div>`;
  show('v-lesson'); initFinalQuiz($('#fq'));
}
function initFinalQuiz(el){
  let deck = drawFinalDeck(), i = 0, picked = null, res = [];
  const draw = () => {
    if (i >= deck.length){
      const sc = res.filter(Boolean).length, N = deck.length, best = getBest(), isBest = sc > best;
      if (isBest) setBest(sc);
      const msg = sc === N ? 'Sans faute ! Tu sais vérifier une source.' : sc >= N*0.8 ? 'Excellent, presque parfait.' : sc >= N*0.5 ? 'Bien joué, encore quelques points à revoir.' : 'Pas facile ! Reprends les parties puis retente.';
      const missed = deck.map((q,k) => ({ q, ok:res[k] })).filter(x => !x.ok);
      el.innerHTML = `<section class="qz" style="margin-top:34px"><div class="qz-top"><h2>Résultat du quiz</h2></div>
        <div class="res"><div class="score">${sc}/${N}</div><div><p style="font-size:17px;font-weight:600">${msg}</p><p style="color:var(--muted);font-size:14px">${isBest && sc > 0 ? 'Nouveau meilleur score !' : `Meilleur score : ${Math.max(best, sc)}/${N}`}</p></div></div>
        ${missed.length ? `<div class="miss-list"><b style="font-family:'Bricolage Grotesque',sans-serif;font-size:17px">À revoir</b>${missed.map(x => `<div><span class="fq-part">Partie ${x.q.part}</span> ${x.q.q}<small>Bonne réponse : ${x.q.o[x.q.a]}. ${x.q.why}</small></div>`).join('')}</div>` : ''}
        <div class="btnrow" style="margin-top:22px"><button class="btn primary" id="fq-again">Rejouer avec de nouvelles questions</button><button class="btn" onclick="location.hash='fiabilite'">Retour au module</button></div></section>`;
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
  ({ types:initTypes, comprendre:initComprendre, page:initPage, adresse:initAdresse, recouper:initRecouper })[p.k]($('#lesson-body'), () => completePart(p.k));
}
function footer(p){
  const prev = PARTS[p.n-2], next = PARTS[p.n];
  const nextBtn = next ? `<button class="btn dark" onclick="location.hash='fiabilite/${next.n}'">${next.title} →</button>`
    : (allDone() ? `<button class="btn dark" id="next4" onclick="location.hash='fiabilite/quiz'">Quiz final →</button>` : `<button class="btn dark" id="next4" onclick="location.hash='fiabilite'">Retour au module</button>`);
  return `<div class="lesson-foot">
    ${prev ? `<button class="btn" onclick="location.hash='fiabilite/${prev.n}'">← ${prev.title}</button>` : `<button class="btn" onclick="location.hash='fiabilite'">← Retour au module</button>`}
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

/* ---------------- Partie 1 : types de médias ---------------- */
function initTypes(el){
  let cur = 0;
  const groups = TAGS.map(t => ({ t, items:TYPES.map((x,i) => ({ x, i })).filter(o => o.x.tag === t) })).filter(g => g.items.length);
  const draw = () => {
    const t = TYPES[cur];
    el.innerHTML = `<p class="fz-tintro">Avant de vérifier une page, demande-toi ce qu'elle cherche à faire. Un journal veut informer, une publicité veut vendre, une satire veut faire rire, un faux site veut tromper. Choisis un type dans la liste : tu verras ce que c'est, à quoi il ressemble, des exemples, et comment le reconnaître.</p>
    <div class="fz-t2">
      <nav class="fz-tnav" aria-label="Types de médias">${groups.map(g => `<div class="fz-tg"><span class="fz-tc-tag" data-tag="${g.t}">${g.t}</span>${g.items.map(o => `<button class="fz-tn ${o.i===cur?'on':''}" data-i="${o.i}">${o.x.name}</button>`).join('')}</div>`).join('')}</nav>
      <section class="fz-tdet">
        <div class="fz-tdh"><span class="fz-tc-tag" data-tag="${t.tag}">${t.tag}</span><span class="fz-tcount">Type ${cur+1} sur ${TYPES.length}</span></div>
        <h3>${t.name}</h3>
        <p class="fz-twhat">${t.what}</p>
        <div class="fz-cap" style="margin-top:18px">Ça ressemble à ça</div>
        <div class="fz-sample"><div class="fz-ss">${t.sample.src}</div><div class="fz-st">${t.sample.title}</div><span class="fz-sl ${t.sample.kind}">${t.sample.lab}</span></div>
        <div class="fz-cap" style="margin-top:18px">Exemples</div>
        <div class="fz-reals">${t.real.map(r => `<span>${r}</span>`).join('')}</div>
        <p class="fz-rn">${t.realNote}</p>
        <div class="fz-tc-g"><div class="ok"><b>Je peux m'y fier pour</b>${t.ok}</div><div class="no"><b>Je me méfie de</b>${t.careful}</div></div>
        <div class="fz-cap" style="margin-top:18px">Comment le reconnaître</div>
        <ul class="fz-spot">${t.spot.map(x => `<li>${x}</li>`).join('')}</ul>
        <div class="fz-tnavb"><button class="btn" id="tprev" ${cur===0?'disabled':''}>← Précédent</button><button class="btn primary" id="tnext" ${cur===TYPES.length-1?'disabled':''}>Type suivant →</button></div>
      </section>
    </div>
    <div class="fz-trule"><b>À retenir :</b> un type n'est pas une note. Un même média peut publier un reportage, un avis et un contenu sponsorisé. On juge donc chaque page, avec les éléments que tu vas voir dans la partie suivante.</div>`;
    el.querySelectorAll('.fz-tn').forEach(b => b.onclick = () => { cur = +b.dataset.i; draw(); });
    el.querySelector('#tprev').onclick = () => { cur--; draw(); };
    el.querySelector('#tnext').onclick = () => { cur++; draw(); };
  };
  draw();
}

/* ---------------- Partie 2 : parcours annoté ---------------- */
function initComprendre(el){
  const z = (k, inner, st) => `<div class="zone" data-z="${k}" ${st ? `style="${st}"` : ''}>${inner}</div>`;
  el.innerHTML = `<div class="anat">
    <div>${STEPS.map((s,i) => `<article class="step" data-i="${i}">
      <div class="t"><span class="n">${String(i+1).padStart(2,'0')}</span><h3>${s.t}</h3></div>
      <p class="x">${s.x}</p>
      <div class="fz-ex"><b>Dans l'article :</b> ${s.ex}</div>
      <div style="display:grid;gap:10px"><div class="tip"><b>Astuce :</b> ${s.tip}</div><div class="avoid"><b>À éviter :</b> ${s.a}</div></div>
    </article>`).join('')}</div>
    <div class="stk">
      <div class="cap"><span>Exemple inventé : un article de journal</span><b id="active-label"></b></div>
      <div class="fz-mock">
        ${z('url','<div class="fz-urlbar"><i>🔒</i><span>https://www.journal-valmont.be/actu/piscine-reouverture</span></div>')}
        ${z('site','<div class="fz-brand" style="color:#1a4f9c">Le Journal de Valmont</div><small>À propos · Mentions légales · Contact</small>')}
        ${z('title','<h3>La piscine rouvre enfin : les nageurs sont soulagés</h3>')}
        <div class="fz-meta">${z('author','Par Julie Moreau, journaliste au service Société','display:inline-block')} · ${z('date','Publié le 9 novembre 2026, mis à jour le 10 novembre','display:inline-block')}</div>
        ${z('image','<div class="fz-img">📷</div><small>Photo : archives du club, 2019</small>')}
        ${z('fait','<p>La piscine communale de Valmont rouvrira lundi 16 novembre, a annoncé la commune. Elle était fermée depuis trois semaines pour la rénovation des vestiaires.</p>')}
        ${z('opinion','<p><b>Notre avis :</b> c\'est une excellente décision, la ville avait besoin de cet équipement.</p>')}
        ${z('weak','<p>Selon certains habitants, la fréquentation devrait doubler.</p>')}
        ${z('sponsor','<p class="fz-spons">Partenaire : Brasserie du Pont, soutien du club de natation.</p>')}
        ${z('sources','<p>Sources : communiqué du collège communal de Valmont, 9 novembre 2026.</p>')}
        ${z('more','<p>À lire aussi : un autre journal local confirme la date · le communiqué est sur le site de la commune.</p>')}
        ${z('check','<p>🔎 Un doute ? Cherche chez un vérificateur de faits.</p>')}
      </div>
    </div>
  </div>`;
  const steps = [...el.querySelectorAll('.step')], zones = [...el.querySelectorAll('[data-z]')];
  const set = i => { steps.forEach((x,j) => x.classList.toggle('on', j === i)); zones.forEach(zn => zn.classList.toggle('on', STEPS[i].z === 'all' || [].concat(STEPS[i].z).includes(zn.dataset.z)));
    $('#active-label').textContent = String(i+1).padStart(2,'0') + ' · ' + STEPS[i].t; };
  set(0);
  io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) set(+en.target.dataset.i); }), { rootMargin:'-45% 0px -45% 0px' });
  steps.forEach(x => io.observe(x));
}

/* ---------------- Partie 3 : exercice, lire la page ---------------- */
function initPage(el, onEnd){
  const strip = cur => `<div class="fz-strip">${[1,2,3].map(n => `<span class="fz-pill ${n<cur?'done':n===cur?'on':''}">Page ${n}${n<cur?' ✓':''}</span>`).join('')}</div>`;
  const frame = (page, cur) => { el.innerHTML = strip(cur) + `<div class="fz-split"><div><div class="fz-cap">Page ${cur} sur 3 (exemple inventé)</div>${page}</div><div class="fz-card fz-side"></div></div>`; return el.querySelector('.fz-side'); };
  function intro(){
    el.innerHTML = `<div class="fz-card"><div class="fz-cap">La question de départ</div>
      <div class="fz-qt">Un produit promet de « recharger l'énergie ». Est-ce vrai ?</div>
      <p style="margin:8px 0 12px">Tu cherches en ligne et tu tombes sur <b>trois pages</b>. Elles ne se valent pas. Tu vas les évaluer une par une avec les mêmes quatre questions : qui écrit, qui publie, quand, pour quoi faire. Ensuite tu choisis celle qui pèse le plus.</p>
      ${strip(0)}<button class="btn primary fz-nx" style="margin-top:14px">Commencer par la page 1</button></div>`;
    el.querySelector('.fz-nx').onclick = () => crit(0);
  }
  function crit(st){
    const c = CRIT[st], side = frame(PAGE_A, 1);
    el.querySelectorAll(`.fz-z[data-z="${c.z}"]`).forEach(z => z.classList.add('on'));
    ask(side, c, () => { st + 1 < CRIT.length ? crit(st + 1) : verdictA(); });
  }
  function verdictA(){ ask(frame(PAGE_A, 1), VERDICT_A, () => fiche(0), 'Page 2'); }
  function fiche(k){
    const f = FICHES[k], side = frame(f.html, f.n), sel = f.rows.map(() => null);
    side.innerHTML = `<div class="fz-qt">Évalue la page ${f.n}</div><div class="fz-qh">Une réponse par critère, puis tu vérifies.</div>
      ${f.rows.map((r,i) => `<div class="fz-row"><b>${r.l}</b><div class="fz-chips">${r.opts.map((o,j) => `<button class="fz-chip" data-r="${i}" data-j="${j}">${o}</button>`).join('')}</div><div class="fz-why" hidden></div></div>`).join('')}
      <button class="btn primary fz-check" disabled>Vérifier mes réponses</button><div class="fz-vbox" style="margin-top:14px"></div>`;
    const btn = side.querySelector('.fz-check');
    side.querySelectorAll('.fz-chip').forEach(b => b.onclick = () => {
      if (btn.dataset.locked) return;
      const i = +b.dataset.r; sel[i] = +b.dataset.j;
      side.querySelectorAll(`.fz-chip[data-r="${i}"]`).forEach(x => x.classList.toggle('pick', x === b));
      btn.disabled = sel.some(v => v === null);
    });
    btn.onclick = () => {
      btn.dataset.locked = 1; btn.hidden = true;
      f.rows.forEach((r,i) => {
        const chips = side.querySelectorAll(`.fz-chip[data-r="${i}"]`), w = chips[0].closest('.fz-row').querySelector('.fz-why');
        chips.forEach((x,j) => { x.disabled = true; x.classList.remove('pick'); if (j === r.ok) x.classList.add('ok'); else if (j === sel[i]) x.classList.add('ko'); });
        w.hidden = false; w.textContent = (sel[i] === r.ok ? 'Oui. ' : 'Pas tout à fait. ') + r.why;
      });
      ask(side.querySelector('.fz-vbox'), f.verdict, () => k + 1 < FICHES.length ? fiche(k + 1) : compare(), k + 1 < FICHES.length ? 'Page 3' : 'Comparer les trois pages');
    };
  }
  function compare(){
    el.innerHTML = `<div class="fz-card"><div class="fz-cap">Les trois pages côte à côte</div>
      <div class="fz-tw"><table class="fz-cmp"><thead><tr><th></th><th>Page 1</th><th>Page 2</th><th>Page 3</th></tr></thead><tbody>${COMPARE.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table></div>
      <div class="fz-cbox" style="margin-top:16px"></div></div>`;
    ask(el.querySelector('.fz-cbox'), CHOIX, () => { el.innerHTML = endCard("Exercice 1 terminé", "Quatre questions à poser à chaque page : qui écrit, qui publie, quand, et pour quoi faire. Avec elles, tu peux comparer plusieurs pages et choisir celle qui pèse le plus. Quatre lignes de ta grille sont remplies."); onEnd(); }, 'Terminer la partie');
  }
  intro();
}

/* ---------------- Partie 4 : exercice, lire l'adresse ---------------- */
function domainOf(u){ const host = u.replace(/^https?:\/\//,'').split('/')[0], l = host.split('.'), dom = l.slice(-2).join('.'); return { host, dom, pre:host.slice(0, host.length - dom.length) }; }
function initAdresse(el, onEnd){
  let i = 0;
  const twin = (u, lab) => `<div><div class="fz-mock fz-tw2"><div class="fz-urlbar"><i>🔒</i><span>${u}</span></div><div class="fz-brand">Le Quotidien</div><h3>Pluie attendue demain sur toute la Belgique</h3><p>Prévisions pour toute la journée.</p></div><span class="fz-twl">${lab}</span></div>`;
  const marked = u => { const d = domainOf(u); return `https://${esc(d.pre)}<b>${esc(d.dom)}</b>${esc(u.replace(/^https?:\/\//,'').slice(d.host.length))}`; };
  function intro(){
    el.innerHTML = `<div class="fz-card"><div class="fz-cap">Ce que tu vas apprendre</div>
      <div class="fz-qt">Trouver le nom du site dans une adresse, et le comparer à celui que tu connais.</div>
      <p style="margin-top:8px">Un faux site peut copier le logo, les couleurs et les titres. Regarde ces deux pages : elles sont identiques. Seule l'adresse change.</p>
      <div class="fz-twins">${twin('https://www.lequotidien.be/actu/meteo','La vraie page')}${twin('https://lequotidien-info.be/actu/meteo','Une fausse page')}</div>
      <p style="margin-top:12px">Quand on t'envoie un lien, l'adresse est la seule chose qu'on ne peut pas copier. Encore faut-il savoir la lire : c'est ce que tu vas apprendre, en deux temps.</p>
      <button class="btn primary fz-nx" style="margin-top:12px">Voir comment lire une adresse</button></div>`;
    el.querySelector('.fz-nx').onclick = anat;
  }
  function anat(){
    el.innerHTML = `<div class="fz-card"><div class="fz-cap">Temps 1 sur 2 : lire une adresse</div>
      <div class="fz-qt">Une adresse se découpe en quatre morceaux.</div>
      <div class="fz-anat"><span class="a-p">https://</span><span class="a-w">www.</span><span class="a-n">lequotidien.be</span><span class="a-c">/actu/meteo</span></div>
      <div class="fz-leg">
        <div><i class="a-p"></i><b>https://</b> comment on se connecte.</div>
        <div><i class="a-w"></i><b>www.</b> un simple début : il peut changer ou manquer.</div>
        <div><i class="a-n"></i><b>lequotidien.be</b> le nom du site. C'est lui qui compte.</div>
        <div><i class="a-c"></i><b>/actu/meteo</b> la page, à l'intérieur du site.</div>
      </div>
      <p class="fz-rule"><b>La règle :</b> le nom du site se lit juste avant le premier « / », en partant de la droite. D'abord la fin (.be), puis le mot juste avant.</p>
      <div class="fz-qt" style="margin-top:16px">Attention au décor devant le vrai nom.</div>
      <div class="fz-urlbar"><i>🔒</i><span>https://lequotidien.be.<b>actu-direct.com</b>/meteo</span></div>
      <p style="margin-top:8px">Ici, « lequotidien.be » est placé devant pour t'embrouiller. En lisant de droite à gauche jusqu'au premier « / », le vrai nom est <b>actu-direct.com</b>.</p>
      <button class="btn primary fz-nx" style="margin-top:12px">À toi de lire quatre liens</button></div>`;
    el.querySelector('.fz-nx').onclick = () => step(false);
  }
  function step(typed){
    const c = URLS[i];
    if (c.type && !typed){
      el.innerHTML = `<div class="fz-card"><div class="fz-cap">Temps 2 sur 2 : lien ${i+1} sur ${URLS.length}</div>
        <div class="fz-msg">Un ami t'écrit : « ${c.m} »</div>
        <div class="fz-qt">Celui-ci ressemble beaucoup à ton journal. Retape l'adresse, lettre par lettre.</div>
        <div class="fz-qh">Quand deux noms se ressemblent, retaper oblige à regarder chaque lettre. Le copier-coller est bloqué.</div>
        <div class="fz-urlbar"><i>🔒</i><span>${esc(c.u)}</span></div>
        <input class="fz-typing" id="fz-typing" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Tape l'adresse ici"></div>`;
      const inp = el.querySelector('.fz-typing');
      inp.addEventListener('paste', e => e.preventDefault());
      inp.addEventListener('input', () => {
        const v = inp.value.trim();
        inp.className = 'fz-typing' + (v === c.u ? ' good' : (c.u.startsWith(v) ? '' : ' bad'));
        if (v === c.u){ inp.disabled = true; setTimeout(() => step(true), 350); }
      });
      setTimeout(() => inp.focus(), 50);
      return;
    }
    el.innerHTML = `<div class="fz-card"><div class="fz-cap">Temps 2 sur 2 : lien ${i+1} sur ${URLS.length}</div>
      <div class="fz-msg">Un ami t'écrit : « ${c.m} »</div>
      <div class="fz-urlbar"><i>🔒</i><span>${esc(c.u)}</span></div>
      <div class="fz-s1" style="margin-top:14px"></div><div class="fz-s2" style="margin-top:14px"></div></div>`;
    ask(el.querySelector('.fz-s1'), { q:"Quel est le nom de ce site ?", hint:"Rappel : juste avant le premier « / », en partant de la droite.", opts:c.opts, ok:c.ok, nope:"Relis la règle : le nom se lit juste avant le premier « / », en partant de la droite.", why:"Le nom est " + esc(domainOf(c.u).dom) + "." }, () => {
      el.querySelector('.fz-urlbar').innerHTML = `<i>🔒</i><span>${marked(c.u)}</span>`;
      ask(el.querySelector('.fz-s2'), { q:`Est-ce le même nom que ${REF}, ton journal ?`, opts:["Oui, c'est le même","Non, c'est un autre site"], ok:c.same ? 0 : 1, nope:"Compare les deux noms, lettre par lettre.", why:c.why },
        () => { i++; i < URLS.length ? step(false) : end(); }, i < URLS.length-1 ? 'Lien suivant' : 'Terminer');
    }, 'Comparer avec ton journal');
  }
  function end(){ el.innerHTML = endCard("Exercice 2 terminé", "Pour lire une adresse : on cherche le nom du site juste avant le premier « / », en partant de la droite, puis on le compare à celui qu'on connaît. Si deux noms se ressemblent, on retape pour voir chaque lettre. Une ligne de plus dans ta grille."); onEnd(); }
  intro();
}

/* ---------------- Partie 5 : exercice, recouper ---------------- */
function initRecouper(el, onEnd){
  const seen = new Set();
  function arts(){
    el.innerHTML = `<div class="fz-card"><div class="fz-qt">Tout le monde dit que la piscine de Valmont ferme.</div><div class="fz-qh">Touche chaque article (exemples inventés) pour voir d'où il tient son information.</div>
      <div class="fz-arts">${ARTS.map((a,k) => `<button class="fz-art" data-k="${k}"><b>${a.s}</b><span>${a.t}</span><span class="fz-chain" hidden></span></button>`).join('')}</div><div class="fz-after"></div></div>`;
    el.querySelectorAll('.fz-art').forEach(b => b.onclick = () => {
      const a = ARTS[+b.dataset.k], c = b.querySelector('.fz-chain'); c.hidden = false; c.textContent = a.chain; if (a.off) c.classList.add('off'); b.classList.add('seen'); seen.add(+b.dataset.k);
      if (seen.size === ARTS.length && !el.querySelector('.fz-after').children.length) q1();
    });
  }
  function q1(){
    const box = el.querySelector('.fz-after'); box.style.marginTop = '16px';
    ask(box, { q:"Combien de sources de départ se cachent derrière les quatre premiers articles ?", opts:["Quatre","Deux","Une seule : un message dont on ne connaît pas l'auteur"], ok:2, why:"Ils se recopient. Dix articles qui répètent le même message ne valent qu'un message : ce sont les sources indépendantes qui comptent." }, q2);
  }
  function q2(){
    ask(el.querySelector('.fz-after'), { q:"Que fais-tu pour savoir ce qu'il en est ?", opts:["Je compte : quatre articles contre un","Je vais à la source première : la commune, qui gère la piscine","Je demande à une IA de trancher"], ok:1, why:"Remonter à celui qui sait ou qui décide vaut mieux que compter les reprises. Une IA peut inventer ses sources : elle ne remplace pas la vérification." }, () => outil(0));
  }
  function outil(k){
    el.innerHTML = `<div class="fz-card"><div class="fz-cap">Où aller vérifier ? ${k+1} sur ${OUTILS.length}</div><div class="fz-box"></div></div>`;
    ask(el.querySelector('.fz-box'), OUTILS[k], () => { k+1 < OUTILS.length ? outil(k+1) : listing(); }, k+1 < OUTILS.length ? 'Cas suivant' : 'Voir où vérifier');
  }
  function listing(){
    el.innerHTML = `<div class="fz-card"><h3>Où vérifier, en pratique</h3>
      ${VERIF.map(g => `<div class="fz-cap" style="margin-top:14px">${g.t}</div><div class="fz-list">${g.l.map(x => `<div>${x}</div>`).join('')}</div>`).join('')}
      <p style="margin-top:14px;font-size:14px;color:var(--body)">Un vérificateur est un bon point de départ, mais il ne traite pas tous les sujets.</p>
      <button class="btn primary fz-nx" style="margin-top:12px">Terminer la partie</button></div>`;
    el.querySelector('.fz-nx').onclick = () => { el.innerHTML = endCard("Exercice 3 terminé", "Remonter à la source première, compter les sources indépendantes, savoir où vérifier. Ta grille est complète."); onEnd(); };
  }
  arts();
}

route();
