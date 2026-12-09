# Épisode 009 : sourcing (relevés du 9 décembre 2026)

Base réelle : EuroMillions du 10 novembre 2026, gain de 141 899 445 €. Mon père est couvreur : tout tourne autour du toit et de la hauteur.

| # | Achat | Prix retenu | Source | Vérifié le |
|---|---|---|---|---|
| 1 | Penthouse rooftop, Paris 8e (Élysée/Matignon), 292 m², rooftop 145 m² avec piscine | **15 000 000 €** | https://www.bienici.com/annonce/apimo-86616158 | 09/12/2026 |
| 2 | Château près de Verdun (55), façades et toitures inscrites aux Monuments historiques | **3 800 000 €** | https://proprietes.lefigaro.fr/annonces/chateau-meuse-lorraine-france/111074327/ | 09/12/2026 |
| 3 | Land Rover Defender 130 X-Dynamic SE, D350 diesel MHEV, 8 places | **105 400 €** | https://www.landrover.fr/lr/fr_fr/l663_k27/4d856/a-130/ipr/personalise/model/ | 09/12/2026 |
| 4 | Hélicoptère Airbus H130 (2020, 630 h, intérieur VIP) | **3 300 000 €** | https://helitrader.com/listings/helicopters/airbus/h130/airbus-h130-37/ | 09/12/2026 |
| Duel | Penthouse Passy, Paris 16e, 296 m², terrasse 450 m², vue tour Eiffel (non retenu) | 9 950 000 € | https://www.french-property.com/fr/bien-a-vendre/3772-Allbnsubbpb6uzbc | 09/12/2026 |

**Total : 22 205 400 €. Reste : 119 694 045 €** (≈ 119,7 millions à l'oral).

## 1. Penthouse rooftop, Paris 8e

- Bien'ici (fiche JSON de l'annonce, copie dans `sortie/preuves/rooftop-bienici.json`) : « Paris VIIIe - Elysée/Matignon - Penthouse avec terrasses et vues panoramiques sur Paris », prix 15000000, surface 292, piscine oui, `onTheMarket: true`, modifiée le 12/11/2026 (« 2026-11-12T23:16:21Z »).
- Texte : « penthouse de 292 m² Carrez (dont un studio séparé de 40 m²) avec 163 m² de terrasses […] au dernier étage, un rooftop de 145 m² végétalisé doté d'une piscine ».
- Toujours en ligne : oui. Photos de l'agence Daniel Féau (filigrane discret).

## 2. Château aux toitures inscrites, près de Verdun

- Figaro Propriétés, annonce BARNES Propriétés & Châteaux (Nathalie Monjardet, BARNES Nancy Vosges). Réf. annonceur 87613892, réf. Figaro 111074327. Copie : `sortie/preuves/chateau-figaro.html`.
- Titre de page : « Vente Château Verdun | 1 313 m² | 3 800 000 € ».
- Statut monument historique, mot pour mot : « Façades, toitures et parc inscrits » ; texte : « Ses façades et toitures, sa terrasse, sa grille et son parc sont inscrits au titre des Monuments historiques. » **C'est une inscription, pas un classement** : à l'écran et à la voix, « toitures inscrites monument historique », pas « château classé ».
- Toitures : « hautes toitures d'ardoise, rythmées de tourelles et de lucarnes richement sculptées ». Parc de 14 ha au bord de la Meuse, 25 chambres, chapelle du XVIIIe, spa. Exploité en hôtel, vendu avec murs, fonds et mobilier.
- En ligne, sans mention vendu ou sous compromis. Le nom du château n'est pas donné : on ne le cite pas.
- Photos : filigrane Barnes au centre ; cadrages verticaux pris sur les tours et les toits, à côté du filigrane (rien n'est gommé).
- Annonces de secours (en ligne le 9/12) : château hôtel de Curzay-sur-Vonne, Sotheby's réf. PP3-1575, 7 900 000 €, « listed as a Historic Monument » (ISMH), sans mention des toitures ; château du XVe près de Saint-Émilion, Sotheby's réf. BO1-959, 4 650 000 €, ISMH.
- Non lisibles (refus 403, non contournés) : barnes-international.com, bellesdemeures.com.

## 3. Land Rover Defender 130

- Page officielle https://www.landrover.fr/defender/ : « DEFENDER 130 […] À partir de 105 400 € ».
- Configurateur officiel (capture `sortie/preuves/defender-configurateur.png`) : « Defender X-Dynamic SE, Defender 130 D350 diesel MHEV, 105 400 € Prix total », « Prix de base conseillé 105 400 € ». Version retenue : X-Dynamic SE D350, 8 places, la plus utile pour des chantiers, au prix exact de 105 400 €.
- Photos : site officiel landrover.fr (Defender 130, millésimes 2026 et 2027).

## 4. Hélicoptère Airbus H130

- Airbus ne publie pas de prix ; les annonces européennes sont « Contact seller for price ».
- Prix publié retenu : HeliTrader, annonce HT27927, « Airbus H130 […] € (EUR) 3,300,000 », année 2020, 630 heures, configuration VIP, Nouvelle-Zélande, « available from October 2026 », mise à jour le 9 novembre 2026. Copie : `sortie/preuves/helico-helitrader.html`.
- Photos : galerie de l'annonce (livrée vert chêne, intérieur cuir).
- GlobalAir et AvPay refusent les accès automatisés (403) : non contourné. À titre indicatif, BJT Online donne 3,3 M$ pour un H130 neuf.
- Le centre de formation au travail en hauteur n'est pas retenu : aucun prix public trouvé.

## Duel : penthouse Passy, Paris 16e

- French Property, annonce Akoun Propriétés, réf. 3772-Allbnsubbpb6uzbc : « Dernier Etage Avec Terrasse Exceptionnelle Et Vues », 9 950 000 €, « penthouse de 296 m2 habitables donnant de plain pied sur une terrasse exceptionnelle de 450 m2. Il bénéficie de vues sur la seine et la Tour Eiffel ».
- **Écart avec le brief** : l'annonce indique une terrasse de **450 m²**, pas 409 m². On affiche 450 m².

## Écarts avec le brief

- Le château est **inscrit**, pas « classé » : texte de la voix et de la question adaptés (« château aux toitures monument historique », « Rooftop ou château : lequel tu lui offres ? »).
- Defender : prix exact du configurateur pour la version retenue (105 400 €), donc « à partir de » retiré de la voix.
- Terrasse Passy : 450 m² (annonce), pas 409 m².
