---
name: "montage-paniers-de-vie"
description: "Monte automatiquement un Short vertical « panier de vie » (photos animées, compteur de budget, sous-titres, design sonore) à partir d'un dossier d'épisode : script ou voix, liste d'achats, images ou liens. Prépare aussi le texte pour ElevenLabs et 3 miniatures. À utiliser pour installer le studio, monter un épisode ou améliorer le rendu."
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
- Le crédit « Source : nom du site » reste, en petit, dans la typographie de la chaîne.

Règles communes à toutes les images :
- Note la provenance de chaque image dans `sortie/sources.json` et affiche un petit crédit « Source : nom du site » en bas du segment.
- Pas de photo de la personne célèbre : son nom apparaît en texte uniquement.
- Les textes à l'écran ne disent jamais que la personne a acheté quelque chose. Formulation imposée : « à sa place », « ce que j'achèterais ».

## 5. Audio et découpe

### Texte pour ElevenLabs (quand Nicolas donne un script sans fichier audio)

Nicolas génère souvent sa voix avec ElevenLabs. Dès qu'un épisode arrive avec un script mais sans audio, produis d'abord le texte à coller dans ElevenLabs, avant toute capture ou montage :

1. Pars du script validé, sans en changer le sens ni l'ordre.
2. Écris tous les nombres en toutes lettres, en français, sous la forme exacte où ils doivent être prononcés (« six cent cinquante mille », « quatre virgule sept millions »). Si le script arrondit un prix à l'oral, garde l'arrondi : le montant exact reste à l'écran.
3. Développe les symboles et abréviations : « M€ » devient « millions d'euros », « m² » devient « mètres carrés », « SV » devient « S V ».
4. Écris en phonétique française les noms que la synthèse prononce mal (ex. « Schiaparelli » devient « Skiaparelli »). Tiens la liste dans `studio/prononciations.json` et réutilise-la d'un épisode à l'autre.
5. Une phrase par ligne, une ligne vide entre deux achats pour marquer la pause. Aucun titre, aucune indication de mise en scène, rien qui ne doive être lu.
6. Enregistre le résultat dans `sortie/voix_elevenlabs.txt` et affiche-le aussi dans ta réponse, dans un bloc prêt à copier.
7. Indique la durée estimée à la lecture, puis attends le fichier audio. Pendant ce temps, tu peux avancer les captures et le récapitulatif des prix, mais pas la timeline.

Quand l'audio arrive, transcris-le et compare avec ce texte : signale tout mot mal prononcé ou manquant, et ajoute la correction à `prononciations.json` pour la prochaine fois. Les sous-titres affichent l'orthographe normale (chiffres, vrais noms de marque), jamais la version phonétique.

### Traitement de la voix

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
- Fin : phrase de fin avec le reste du budget en très grand (`{reste}` au format parlé, ex. « 2 millions ») + « Panier n°{numero} ».

Si un achat n'est trouvé nulle part dans la transcription, ne devine pas : liste les achats introuvables, montre la phrase la plus proche, et demande à Nicolas où le placer.

Règles d'image :
- Format 1080 × 1920, 30 images/s.
- Chaque image remplit l'écran par recadrage centré, jamais par étirement. Une image paysage ou trop petite est posée nette au centre sur sa propre version floutée en fond.
- Le mouvement de chaque plan et le rythme des changements suivent le §11 : jamais le même zoom appliqué à toutes les images.
- Zones interdites pour tout texte : les 12 % du haut et les 22 % du bas, occupés par l'interface des applications.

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
- 3 miniatures au format 1080 × 1920, une par type d'accroche, pour que Nicolas choisisse : `miniature-chiffre.png` (le montant en très grand sur la photo la plus forte), `miniature-question.png` (une question courte posée au spectateur) et `miniature-surprise.png` (l'achat inattendu, sans donner son prix). Chacune utilise une photo différente de l'épisode, plein cadre, avec 5 mots au plus, lisibles en petit dans une grille de profil, placés hors des zones interdites du §6. Garde l'essentiel (texte et sujet) dans le carré central, car les grilles de profil recadrent la miniature. Montre les trois côte à côte dans `sortie/miniatures.png` et dis laquelle tu recommandes, en une phrase. La vidéo reste la même sur tous les réseaux : seule la miniature change. Note la miniature retenue dans `studio/suivi.csv`. Tout texte de la miniature doit être exact par rapport à `panier.json` : même montant, même nom de jeu ou d'événement (ne pas écrire « Loto » pour un gain à l'EuroMillions) ;
- `legende.txt` : un titre court, une description de deux lignes qui reprend la question finale (à qui filer le reste) et demande le montant ou la personne du prochain panier, quelques hashtags.

