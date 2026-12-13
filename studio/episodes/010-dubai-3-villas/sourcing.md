# Épisode 010 : sourcing (lectures du 13 décembre 2026)

## Taux
- AED → USD : **1 $ = 3,6725 AED**, ancrage officiel du dirham. Banque centrale des Émirats (CBUAE), table des taux du vendredi 11 décembre 2026 : « US Dollar 3.6725 ».
  https://centralbank.ae/umbraco/Surface/Exchange/GetExchangeRateAllCurrencyDate?dateTime=2026-12-11
  Ancrage en place depuis 1997 (The National) : https://www.thenationalnews.com/lifestyle/2024/11/22/uae-dirham-dollar-peg/
- USD → EUR : **1 € = 1,0820 $**, cours de référence BCE du vendredi 11 décembre 2026, dernier publié.
  https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml
  La page Banque de France a renvoyé une erreur 404.
- Calcul par script : € = AED ÷ 3,6725 ÷ 1,0820. Budget : 50 000 000 € = 54 100 000 $ = 198 682 250 AED.

## Les annonces du brief ont disparu, remplacées par des équivalentes en ligne
- Property Finder et Dubizzle : les trois liens renvoient 404 (annonces retirées). Pour B, le lien ouvre une page de résultats où l'annonce 92710256 n'apparaît plus.
- Les remplaçantes ont été lues sur bayut.com le 13 décembre 2026. Aucun blocage contourné : Property Finder et Dubizzle refusaient l'accès automatique, Better Homes aussi.

| # | Bien | Prix affiché | En dollars | En euros | Ch. | Surface | Statut | Agence | Annonce |
|---|---|---|---|---|---|---|---|---|---|
| A | Villa Signature, Palm Jumeirah, Frond P, plage privée | 75 000 000 AED | 20 422 055,82 $ | **18 874 358,43 €** | 6 | 7 000 sq ft (650 m²), terrain 13 398 sq ft | « Ready », ajoutée le 4/12/2026 | Union Square House | https://www.bayut.com/property/details-17407527.html |
| B | Villa, Emirates Hills, secteur E | 99 750 000 AED | 27 161 334,24 $ | **25 102 896,71 €** | 7 | 22 300 sq ft (2 072 m²), terrain 16 504 sq ft | « Ready », ajoutée le 10/12/2026 | Driven Properties | https://www.bayut.com/property/details-17466593.html |
| C | Villa Sea Mirror, Jumeirah Bay Island | 145 000 000 AED | 39 482 641,25 $ | **36 490 426,29 €** | 5 | 15 439 sq ft (1 434 m²), terrain 12 645 sq ft | « Off-Plan », mise à jour le 10/12/2026 | Driven Properties | https://www.bayut.com/property/details-17310092.html |

### Écarts avec le brief
- **A** : même quartier (Palm Jumeirah), même prix (75 M AED), mêmes 6 chambres. 7 000 sq ft habitables au lieu de 7 350.
- **B** : l'annonce à 85 M AED (23 261 sq ft) a disparu. La plus proche en ligne dans le secteur E, à 7 chambres et 22 300 sq ft, coûte 99 750 000 AED.
- **C** : c'est la même villa Sea Mirror (titre identique, terrain de 12 645 sq ft). Son prix est passé de 140 à 145 M AED.
  - Elle est toujours en vente, sur plan, et donc achetable en revente.
  - La fiche annonce une livraison au 3e trimestre 2026, mais sa description dit « mars 2027 ». Elle n'est donc pas livrée.
  - Les photos sont des images de synthèse.

## Bien acheté
- **A, Palm Jumeirah** : c'est le choix par défaut du brief, la moins chère.
- Reste : 50 000 000 − 18 874 358,43 = **31 125 641,57 €**. Il est supérieur à 0.

## Photos
- 900 × 600 px au plus. Recadrées en vertical à l'écart des filigranes, sans rien gommer :
  - « USH » sur les photos de A ;
  - « DRIVEN / Forbes » sur celles de C.
- Préparées par script, avec la provenance notée dans `sortie/sources.json`.
- Elles sont agrandies d'environ 3 fois, donc un peu douces à l'écran.
