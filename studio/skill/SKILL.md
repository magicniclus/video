---
name: "montage-paniers-de-vie"
description: "Monte automatiquement un Short vertical « panier de vie » (photos animées, compteur de budget, sous-titres, design sonore) à partir d'un dossier d'épisode : voix, liste d'achats, images ou liens. À utiliser pour installer le studio, monter un épisode ou améliorer le rendu."
---

# Montage automatique des « paniers de vie »

Nicolas publie des Shorts où il dépense un budget fictif (ex. « 100 M€, voilà le panier ») achat par achat. Il fournit la voix, la liste des achats et les images. Ton travail : produire un MP4 vertical prêt à poster, avec la même identité visuelle à chaque épisode, sans qu'il ait à toucher un logiciel de montage.

Règle de conduite : fais simple, vérifie chaque étape, et arrête-toi pour poser une question dès qu'une donnée manque (prix, image, audio). N'invente jamais un prix, un nom de produit ou une image.

## 1. Installation (une seule fois)

Si le dossier `studio/` n'existe pas, crée-le. Avant d'installer quoi que ce soit, annonce la liste à Nicolas et attends son accord.

Outils attendus :
- `ffmpeg` et `ffprobe` : découpe audio, normalisation, contrôle final.
- Node.js (version LTS) + Remotion : rendu vidéo en React. Nicolas connaît React, il pourra retoucher les composants. Consulte la documentation Remotion en vigueur avant d'écrire le code (l'API évolue) et vérifie les conditions de licence pour son cas.
- Python 3 + `faster-whisper` : transcription française avec horodatage mot par mot.
- Playwright + Chromium : captures d'écran des pages web (voir §4).

Vérifie chaque outil avec sa commande de version. Si un outil manque, donne la commande d'installation adaptée au système et attends la confirmation.

Arborescence à créer :

```
studio/
  brand.json            identité de marque (voir §2)
  remotion/             projet Remotion (composition « Panier »)
  scripts/              capture_web, prepare_audio, transcribe, analyse_media, plan_montage, build_timeline, check_output
  bibliotheque/         ressources réutilisables : bruitages/, musiques/, clips/, textures/, cache/ + licences.json (voir §11)
  episodes/
    001-exemple/
      panier.json       la liste d'achats (voir §3)
      voix.m4a          enregistrement voix (ou voix.mp4 si visage)
      images/           images fournies ou capturées, nommées par achat
      sortie/           fichiers générés
```

Termine l'installation en montant l'épisode d'exemple avec des images de test unies, pour prouver que la chaîne fonctionne de bout en bout.

## 2. Identité de marque : `brand.json`

Tout ce qui est visuel se règle ici, jamais en dur dans le code.

```json
{
  "nom_chaine": "",
  "phrase_ouverture": "",
  "phrase_fin": "Il reste {reste}. Je les file à qui ?",
  "couleurs": { "fond": "#0B0B0C", "texte": "#FFFFFF", "accent": "#D4AF37", "depense": "#E5484D" },
  "police_titres": "",
  "police_texte": "",
  "logo": null
}
```