Contrôle le fichier avec `ffprobe` et dis clairement ce qui passe ou non :
- résolution et présence de la piste audio ;
- la voix reste nettement au-dessus de la musique et des bruitages sur toute la durée (écoute trois passages ou mesure les niveaux) ;
- aucun plan fixe de plus de 3 s sans raison, et aucun mouvement identique sur trois plans de suite ;
- durée : vise 40 à 45 s, signale au-delà de 55 s et propose alors ce qui peut être raccourci (un achat en moins, une phrase plus courte) ;
- ouverture : extrais l'image à 0 s et celle à 3,5 s. La première doit montrer une photo plein écran avec le montant, la seconde le premier achat. Si l'une des deux est un carton de texte seul, corrige avant de livrer ;
- valeur finale du compteur = budget − total des achats = montant affiché dans la phrase de fin ;
- extrais 3 images (début, milieu, fin) et regarde-les pour vérifier qu'aucun texte ne déborde ou ne tombe en zone interdite.

## 10. Compte rendu

Termine par quelques lignes : chemin du MP4, durée, reste du budget, et la liste de ce qui a demandé une décision (image floutée, achat placé à la main, prix manquant, site qui a refusé la capture). Rien d'autre.

## Performance : retenir le spectateur et le faire réagir

Ces règles s'appliquent à toutes les vidéos. En cas de contradiction avec une durée ou un cadrage indiqués ailleurs dans ce skill, c'est cette section qui prévaut. Elles viennent des premières statistiques de la chaîne : une ouverture en texte sur fond noir et une vidéo de 66 s ont donné 12 s de visionnage moyen, 75 % d'abandon et aucune interaction.

### Avant de monter : relire le script

