# Kiko : questions sur le compte de la personne connectée

Ces questions sont personnalisées : Kiko lit le résumé du compte (voir `kpKikoSnap` dans index.html) et remplit la réponse.
Elles ne sont actives que si l'interrupteur « perso » de Kiko l'est (voir kiko.js). Sans lui, Kiko garde sa réponse « je ne vois pas ton compte ».

Format en plus des autres fichiers :
- `- **Réponse :**` : ce que voit un visiteur non connecté.
- `- **Réponse connecté :**` : le modèle rempli pour une personne connectée. Valeurs : `{prenom}` `{pseudo}` `{ecole}` `{rang}` `{niveau}` `{xp}` `{xpReste}`
  `{lecons}` `{leconsTxt}` (« 12 leçons ») `{leconsTotal}` `{restantes}` `{restantesTxt}` `{gratuites}` `{gratuitesTotal}` `{prochaine}` `{prochaineTitre}`
  `{serie}` `{serieTxt}` `{mpmMax}` `{precMax}` `{mpmDernier}` `{precDernier}`.
  Blocs : `{?x}affiché si x existe{/x}` et `{!x}affiché si x n'existe pas{/x}` avec x parmi les valeurs ci-dessus ou `expert` `prof` `classe` `termine` `bloquee` `testFait` `gratuitesFinies`.
- `- **Bouton connecté :**` : le bouton quand la personne est connectée.
- `- **Perso :** élève` : question réservée aux comptes élèves ; un compte enseignant ou établissement reçoit une réponse générique.

## 12. Mon compte et ma progression

### Où en est ma progression ?
- **Mots-clés :** mes performances, c'est quoi mes performances, mes résultats, mes chiffres, mon bilan, est-ce que je progresse, est-ce que j'avance, mon évolution, comment je m'en sors, comment je vais, mon niveau de dactylo, où j'en suis dans mes progrès, mes points, ma progression, où j'en suis, mon avancement, mes progrès, combien de leçons j'ai faites, combien de leçons j'ai validées, comment je progresse, comment je me débrouille, où j'en suis dans les leçons
- **Perso :** élève
- **Réponse :** Je ne vois ta progression que si tu es **connecté** : leçons validées, niveau, vitesse, série… Connecte-toi (ou crée un compte gratuit) et redemande-moi !
- **Bouton :** Se connecter → /?auth=login
- **Réponse connecté :** {?prenom}{prenom}, tu{/prenom}{!prenom}Tu{/prenom} as validé **{leconsTxt} sur {leconsTotal}**, tu es **niveau {niveau}** ({rang}).{?serie} Tu es sur une **série de {serieTxt}** !{/serie} {?testFait}Ta meilleure vitesse : **{mpmMax} mpm**.{/testFait}{!testFait}Tu n'as pas encore fait de test de vitesse.{/testFait}
- **Bouton connecté :** Voir mes progrès → /progres
- **Suite :** Quelle est ma meilleure vitesse ? | Quelle leçon faire maintenant ? | Quel est mon niveau ?
- **Puce :** Où en est ma progression ?