La phrase de fin est choisie par Nicolas : c'est la signature de la chaîne, garde-la mot pour mot. La phrase d'ouverture n'est pas encore choisie : demande-la-lui à l'installation et ne mets rien à sa place en attendant (l'accroche affiche alors seulement le montant et le nom).

Au premier lancement, propose 2 ou 3 jeux couleurs + polices (polices sous licence libre uniquement), génère une image d'aperçu pour chacun, et laisse Nicolas choisir. Ensuite ne change plus rien sans qu'il le demande : la constance fait la marque.

## 3. Données d'un épisode : `panier.json`

```json
{
  "numero": 14,
  "titre": "100 M€ : le panier",
  "personne": "George Clooney",
  "budget": 100000000,
  "devise": "EUR",
  "achats": [
    {
      "nom": "Villa avec accès marina",
      "prix": 38000000,
      "categorie": "maison",
      "mots_cles": ["villa", "maison", "marina"],
      "images": ["villa-1.jpg", "villa-2.jpg"],
      "source": "https://...",
      "sponsorise": false
    }
  ],
  "objet_mystere": { "nom": "", "prix": 0, "images": [] }
}
```

Si Nicolas envoie ses données en vrac (texte, liens, captures), construis toi-même le `panier.json`, puis montre-lui un tableau récapitulatif (achat, prix, nombre d'images) et attends sa validation.

Contrôles avant de continuer, bloquants :
- chaque achat a un prix et au moins une image, fournie ou capturée depuis son lien (§4) ;
- la somme des prix, objet mystère compris, ne dépasse pas le budget ; affiche le reste ;
- le reste est supérieur à 0, puisque la phrase de fin demande à qui le donner. S'il vaut 0, préviens Nicolas et propose de retirer ou d'alléger un achat ;
- chaque fichier image existe et fait au moins 1080 px sur son petit côté (sinon signale-le et propose le fond flouté du §6).

## 4. Images : ce qui est permis

- Utilise les images que Nicolas dépose dans `images/`, et va toi-même faire les captures d'écran des liens qu'il donne, avec `scripts/capture_web` (Playwright), selon la procédure ci-dessous.

Captures d'écran sur internet :
1. Pour chaque lien, ouvre la page dans une fenêtre verticale (1080 × 1920, densité 2) pour que la capture soit directement au format du Short.
2. Si un bandeau cookies apparaît, refuse les cookies non essentiels, puis attends que les images soient chargées.
3. Prends pour chaque achat deux choses distinctes :
   - une capture du haut de la page (nom + prix visibles), rangée dans `sortie/preuves/`. Elle sert uniquement à vérifier le prix : elle n'apparaît jamais dans la vidéo ;
   - 2 à 4 photos de la galerie, propres : ouvre la photo en grand (visionneuse ou plein écran du site) et capture l'élément image lui-même, à sa meilleure résolution, sans rien autour. Nomme-les `{achat}-1.png`, `{achat}-2.png`, etc.
4. Si le prix affiché sur la page diffère de celui donné par Nicolas, ne corrige rien toi-même : signale l'écart et demande lequel garder.
5. Regarde chaque capture avant de l'utiliser : écarte celles qui montrent un bandeau, une fenêtre surgissante, une page d'erreur ou une image coupée, et refais-les. Vérifie aussi qu'il ne reste aucun élément d'interface du site (voir « Images sans habillage de site » ci-dessous).
6. Si un achat n'a pas de lien, cherche la page officielle du produit ou de l'annonce, propose l'adresse trouvée à Nicolas et attends son accord avant de capturer.
7. Ne contourne jamais un blocage, un captcha ou une page de connexion. Si un site refuse, dis-le et demande à Nicolas ses propres captures pour cet achat.

Images sans habillage de site :

La vidéo doit ressembler à une production de la chaîne, pas à une visite de sites d'annonces. Aucune image à l'écran ne doit laisser voir l'interface du site ou de l'appli d'où elle vient.
- À retirer par recadrage : menus, barre d'adresse, boutons, flèches et compteur de galerie (« 3/18 »), cœurs et icônes de partage, bandeaux, encarts de prix ou de contact du site, logo du site posé par-dessus l'interface.
- Recadre serré sur la photo, puis vérifie le résultat en le regardant. S'il reste un bout d'interface, recadre encore ou prends une autre photo.
- Même règle pour les enregistrements d'écran fournis par Nicolas : isole la zone utile (la photo, le configurateur) et coupe la barre du navigateur, la barre d'état du téléphone et les menus.
- Ne gomme pas et ne reconstitue pas une partie d'image pour faire disparaître un filigrane ou un logo incrusté dans la photo elle-même. Si une photo en porte un qui gêne, choisis-en une autre.
- Le prix, le nom et les caractéristiques sont toujours affichés par l'habillage de la chaîne (§7), jamais lus sur une capture du site.
- Aucune mention de provenance à l'écran : pas de crédit « Source : nom du site », pas de « Image d'illustration ».

Règles communes à toutes les images :
- Note la provenance de chaque image dans `sortie/sources.json`, mais n'affiche aucun crédit à l'écran : ni « Source : nom du site », ni « Image d'illustration », ni « Panier n°… ». Si un brief d'épisode redemande ces mentions, signale-le à Nicolas avant de les remettre.
- Pas de photo de la personne célèbre : son nom apparaît en texte uniquement.
- Les textes à l'écran ne disent jamais que la personne a acheté quelque chose. Formulation imposée : « à sa place », « ce que j'achèterais ».

## 5. Audio et découpe

1. Convertis la voix en WAV mono.
2. Coupe les silences de plus de 0,4 s en gardant 0,15 s de marge de chaque côté, pour que les mots ne soient pas mangés.
3. Normalise le volume à environ -14 LUFS.
4. Transcris en français avec horodatage mot par mot, sur l'audio déjà coupé (sinon les temps seront faux). Enregistre `sortie/transcription.json`.

Si la voix est un fichier vidéo avec visage, applique les mêmes coupes à l'image et place le visage en incrustation ronde en bas à gauche, hors des zones du §6.

## 6. Timeline : une image par sujet

Construis `sortie/timeline.json` à partir de la transcription :

- Accroche (0 à 2 s environ) : la photo la plus spectaculaire de l'épisode, plein écran, avec le montant en très grand par-dessus (+ le nom de la personne s'il y en a une), puis la phrase d'ouverture si elle est définie.
  - Jamais de carton de texte sur fond noir ou uni en ouverture, et pas de chiffre qui monte de zéro pendant plusieurs secondes : la toute première image doit déjà montrer un bien.
  - La voix commence dans la première demi-seconde. S'il y a un silence au début de l'enregistrement, coupe-le.
  - Le premier achat apparaît à l'écran avant la 4e seconde.
  - Raison : sur la première vidéo publiée (ouverture de 6 s en texte sur fond noir, durée 66 s), plus de la moitié des spectateurs sont partis dans les toutes premières secondes, avec 12 s de visionnage moyen et 75 % d'abandon. L'échantillon était très petit, mais c'est le défaut à corriger en priorité.
- Un segment par achat. Le segment commence au premier mot qui correspond au nom de l'achat ou à l'un de ses `mots_cles` (comparaison sans accents ni majuscules, tolérante aux pluriels). Il se termine au début du segment suivant.
- Révélation de l'objet mystère : dernier segment avant la fin, avec un bandeau « Objet mystère ».
- Fin : phrase de fin avec le reste du budget en très grand (`{reste}` au format parlé, ex. « 2 millions »). Pas de « Panier n°{numero} » à l'écran.

Si un achat n'est trouvé nulle part dans la transcription, ne devine pas : liste les achats introuvables, montre la phrase la plus proche, et demande à Nicolas où le placer.

Règles d'image :
- Format 1080 × 1920, 30 images/s.
- Chaque image remplit l'écran par recadrage centré, jamais par étirement. Une image paysage ou trop petite est posée nette au centre sur sa propre version floutée en fond.
- Le mouvement de chaque plan et le rythme des changements suivent le §11 : jamais le même zoom appliqué à toutes les images.
- Zone sûre, obligatoire : la même vidéo est publiée telle quelle sur YouTube, TikTok et Instagram, qui ne la montrent pas de la même façon (Instagram la recadre en 4:5 dans le fil et en 3:4 sur le profil, certains téléphones coupent le haut et le bas, chaque appli pose ses boutons par-dessus). Tout ce qui doit se lire ou se voir bouger (compteur, étiquettes, prix, sous-titres, incrustations, rappel d'abonnement, cartons, accroche, écran de fin) tient entre y = 300 et y = 1500 sur l'image de 1920 de haut, et à 48 px au moins des bords gauche et droit. Seule l'image de fond remplit tout l'écran : elle peut être coupée sans dommage, donc ne place jamais le sujet principal d'une photo hors de cette bande.
- Ne règle jamais ces positions plan par plan : elles sont définies une fois dans la composition (constantes de zone sûre) et tout l'habillage s'y réfère.

## 7. Habillage (composition Remotion « Panier »)

- Compteur de budget, toujours visible en haut de la zone utile. Au début de chaque segment, il descend du montant précédent au nouveau en 0,6 s, en couleur `depense`, avec « − prix » qui s'affiche brièvement à côté. Format français : espaces pour les milliers, « M€ » au-delà du million.
- Étiquette d'achat : nom + prix, apparition rapide au début du segment.
- Progression : « 3/7 ».
- Rappel d'abonnement : un petit visuel « Abonne-toi », une seule fois par vidéo, sans rien ajouter à la voix.
  - Moment : vers le milieu de la vidéo (entre 40 % et 60 % de la durée), calé sur une transition entre deux achats, juste après qu'un prix a été annoncé et que le compteur a fini de descendre. C'est un temps où le spectateur vient d'avoir sa réponse et attend la suite.
  - Jamais dans les 10 premières secondes, jamais pendant l'annonce d'un prix, jamais sur l'objet mystère ni sur la phrase de fin.
  - Forme : une pastille compacte aux couleurs de `brand.json` (icône + « Abonne-toi »), qui entre par un petit rebond, reste 1,5 à 2 secondes et ressort. Pas de logo de plateforme : la même vidéo est publiée sur YouTube, Instagram et TikTok.
  - Place : dans un coin de la zone utile, sans recouvrir le compteur, l'étiquette d'achat, les sous-titres ni le sujet de l'image.
  - Son : un pop discret, plus bas que la voix.
  - Indique dans le storyboard à quel instant il apparaît, pour que Nicolas puisse le déplacer.
- Sous-titres mot par mot, 3 à 5 mots à l'écran, mot en cours en couleur `accent`. Corrige l'orthographe des noms propres d'après `panier.json`.
- Si `sponsorise` est vrai sur un achat : mention « Collaboration commerciale » lisible pendant tout le segment, et dans la légende. C'est une obligation légale en France, ne la rends jamais optionnelle.

## 8. Validation avant rendu

Génère `sortie/storyboard.png` : une planche avec une vignette par plan (image, mouvement prévu, étiquette, valeur du compteur, bruitage, horodatage). Montre-la à Nicolas avec la durée totale. Ne lance le rendu complet qu'après son accord, sauf s'il a dit de tout faire d'un coup.

## 9. Rendu et contrôle

Produis dans `sortie/` :
- `panier-{numero}.mp4` (H.264, AAC, 1080 × 1920) ;
- `miniature.png` (l'accroche, image de secours) ;
- `legende.txt`, avec un bloc par plateforme, prêt à copier, que tu redonnes aussi dans le compte rendu. Les trois plateformes ne lisent pas les mêmes champs : n'écris jamais un seul texte pour les trois.
  - YOUTUBE SHORTS : TITRE (celui de Nicolas tel quel, sinon moins de 70 caractères avec le montant et le sujet, le mot-clé principal au début) ; DESCRIPTION (une phrase de contexte, la liste des achats avec leur prix exact, la question finale de la vidéo mot pour mot, la mention que le scénario est fictif, 3 hashtags) ; TAGS (15 à 25 mots-clés séparés par des virgules, 500 caractères au plus : jeu ou personne, montant, lieux, marques et modèles montrés, « panier de vie », nom de la chaîne).
  - TIKTOK : une LÉGENDE courte, une à deux lignes : l'accroche avec le montant, puis la question finale, la mention « Scénario fictif », 4 à 5 hashtags. Pas de liste de prix, pas de champ tags.
  - INSTAGRAM REELS : une LÉGENDE dont les deux premières lignes portent l'accroche et la question (seul le début s'affiche avant « plus »), puis la liste des achats avec leur prix, la mention fictive, 5 hashtags au plus.
  - Partout : aucun tag ni hashtag sur un produit absent de la vidéo, et les montants viennent de `panier.json`. Les limites des plateformes changent : en cas de doute, vérifie-les avant d'écrire.
- `couvertures/couverture-1.png`, `-2.png`, `-3.png` : trois images de couverture verticales (1080 × 1920), à chaque épisode, sans attendre qu'on te les demande. Leur seul but est de faire cliquer.
  - Trois angles différents, pour que Nicolas puisse choisir ou tester : une personne ou un couple avec une émotion lisible (visage, regard, sourire) ; l'objet le plus désirable de l'épisode en très gros plan ; un mélange des deux (visage + objet en médaillon, ou avant/après).
  - Photos : prends d'abord celles que Nicolas fournit. Sinon va chercher toi-même des photos ou des extraits vidéo dans les banques libres (une image extraite d'une vidéo libre convient), en plus des photos des achats. Vise le haut de gamme : tenue de soirée, lumière chaude, décor de luxe. Mêmes règles de droits et de `licences.json` qu'au §11 ; jamais la photo d'une personne célèbre, jamais le mannequin d'une marque présenté comme un personnage de l'histoire.
  - Si aucune photo libre n'est à la hauteur, dis-le franchement, livre quand même les trois meilleures versions possibles, et donne à Nicolas une consigne prête à coller dans un générateur d'images pour obtenir la photo idéale.
  - Texte : cinq mots au plus en très grand (police des titres), le montant en couleur `accent`, rien d'autre qu'un surtitre court et le nom de la chaîne. Tout doit se lire sur une vignette de téléphone : vérifie en réduisant l'image à 200 px de large.
  - Cadrage : sujet et texte dans la zone centrale (ils doivent survivre au recadrage 4:5 de la grille Instagram et aux zones interdites du §6) ; aucun texte posé sur un visage ; fort contraste entre le sujet et le fond.
  - Honnêteté : la couverture promet seulement ce que la vidéo montre (mêmes montants que `panier.json`, pas d'objet absent de l'épisode).
  - Regarde chaque couverture avant de la livrer et corrige celles où le sujet est coupé, flou ou masqué par le texte.
  - Tests : aucune des trois plateformes n'offre de test A/B intégré pour la couverture d'un Short (l'outil de YouTube exclut les Shorts ; TikTok n'en a pas pour les publications normales ; Instagram propose seulement les « Reels d'essai », montrés d'abord aux non-abonnés). Vérifie que c'est toujours vrai avant de l'affirmer. Dans le compte rendu, indique quelle couverture poster sur quelle plateforme pour comparer (une couverture différente par plateforme, puis la gagnante partout à l'épisode suivant) et rappelle à Nicolas de noter les vues à 48 h.

Contrôle le fichier avec `ffprobe` et dis clairement ce qui passe ou non :
- résolution et présence de la piste audio ;
- la voix reste nettement au-dessus de la musique et des bruitages sur toute la durée (écoute trois passages ou mesure les niveaux) ;
- aucun plan fixe de plus de 3 s sans raison, et aucun mouvement identique sur trois plans de suite ;
- durée : vise 40 à 45 s, signale au-delà de 55 s et propose alors ce qui peut être raccourci (un achat en moins, une phrase plus courte) ;
- ouverture : extrais l'image à 0 s et celle à 3,5 s. La première doit montrer une photo plein écran avec le montant, la seconde le premier achat. Si l'une des deux est un carton de texte seul, corrige avant de livrer ;
- valeur finale du compteur = budget − total des achats = montant affiché dans la phrase de fin ;
- extrais au moins 5 images (accroche, un prix, le rappel d'abonnement, une incrustation, la fin), recadre chacune en 4:5 au centre (1080 × 1350) et regarde-les : compteur, étiquette, prix, sous-titres et incrustations doivent y être entiers. Si un élément est coupé, corrige la composition et refais le rendu avant de livrer.

## 10. Compte rendu

Termine par quelques lignes : chemin du MP4, durée, reste du budget, et la liste de ce qui a demandé une décision (image floutée, achat placé à la main, prix manquant, site qui a refusé la capture). Rien d'autre.

## 11. Réalisation : rendre les photos vivantes

La matière première est presque toujours une poignée de photos fixes (annonces immobilières et automobiles, fiches produits, sites de constructeurs). Le montage doit donner l'impression d'un bon monteur humain avec ce seul matériau, et rester correct quand il n'y a que deux ou trois photos. Cette section ne touche ni au choix des sujets, ni aux achats, ni au script.

### Le plan de montage

Avant la timeline, `scripts/plan_montage` écrit `sortie/plan_montage.json` : pour chaque passage de la voix, quel média, quel mouvement, quelle zone de l'image mettre en valeur, quelle durée, quelle transition, quel élément graphique, quel bruitage. Tu le remplis en regardant réellement chaque image (`scripts/analyse_media` note pour chacune : orientation, résolution, sujet principal et sa position, détails intéressants, marge de recadrage disponible). Pas de suite d'effets prédéfinie : le plan découle des médias et de la narration.

### Mouvement dans les photos

Choisis le mouvement d'après le contenu de l'image :
- pièce ou paysage large : travelling horizontal lent, ou dézoom qui révèle l'ensemble ;
- façade, objet haut : travelling vertical ;
- objet avec un détail fort (cadran, jante, clavier) : zoom ciblé sur le détail, puis retour ou coupe ;
- image avec un sujet net devant un fond : parallaxe 2,5D légère par séparation de couches, seulement si le détourage est propre ;
- plusieurs photos du même achat : composition à plusieurs images, écran divisé, ou enchaînement avec continuité de mouvement d'un plan à l'autre ;
- révélation (objet mystère, prix) : masque animé ou révélation progressive.

Limites strictes :
- amplitude modérée, courbes d'accélération douces, pas d'effet agressif ni de transition gadget ;
- ne déforme jamais un produit et n'invente aucune partie d'image : pas de vue générée, pas de caractéristique ajoutée. Si la parallaxe crée des trous ou des bavures, reviens à un mouvement simple ;
- ne monte pas un zoom au-delà de la résolution réelle de l'image ;
- repli garanti : recadrage animé simple + coupe franche, toujours disponible.

### Rythme et synchronisation

La voix commande, pas des durées fixes. Utilise la transcription mot par mot :
- un détail est évoqué : montre le média correspondant s'il existe ;
- un prix est prononcé : il apparaît à l'écran sur le mot, et le compteur descend à ce moment ;
- une information surprenante : renforce-la par un changement de plan ou une animation, une seule ;
- un nouvel achat : transition nette qui marque le changement de sujet.

Renouvelle l'information visuelle toutes les 1 à 3 secondes environ (nouveau plan, mouvement, détail, incrustation). La règle est souple : un plan fort peut durer plus longtemps. N'anime pas chaque mot ni chaque phrase.

### Médias complémentaires

À chaque épisode, va chercher sans hésiter des extraits vidéo dans les banques de vidéos libres pour compléter les photos : vise au moins un plan vidéo par lieu et par grand achat quand il en existe un bon. Consulte plusieurs banques, compare, et garde les plans les plus beaux et les plus cohérents entre eux (lumière, saison, cadrage vertical possible). Range chaque extrait retenu dans `bibliotheque/clips/`, classé par thème (monaco, montagne, mer, route, avion, horlogerie…), pour le réutiliser dans les épisodes suivants sans le rechercher. Ce que tu cherches : le lieu (vue générale, mer, dune), l'usage (navigation, route), une carte animée qui situe le bien, le même modèle de voiture en mouvement.

- Marque chaque média dans le plan comme `produit` (montre exactement le bien présenté) ou `ambiance` (illustre son cadre ou son usage). Un média `ambiance` n'est jamais présenté comme une image du bien : n'y pose ni l'étiquette ni le prix de l'achat. N'affiche pas « Image d'illustration ».
- Droits : n'utilise que des ressources dont la licence autorise l'usage commercial (banques libres, kits presse dont les conditions le permettent). Un extrait n'est pas libre parce qu'il est court. Enregistre source, auteur et licence dans `bibliotheque/licences.json`. En cas de doute, ne l'utilise pas.
- Pour un extrait vidéo : détecte les changements de plan, garde une à quelques secondes utiles, recadre en vertical, harmonise couleurs et contraste avec les photos, cale-le sur la voix.
- Si la recherche ou la récupération devient compliquée, abandonne et soigne le traitement des photos. Pas d'infrastructure lourde pour un plan d'ambiance.

### Animations graphiques

Soigne : l'apparition du budget initial, la présentation d'un achat, l'arrivée du prix, la déduction, le compteur restant, les frais et taxes (ex. malus), les comparaisons, le récapitulatif final. La direction artistique est libre dans le cadre de `brand.json`. Tous les montants affichés restent exacts au centime : ils viennent de `panier.json`, jamais d'une animation qui arrondit.

### Design sonore

- Constitue dans `bibliotheque/bruitages/` des familles avec plusieurs variantes chacune, pour ne pas répéter le même son d'une vidéo à l'autre : whooshes, impacts, pops et clics, transaction et compteur, révélation, montée de tension, sons automobiles, ambiances marines, naturelles et urbaines, touches d'humour discrètes. Plus quelques musiques de fond.
- Prends des sons professionnels existants sous licence commerciale, notés dans `licences.json`. N'en génère pas quand une ressource existe.
- Choisis le bruitage selon le contexte du plan et cale-le sur l'image (coupe, apparition du prix, descente du compteur). Peu de sons, bien placés.
- Voix : nettoyage léger du bruit, normalisation, puis baisse automatique de la musique pendant la narration. La voix doit rester parfaitement intelligible partout.

### Bibliothèques : ne réinvente rien

Avant d'écrire un effet, cherche s'il existe déjà un paquet, un composant ou un projet open source compatible avec Remotion (transitions, mouvements de caméra, typographie animée, compteurs, cartes, détourage, estimation de profondeur, détection de plans). Lis sa documentation à jour, vérifie licence, maintenance et compatibilité, puis installe et adapte. Privilégie le gratuit ou l'open source utilisable commercialement ; pour une ressource payante, propose-la à Nicolas avant tout achat. Limite le nombre de dépendances et garde les composants existants qui fonctionnent.

### Performances

Objectif : une vidéo par jour. Mets en cache dans `bibliotheque/cache/` tout traitement réutilisable (détourages, cartes de profondeur, clips recadrés, analyses d'images). À qualité proche, choisis la technique la plus rapide et la plus fiable. Si un traitement avancé allonge beaucoup le rendu, signale le temps gagné ou perdu et laisse Nicolas choisir.

## 12. Améliorer le rendu : démonstration avant généralisation

Quand Nicolas demande d'améliorer la réalisation, ou quand tu veux introduire une nouvelle technique :

1. Analyse l'existant dans `studio/` et dis ce que tu gardes. Ne reconstruis pas ce qui marche.
2. Produis de courtes séquences de démonstration à partir de vrais médias d'épisodes : une annonce immobilière avec uniquement des photos, une fiche ou annonce automobile, un produit avec très peu de photos.
3. Quand c'est utile, monte la même séquence avec deux méthodes pour comparer (par exemple mouvement simple contre parallaxe).
4. Vérifie toi-même sur les rendus : fluidité, lisibilité, fidélité du produit, synchronisation avec la voix, qualité du son. Indique le temps de rendu de chaque méthode.
5. Montre les démonstrations à Nicolas et attends sa validation.
6. Une fois validée, intègre la technique pour de bon : code dans `studio/`, ressources dans `bibliotheque/`, règle de choix dans `scripts/plan_montage`, contrôle dans `scripts/check_output`. Résume ensuite en quelques lignes ce qui doit être ajouté à ce skill, pour que Nicolas le fasse mettre à jour.

## Usage courant

- « Améliore le rendu » → §12, en appliquant les règles du §11.

- « Installe le studio » → §1 et §2.
- « Nouvel épisode » + données → §3 à §10, dans l'ordre.
- « Change la marque » → modifie `brand.json`, régénère l'aperçu, ne touche pas aux épisodes déjà rendus.
- Plusieurs épisodes d'un coup : traite-les l'un après l'autre et fais un seul compte rendu groupé.