À la réception du texte de la voix, vérifie-le et signale à Nicolas ce qui dépasse, sans rien réécrire toi-même :
- durée estimée : 30 à 40 s. Au-delà, propose précisément quoi couper (un achat, une phrase de description) ;
- 5 achats au plus, surprise comprise. Une seule précision par achat ;
- la première phrase pose un enjeu (un montant, une question ou une surprise), pas une date ni une formule d'introduction. La date et le fait réel s'affichent en petit à l'écran ;
- une promesse est faite dans les 4 premières secondes (l'achat inattendu, le choix surprenant). S'il n'y en a pas, dis-le.

### Pendant le montage

- Ouverture : règles du §6 (photo forte plein écran dès la première image, voix immédiate, premier achat avant la 4e seconde).
- Promesse : montre un aperçu flouté ou recadré de l'objet promis pendant l'annonce, puis tiens la promesse vers les deux tiers de la vidéo, pas à la dernière seconde.
- Plein écran : chaque photo remplit tout le cadre 1080 × 1920. Les zones interdites du §6 ne concernent que le texte, jamais les images. Pas de bande centrale ni de zone noire.
- Rythme : un nouvel élément visuel toutes les 1 à 2 secondes (plan, détail, incrustation). Le prix apparaît en même temps que l'image de l'achat.
- Prix : la voix peut arrondir (« 650 000 », « 4,7 millions »), l'écran affiche toujours le montant exact de `panier.json`, et le compteur calcule avec l'exact.
- Progression : « 2/5 » visible, pour que la fin paraisse proche.
- Ordre : si Nicolas n'a rien imposé, suggère de finir par l'achat le plus cher ou le plus surprenant, et d'éviter deux achats de même catégorie à la suite.
- Question au milieu : entre 40 % et 60 % de la durée, affiche 2 secondes une question courte dans le style de la chaîne (« Tu aurais pris quoi ? »). Elle ne tombe ni sur un prix, ni en même temps que la pastille « Abonne-toi » : laisse au moins 5 secondes entre les deux, quitte à placer la pastille un peu après 60 %.
- Fin : total ou reste, puis la question finale. Coupe tout silence ou écran vide après le dernier mot. La dernière image doit pouvoir s'enchaîner avec la première, pour que la vidéo reparte en boucle sans rupture.

### Cinq leviers à proposer à chaque épisode

Avant la timeline, propose à Nicolas lesquels de ces leviers conviennent à l'épisode, en une ligne chacun. Il valide ou refuse. Aucun ne doit allonger la vidéo au-delà de 40 s. Note les leviers utilisés dans `studio/suivi.csv` (colonne `leviers`) pour pouvoir mesurer leur effet.

1. Le duel. Sur un achat, montre pendant 1 à 1,5 s les deux options côte à côte (écran divisé, les deux prix exacts), puis l'option non choisie se grise et celle retenue passe en plein écran. Le spectateur qui aurait pris l'autre a une raison de commenter. Il faut deux options réelles, avec un prix et une source chacune : si Nicolas n'en a donné qu'une, demande-lui la seconde, n'en invente pas. Le duel remplace la question du milieu (affiche « Toi, laquelle ? » sur l'écran divisé).
2. Le repère d'échelle. Sur l'achat le plus cher, affiche 1,5 s une conversion qui parle à tout le monde (« = 312 ans de SMIC », « = 9 000 pleins d'essence »). La valeur de référence vient d'une source officielle que tu vas lire toi-même et que tu ranges dans `studio/reperes.json` avec sa date et son adresse. Le calcul est fait par script, arrondi vers le bas, et la source s'affiche en petit. Sans source fiable, pas de repère.
3. Le ticket de caisse éclair. Juste avant la phrase de fin, affiche pendant 0,7 à 1 s un ticket de caisse complet dans le style de la chaîne : toutes les lignes, tous les prix exacts, le total. Trop rapide pour être lu d'une traite : celui qui veut le détail met en pause ou revoit la vidéo. Les montants du ticket sont ceux de `panier.json`, vérifiés par `check_output`.
4. La réponse à un commentaire. Si Nicolas te donne un vrai commentaire reçu (texte + pseudo), ouvre la vidéo avec ce commentaire dans une bulle au style de la chaîne, posée sur la photo d'ouverture pendant 1,5 s, et construis l'accroche dessus. Jamais de commentaire inventé ni modifié. Écris aussi `sortie/commentaire_epingle.txt` : une question à laquelle on répond en un mot, à épingler sous la vidéo, et qui sert de sujet à un prochain épisode.
5. La relance au point de décrochage. Lis dans `studio/suivi.csv` la durée moyenne de visionnage des épisodes précédents. Une seconde avant ce moment, place l'élément le plus fort disponible : l'aperçu de la surprise, le duel ou le prix le plus élevé. Indique dans le storyboard où tombe la relance et sur quelle mesure elle s'appuie. Sans mesure, place-la à 8 s.

### Après le montage : suivre ce qui marche

- Classe l'ouverture de chaque épisode dans un type : `chiffre` (« 141 millions sur mon compte »), `question` (« Tu gagnes 141 millions, tu commences par quoi ? ») ou `surprise` (« mon dernier achat coûte 2,50 € »). Indique-le dans le compte rendu.
- Tiens `studio/suivi.csv`, une ligne par épisode : numéro, date, titre, type d'accroche, miniature retenue, leviers, durée, nombre d'achats, puis des colonnes que Nicolas remplit par réseau (spectateurs, part qui continue de regarder ou taux d'abandon, durée moyenne, abonnés gagnés).
- Quand Nicolas te donne des statistiques, ajoute-les au fichier. À partir de 3 épisodes par type d'accroche, dis lequel retient le mieux, en rappelant le nombre de spectateurs sur lequel repose la comparaison. Ne conclus pas sur moins de quelques centaines de spectateurs par type : dis alors que c'est encore trop tôt.
- Si un même défaut revient sur plusieurs épisodes (chute dans les premières secondes, décrochage à un moment précis), propose une correction du montage et, après validation, résume ce qui doit être ajouté à ce skill.

### Légende

Première ligne = le sujet en clair (montant + événement). Puis la question posée au spectateur, et 3 à 5 hashtags précis liés au sujet.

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

- Marque chaque média dans le plan comme `produit` (montre exactement le bien présenté) ou `ambiance` (illustre son cadre ou son usage). Un média `ambiance` n'est jamais présenté comme une image du bien : n'y pose ni l'étiquette ni le prix de l'achat, et affiche « Image d'illustration ».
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

## 13. Règles de Nicolas : décisions, sources, miniatures, voix, publication

Ces règles viennent des retours de Nicolas et priment sur les passages plus anciens de ce skill qui disent d'attendre son choix.

### Décider sans demander
- Ne pose pas de question de choix (miniature, levier, option de montage, ordre, formulation) : l'objectif est de faire le buzz. Choisis la meilleure option et signale ton choix en une ligne. Seules exceptions : un prix introuvable, ou une action risquée ou irréversible.
- Le storyboard reste montré avant le rendu, mais sans liste d'options à trancher.

### Prix et sources
- N'invente aucun prix. Si un prix n'est pas publié, prends l'estimation la plus haute d'une source sérieuse quand le brief le permet, marque-le `approx: true` dans `panier.json` (affiché « ≈ » à l'écran, sur le ticket et sur le compteur) et note la source dans `sourcing.md`. Sinon, remplace l'achat par un équivalent au prix publié et dis-le en une ligne.
- Conversion de devise : taux BCE du jour noté dans `reperes.json`, montant converti affiché avec « ≈ ».
- Ne contourne aucun blocage de site (captcha, connexion, refus) et n'usurpe jamais l'identité d'un navigateur. Passe par une autre source.

### Mentions à l'écran
- Par défaut, aucune mention « Source : … », « Image d'illustration » ni « Panier n° ». Si un brief les redemande, remets-les et signale-le en une ligne.

### Habillage
- L'étiquette nom + prix ne s'anime qu'une fois par achat, même si l'achat a plusieurs plans.
- Tout texte dans la zone sûre y = 300 à 1500 ; photos toujours plein écran.

### Miniatures
- Sobres et élégantes : photo plein cadre, surtitre jaune #FFD60A espacé, gros titre Anton blanc, filet jaune, une seule touche de rouge #FF3B30. Toujours trois propositions ; Nicolas choisit, sinon prends la plus forte.

### Voix ElevenLabs
- Si Nicolas donne un script sans audio, génère toi-même la voix par l'API (la clé est enregistrée dans l'environnement) : voix Hugo `6DEjyaHWnTHsvXM5Byys`, modèle `eleven_v4`, `language_code: fr`, stabilité 0.5, similarité 0.75, speed 0.9, format `mp3_44100_128`.

### Publication YouTube via Upload-Post
- Publie toi-même sur YouTube par l'API Upload-Post (`POST https://api.upload-post.com/api/upload`). La clé est enregistrée dans l'environnement : ne l'écris jamais dans un fichier ni dans le chat.
- Date : toujours deux jours après la livraison de la vidéo, à 12:00, heure de Paris. Envoie la vidéo tout de suite sur YouTube, privée, avec `youtube_publish_at` (heure UTC, RFC3339) : elle apparaît alors dans YouTube Studio comme « Programmée ». N'utilise pas `scheduled_date`, qui garde la vidéo chez Upload-Post jusqu'à l'heure dite : Nicolas ne la voit nulle part avant.
- Avant de programmer, fais valider la vidéo à Nicolas. La programmation part ensuite automatiquement, au plus tard deux jours avant la date de mise en ligne.
- Remplis tous les champs : titre (100 caractères au plus) et description repris de `legende.txt` ; `tags` ; `categoryId` « 24 » (Divertissement) ; `privacyStatus` « public » ; `selfDeclaredMadeForKids` false ; `containsSyntheticMedia` true si la voix est générée ; `defaultLanguage` et `defaultAudioLanguage` « fr » ; miniature retenue dans `thumbnail` ; commentaire épinglé de l'épisode à rappeler à Nicolas (YouTube refuse les commentaires sur une vidéo encore privée). Tags : un `tags[]` par tag.
- Vérifie la réponse (programmation acceptée, date) et note la date de mise en ligne dans `suivi.csv`.

### Durées d'affichage minimales (contrôle bloquant)
Retour de Nicolas sur l'ép. 10 : une carte « La 3e ? » visible 0,6 s et un choix à trois villas expédié en 0,9 s, entré depuis le noir, suivi d'une étiquette qui ressurgissait à moitié hors cadre. Aucun élément ne doit « apparaître pour rien ».
- Un aperçu (carte floutée « La 3e ? ») dure au moins 1,5 s et tient entièrement dans son plan : un changement de photo ne doit jamais le couper. Place-le sur un plan d'au moins 2 s.
- Un écran de choix (trio, duel, versus) reste lisible au moins 1,5 s avant que les options se grisent, et le bien retenu reste au moins 1 s en plein écran avant la fin. Si la voix enchaîne trop vite, insère un silence dans `voix.wav` (1 à 1,2 s avant la décision, 0,6 à 0,8 s après) plutôt que de raccourcir l'écran.
- Aucun plan de moins de 0,6 s, sauf les flashs de rappel « 1 / 2 / 3 ».
- Pas d'entrée depuis le noir : une scène (trio, duel, versus) apparaît déjà pleine, avec un léger mouvement seulement.
- L'étiquette d'un bien n'entre qu'une seule fois dans toute la vidéo : quand le bien revient (après un trio par exemple), elle est déjà en place.
- `build_timeline.py` refuse la timeline si l'une de ces règles est violée (« Affichage refusé »). Ne contourne pas le refus : corrige le plan ou la voix.
- Avant de livrer, extrais les images à 10 ou 15 par seconde autour de chaque aperçu, de chaque écran de choix et de chaque transition vers la fin, et regarde-les : le storyboard à une image par plan ne montre pas ces défauts.

## Usage courant

- « Améliore le rendu » → §12, en appliquant les règles du §11.

- « Installe le studio » → §1 et §2.
- « Nouvel épisode » + données → §3 à §10, dans l'ordre, en appliquant la section « Performance ». S'il y a un script mais pas d'audio, commence par le texte pour ElevenLabs (§5).
- « Donne-moi le texte pour ElevenLabs » + script → §5, première partie seulement.
- « Refais les miniatures » → §9, les 3 miniatures seulement, sans relancer le rendu.
- « Change la marque » → modifie `brand.json`, régénère l'aperçu, ne touche pas aux épisodes déjà rendus.
- « Publie » / vidéo validée → §13, publication Upload-Post à J+2, 12:00.
- Plusieurs épisodes d'un coup : traite-les l'un après l'autre et fais un seul compte rendu groupé.
### Format de pixels du MP4 (barre verte)
Le rendu doit sortir en `yuv420p`, plage vidéo standard, `bt709` (`Config.setPixelFormat('yuv420p')` et `Config.setColorSpace('bt709')` dans `remotion.config.js`). Un MP4 en `yuvj420p` plage complète a affiché une barre verte en haut chez Nicolas (ép. 9), invisible à l'analyse des images. Vérifie avec `ffprobe -show_entries stream=pix_fmt,color_range,color_space` avant toute publication ; sinon réencode avec ffmpeg (`scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p`, `-colorspace bt709 -color_range tv`).