### Quelle est ma meilleure vitesse ?
- **Mots-clés :** mes mots par minute, combien de mots par minute je fais, combien de mpm j'ai, ma vitesse, ma précision, ma précision actuelle, mon pourcentage de précision, mon taux de précision, mon meilleur résultat, mon meilleur test, mon dernier résultat, ma meilleure vitesse, mon record de vitesse, ma vitesse actuelle, combien de mpm je fais, mon dernier test, mon dernier score, ma vitesse de frappe, à combien de mots par minute je tape, mon score au test
- **Perso :** élève
- **Réponse :** Je ne vois ta vitesse que si tu es **connecté**. Passe un **test de vitesse** (c'est gratuit), puis connecte-toi pour que tes résultats soient gardés.
- **Bouton :** Passer le test → /test-vitesse-frappe
- **Réponse connecté :** {?testFait}Ton meilleur test : **{mpmMax} mpm** avec **{precMax} % de précision**. Le dernier : **{mpmDernier} mpm** ({precDernier} %).{/testFait}{!testFait}Tu n'as pas encore fait de test de vitesse : lance-en un, c'est gratuit et ça prend 30 secondes.{/testFait}
- **Bouton connecté :** Passer le test → /test-vitesse-frappe
- **Suite :** Quelle est une bonne vitesse de frappe ? | Les jeux aident vraiment à taper plus vite ?
- **Puce :** Ma meilleure vitesse

### Quelle leçon faire maintenant ?
- **Mots-clés :** ma prochaine leçon, quelle leçon faire maintenant, quelle leçon je dois faire, où reprendre, reprendre mes leçons, par quelle leçon continuer, où je m'étais arrêté, continuer mes leçons
- **Perso :** élève
- **Réponse :** Sans compte, commence par la **leçon 1**. Crée un compte gratuit pour que KeyPace garde ta progression et te dise toujours où reprendre.
- **Bouton :** Commencer les leçons → /cours-dactylo-en-ligne
- **Réponse connecté :** {?termine}Bravo, tu as terminé les **{leconsTotal} leçons** ! Continue avec les jeux et les tests pour gagner en vitesse.{/termine}{!termine}Ta prochaine leçon est la **leçon {prochaine}**{?prochaineTitre} : « {prochaineTitre} »{/prochaineTitre}.{?bloquee} Elle est réservée à **Expert** : tes 10 leçons gratuites sont faites.{/bloquee}{/termine}
- **Bouton connecté :** Reprendre mes leçons → /cours-dactylo-en-ligne
- **Suite :** Combien de leçons me reste-t-il ? | Où en est ma progression ?
- **Puce :** Quelle leçon faire ?

### Combien de leçons me reste-t-il ?
- **Mots-clés :** leçons restantes, combien de leçons il me reste, il me reste combien de leçons, combien de leçons avant la fin, quand j'aurai fini le cours, combien il me reste à faire
- **Perso :** élève
- **Réponse :** Il y a **66 leçons** en tout, dont 10 gratuites. Connecte-toi et je te dis combien il t'en reste !
- **Bouton :** Se connecter → /?auth=login
- **Réponse connecté :** {?termine}Il ne te reste **aucune leçon** : tu as tout terminé, bravo !{/termine}{!termine}Il te reste **{restantesTxt}** sur {leconsTotal}.{?bloquee} Pour la suite, il faut **Expert**.{/bloquee}{/termine}
- **Bouton connecté :** Reprendre mes leçons → /cours-dactylo-en-ligne
- **Puce :** Combien de leçons il me reste ?

### Quel est mon niveau ?
- **Mots-clés :** mon niveau, quel niveau je suis, mon rang, mon xp, mes points d'expérience, mon grade, combien de points pour le niveau suivant, passer au niveau suivant, niveau suivant
- **Perso :** élève
- **Réponse :** Dans KeyPace, tu gagnes de l'**expérience (XP)** en validant des leçons, des tests et des jeux, et tu montes de niveau. Connecte-toi pour voir le tien !
- **Bouton :** Se connecter → /?auth=login
- **Réponse connecté :** Tu es **niveau {niveau}**, rang **{rang}**, avec **{xp} XP**. Il te manque **{xpReste} XP** pour le niveau suivant.
- **Bouton connecté :** Voir mes progrès → /progres
- **Puce :** Quel est mon niveau ?

### Quelle est ma série de jours ?
- **Mots-clés :** ma série actuelle, ma série en cours, ma série est de combien, combien de jours d'affilée, mon nombre de jours d'affilée, quelle est ma série, ma série de jours actuelle
- **Perso :** élève
- **Réponse :** La **série**, ce sont les jours d'affilée où tu fais au moins un exercice. Connecte-toi et je te dis où tu en es !
- **Bouton :** Se connecter → /?auth=login
- **Réponse connecté :** {?serie}Tu es sur une **série de {serieTxt}** : continue demain pour ne pas la perdre !{/serie}{!serie}Tu n'as pas de série en cours : fais un exercice aujourd'hui et elle démarre.{/serie}
- **Puce :** Ma série de jours

### Je suis en Expert ou en gratuit ?
- **Mots-clés :** suis-je en expert, je suis en expert, je suis en gratuit, quel est mon abonnement, quel abonnement j'ai, mon abonnement est actif, mon plan, mon compte est expert, ai-je expert, est-ce que j'ai expert, quelle formule j'ai
- **Réponse :** Sans compte, tu es en mode visiteur. Avec un **compte gratuit**, tu as 10 leçons offertes ; **Expert** (4,99 €/mois) ouvre toutes les leçons et tous les modules. Connecte-toi et je te dis lequel est le tien !
- **Bouton :** Se connecter → /?auth=login
- **Réponse connecté :** {?prof}Ton compte est un compte **enseignant ou établissement**{?ecole} ({ecole}){/ecole}, pas un abonnement Expert individuel. Pour le prix et l'essai de 30 jours des écoles, demande-moi « Prix pour une école ».{/prof}{!prof}{?expert}Oui, tu es en **Expert** : toutes les leçons et tous les modules sont ouverts. Tu gères ton abonnement depuis ton espace compte (« Gérer mon abonnement »).{/expert}{!expert}Tu as un compte **gratuit** : 10 leçons offertes (tu en as fait {gratuites}), le test de vitesse et des jeux. **Expert** (4,99 €/mois) ouvre toutes les leçons et tous les modules.{/expert}{/prof}
- **Suite :** Comment je résilie mon abonnement ? | Qu'est-ce qu'il y a dans Expert ?
- **Puce :** Suis-je en Expert ?

### Combien de leçons gratuites me reste-t-il ?
- **Mots-clés :** leçons gratuites qui me restent, combien de leçons gratuites j'ai faites, il me reste combien de leçons gratuites, combien de leçons gratuites il me reste, mes leçons gratuites
- **Perso :** élève
- **Réponse :** Avec un compte gratuit, tu as **10 leçons offertes**. Connecte-toi et je te dis combien il t'en reste !
- **Bouton :** Se connecter → /?auth=login
- **Réponse connecté :** {?expert}Tu es en **Expert** : toutes les leçons sont ouvertes, il n'y a pas de limite.{/expert}{!expert}Tu as fait **{gratuites} des {gratuitesTotal} leçons gratuites**.{?gratuitesFinies} Pour la suite, il faut passer à **Expert** (4,99 €/mois).{/gratuitesFinies}{/expert}
- **Bouton connecté :** Reprendre mes leçons → /cours-dactylo-en-ligne
- **Puce :** Mes leçons gratuites

### Tu sais qui je suis ?
- **Mots-clés :** quel est mon pseudo, quel pseudo j'utilise, avec quel pseudo je suis connecté, tu sais qui je suis, tu me connais, tu me reconnais, comment je m'appelle, avec quel compte je suis connecté, qui suis-je, suis-je connecté
- **Réponse :** Pour l'instant, tu n'es pas connecté, donc je ne sais pas qui tu es. Connecte-toi et je te reconnaîtrai !
- **Bouton :** Se connecter → /?auth=login
- **Réponse connecté :** Tu es connecté avec le compte **{pseudo}**{?ecole}, rattaché à **{ecole}**{/ecole}. {?prof}C'est un compte enseignant ou établissement.{/prof}{!prof}{?expert}Ton abonnement **Expert** est actif.{/expert}{!expert}C'est un compte gratuit.{/expert}{/prof}
- **Puce :** Tu sais qui je suis ?
