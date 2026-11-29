# Incendie de l'Aude (Corbières), août 2025 — Analyse par télédétection

*[English version](README.en.md)*

Analyse de l'incendie du 5 août 2025 dans les Corbières (Aude) avec **Google Earth Engine** : sévérité du brûlage (dNBR, Sentinel-2), comparaison avec un produit indépendant (MODIS MCD64A1), puis suivi de la reprise de la végétation et classification de l'occupation du sol.

> Projet personnel. Les trois scripts sont terminés.

## En bref

- **Surface brûlée** : 14 200 ha détectés par Sentinel-2, en accord avec MODIS (Dice 0,83).
- **Reprise** : un an après, les zones peu brûlées ont retrouvé 85 % de leur NDVI ; les zones moyennement à fortement brûlées, environ 30 %.
- **Ce qui a brûlé** : la forêt a brûlé le plus fort (80 % de la forêt brûlée en sévérité forte), la garrigue le plus largement. Les **vignes** n'ont brûlé qu'à 8 % dans la zone que le feu pouvait atteindre, contre 28 % en moyenne.

![Classes de sévérité nettoyées](docs/img/02_classes_nettoyees.png)

---

## Contexte

L'incendie a démarré le **5 août 2025 vers 16 h près de Ribaute** et a touché **15 communes** des Corbières. Il a été éteint après 23 jours. C'est le plus grand incendie en France depuis 1949.

Surfaces officielles annoncées :
- Préfecture de l'Aude : **environ 16 000 ha** (périmètre du feu, îlots non brûlés inclus)
- Copernicus : **plus de 17 000 ha**

Ce feu a été choisi parce qu'il est récent, grand, bien documenté et couvert par Sentinel-2, avec une saison sèche qui rend l'analyse plus délicate (vignes et chaumes changent aussi en août) : un bon cas pour discuter des limites de la méthode.

## Problématique

> *Dans quelle mesure l'imagerie Sentinel-2 permet-elle d'estimer de façon fiable la surface et la sévérité d'un grand incendie méditerranéen, dans un paysage où vignes et cultures changent aussi en été ? Et comment la végétation se rétablit-elle selon la sévérité du brûlage ?*

## Objectifs

| Script | Question traitée | État |
|---|---|---|
| `01_aude_dnbr.js` | Surface et sévérité : dNBR, nettoyage, comparaison MODIS | ✅ Terminé |
| `02_aude_ndvi.js` | Reprise de la végétation selon la sévérité (série NDVI) | ✅ Terminé |
| `03_aude_rf.js` | Ce qui a brûlé : occupation du sol (Random Forest) × sévérité | ✅ Terminé |

---

## Données

| Donnée | Collection GEE | Résolution | Usage |
|---|---|---|---|
| Sentinel-2 L2A | [`COPERNICUS/S2_SR_HARMONIZED`](https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED) | 10–20 m | Composites avant / après, NBR |
| MODIS Burned Area v6.1 | [`MODIS/061/MCD64A1`](https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MCD64A1) | 500 m | Référence indépendante (script 1) |
| Cloud Score+ | [`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED) | 10 m | Masque nuages (script 2) |
| ESA WorldCover 2021 | [`ESA/WorldCover/v200`](https://developers.google.com/earth-engine/datasets/catalog/ESA_WorldCover_v200) | 10 m | Végétation naturelle (script 2) |
| SRTM | [`USGS/SRTMGL1_003`](https://developers.google.com/earth-engine/datasets/catalog/USGS_SRTMGL1_003) | 30 m | Altitude et pente (script 3) |
| RPG (IGN) | [Géoportail](https://www.geoportail.gouv.fr) | parcelle | Vérification des points vignes et cultures (script 3) |

**Zone d'étude** : rectangle `[2.58, 42.93, 2.94, 43.15]` (WGS84), ajusté pour contenir toute la cicatrice et exclure l'étang de Bages-Sigean.

**Périodes** :
- Avant : 1er juillet – 4 août 2025 (10 images)
- Après : 15 août – 15 septembre 2025 (6 images)

---

## Méthode (script 1)

1. **Composites médians** avant et après, avec masque nuages basé sur la bande SCL. La classe SCL 2 (zones sombres) est conservée car les surfaces brûlées y sont souvent classées.
2. **NBR = (B8 − B12) / (B8 + B12)**, puis **dNBR = NBR avant − NBR après**.
3. **Classes de sévérité** selon les seuils USGS (Key & Benson, 2006) :

   | Classe | dNBR |
   |---|---|
   | 1 – Faible | 0,10 – 0,27 |
   | 2 – Modérée-faible | 0,27 – 0,44 |
   | 3 – Modérée-forte | 0,44 – 0,66 |
   | 4 – Forte | > 0,66 |

4. **Nettoyage** : suppression des taches isolées de moins de 100 pixels (≈ 4 ha à 20 m).
5. **Comparaison** pixel à pixel avec MODIS MCD64A1 (pixels brûlés entre le 5 et le 31 août 2025), avec les indices de Dice et IoU (Jaccard).

---

## Résultats

### Surfaces brûlées

| Classe | Brut (ha) | Nettoyé (ha) |
|---|---|---|
| 1 – Faible | 6 135 | 4 208 |
| 2 – Modérée-faible | 1 525 | 1 517 |
| 3 – Modérée-forte | 2 658 | 2 658 |
| 4 – Forte | 5 817 | 5 817 |
| **Total** | **16 135** | **14 200** |

Le nettoyage retire 1 935 ha, dont **99,6 % en classe 1** : les petites taches isolées sont des changements faibles (surtout agricoles), pas le feu. Les classes 3 et 4 ne bougent pas.

### Comparaison avec MODIS

| | ha |
|---|---|
| Sentinel-2 (nettoyé) | 14 200 |
| MODIS MCD64A1 | 12 219 |
| Accord (les deux) | 10 963 |
| Sentinel-2 seul | 3 236 |
| MODIS seul | 1 256 |

- **Dice = 0,83** ; **IoU = 0,71**
- 90 % de la surface MODIS est retrouvée par Sentinel-2.

**Taux de confirmation par MODIS selon la classe** :

| Classe | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Confirmé par MODIS | 33 % | 88 % | 95 % | 98 % |

La fiabilité augmente avec la sévérité. Le cœur du feu (classes 2 à 4, environ 10 000 ha) est confirmé par les deux produits ; la classe 1 reste incertaine.

![Comparaison avec MODIS](docs/img/03_comparaison_modis.png)

### D'où vient la surface « Sentinel-2 seul » ?

La surface détectée uniquement par Sentinel-2 (3 236 ha, dont 87 % en classe 1) combine trois sources, identifiées par inspection visuelle des composites :

1. **Bordures réellement brûlées** que MODIS ne capte pas : certaines limites sont rectilignes et suivent exactement le bord d'un pixel MODIS de 500 m, alors que l'image « après » montre bien un sol brûlé.
2. **Changements agricoles** : moissons et labours entre juillet et septembre.
3. **Résidus de nuages ou de fumée** non masqués par la bande SCL.

![Sources de la surface Sentinel-2 seul](docs/img/04_s2_seul_sources.png)

### Estimation retenue

| Hypothèse | Surface |
|---|---|
| Cœur du feu, confirmé par deux produits (classes 2–4) | ≈ 10 000 ha |
| Toutes classes, après nettoyage | 14 200 ha |
| Chiffre officiel (périmètre) | 16 000 – 17 000 ha |

L'écart avec le chiffre officiel est attendu : le périmètre officiel inclut les îlots non brûlés, alors que le dNBR ne compte que les pixels effectivement brûlés.

---

## Script 2 — Reprise de la végétation

### Méthode

1. **Végétation naturelle uniquement** (WorldCover : arbres, arbustes, prairies). Vignes et cultures sont exclues : leur NDVI suit le calendrier agricole, pas la reprise après feu.
2. **Témoin** : végétation naturelle non brûlée, à plus de 500 m du feu.
3. **Masque nuages Cloud Score+** (`cs_cdf ≥ 0,60`), plus fiable que la bande SCL pour les nuages fins et la fumée.
4. **NDVI médian mensuel** de juillet 2024 à octobre 2026 (28 mois, 11 à 20 images par mois, aucun mois vide), moyenné par classe de sévérité.
5. **Écart au témoin** (NDVI classe − NDVI témoin) : retire l'effet des saisons, en particulier la sécheresse estivale méditerranéenne.
6. **Taux de reprise** = (écart oct. 2026 − écart sept. 2025) / (écart juil. 2025 − écart sept. 2025). 0 % = aucune reprise ; 100 % = retour à l'état d'avant le feu.

### Résultats

![NDVI mensuel par classe](docs/img/05_ndvi_mensuel.png)

![Écart de NDVI au témoin](docs/img/06_ecart_temoin.png)

| Classe | Taux de reprise (octobre 2026) |
|---|---|
| 1 – Faible | 85 % |
| 2 – Modérée-faible | 40 % |
| 3 – Modérée-forte | 27 % |
| 4 – Forte | 31 % |

**Plus le feu a été sévère, plus la reprise est lente.** Un an après, les zones peu brûlées ont presque retrouvé leur NDVI d'avant, alors que les zones moyennement à fortement brûlées n'ont fait qu'environ un tiers du chemin. L'écart entre les classes 3 et 4 (27 % contre 31 %) reste dans la marge d'incertitude de la méthode : ces deux classes se rétablissent au même rythme.

**Observation avant le feu** : les zones qui ont ensuite brûlé le plus fort avaient le NDVI le plus élevé, supérieur même au témoin. Deux explications se combinent : une végétation dense fournit plus de combustible, et le dNBR, différence absolue, produit mécaniquement des valeurs plus fortes là où la végétation de départ est plus verte.

---

## Script 3 — Ce qui a brûlé

### Méthode

1. **Occupation du sol avant le feu** en 5 classes : forêt, garrigue / maquis, vignes, cultures / friches, bâti / sol nu.
2. **Prédicteurs** : deux composites Sentinel-2 avant le feu (printemps : avril–mai 2025 ; été : juillet 2025), 9 bandes + NDVI chacun, masque Cloud Score+, plus l'altitude et la pente (22 variables). Vignes et cultures changent beaucoup entre les deux saisons, la garrigue et la forêt très peu.
3. **Points d'entraînement** : 211 points photo-interprétés sur les composites Sentinel-2 (pas sur le fond Google, postérieur au feu), répartis sur toute la zone, un seul point par parcelle. Forêt et garrigue contrôlées au NDVI et aux bandes visibles ; **vignes et cultures vérifiées avec le Registre parcellaire graphique (RPG)**. Deux points en conflit (une étiquette vignes et une étiquette cultures sur le même pixel) ont été retirés : 209 points restent. Les points ont été figés avant l'évaluation finale.
4. **Random Forest** (200 arbres), évalué par **validation croisée en 5 plis** : chaque point est prédit une fois par un modèle qui ne l'a pas vu. La carte finale vient d'un modèle entraîné sur tous les points.
5. **Croisement** avec les classes de sévérité nettoyées du script 1.
6. **Le feu a-t-il « choisi » ?** On compare ce qui a brûlé à ce qui était disponible autour : la surface brûlée plus une couronne non brûlée de 1 km.

### Précision

**Précision globale 0,78 ; kappa 0,72** sur les 209 points (environ ±6 points).

Un seul partage 70/30 donnait, selon le tirage, entre 75 % et 94 % : avec environ 200 points, ce chiffre dépend trop du hasard, d'où la validation croisée.

| Classe | Précision producteur | Précision utilisateur |
|---|---|---|
| Forêt | 95 % | 97 % |
| Garrigue | 88 % | 78 % |
| Vignes | 71 % | 71 % |
| Cultures | 60 % | 60 % |
| Bâti / sol nu | 78 % | 86 % |

La forêt et la garrigue se séparent bien. Les erreurs viennent surtout des classes agricoles : vignes et cultures (18 points), cultures et bâti / sol nu (14 points). Les fourrages verts en été (luzerne) ressemblent aux vignes ; les chaumes et labours, aux sols nus.

Les variables les plus utiles sont les bandes d'été (rouge B4, red-edge B5, NDVI, SWIR B12) ; altitude et pente comptent moins.

![Occupation du sol avant le feu](docs/img/07_occupation_sol.png)

### Occupation du sol × sévérité (ha)

| Occupation | Faible | Modérée-faible | Modérée-forte | Forte | **Total** |
|---|---|---|---|---|---|
| Forêt | 322 | 207 | 543 | **4 347** | **5 420** |
| Garrigue | 1 838 | 1 021 | 2 099 | 1 470 | **6 428** |
| Cultures | 1 894 | 265 | 13 | 0 | **2 172** |
| Vignes | 122 | 22 | 4 | 0 | **148** |
| Bâti / sol nu | 26 | 1 | 0 | 0 | **27** |
| **Total** | 4 202 | 1 516 | 2 658 | 5 817 | **14 194** |

- **La forêt a brûlé le plus fort** : 80 % de la forêt brûlée est en sévérité forte, contre 23 % pour la garrigue. Les forêts des Corbières sont surtout des pins d'Alep, sujets aux feux de cimes ; le biais du dNBR absolu (voir Limites) peut aussi y contribuer.
- **Cultures et bâti** brûlés sont presque tous en sévérité faible : il s'agit surtout des faux positifs agricoles (moissons) identifiés au script 1.

### Le feu a-t-il évité certaines occupations ?

Zone atteignable = surface brûlée + couronne non brûlée de 1 km (50 298 ha).

| Classe | Brûlé (ha) | Atteignable (ha) | **Taux de brûlage** |
|---|---|---|---|
| Garrigue | 6 428 | 19 060 | **34 %** |
| Forêt | 5 420 | 19 811 | **27 %** |
| Cultures | 2 172 | 8 945 | **24 %** |
| Vignes | 148 | 1 750 | **8 %** |
| Bâti / sol nu | 27 | 733 | **4 %** |
| **Ensemble** | 14 194 | 50 298 | **28 %** |

**Les vignes ont brûlé trois fois moins que la moyenne.** En ne gardant que les sévérités modérée et forte (9 992 ha, sans les faux positifs agricoles), les vignes y représentent 0,3 % de la surface brûlée, contre 3,5 % de la zone atteignable. Ce résultat est **stable** : sur cinq exécutions (versions successives des points, partages différents), le taux de brûlage des vignes est resté entre 8 et 10 %, et la part de forêt brûlée en sévérité forte entre 78 et 81 %. Comme 29 % des vignes sont mal classées (surtout en cultures), la surface de vignes est sous-estimée ; le taux de brûlage reste valable si cette erreur est la même dans et hors du feu.

Il rejoint le débat public après l'incendie sur le rôle de la vigne comme coupe-feu dans les Corbières, et sur le recul du vignoble. Il s'agit cependant d'une corrélation : ces données ne permettent pas de distinguer l'effet de la vigne elle-même (peu de combustible) de celui de la lutte (les vignes, accessibles, servent aussi de lignes d'appui).

---

## Limites

- **Seuils USGS** : calibrés pour des forêts nord-américaines. En contexte méditerranéen agricole, le seuil de 0,10 capte aussi des changements non liés au feu.
- **Masque nuages SCL** : il laisse passer des nuages fins et de la fumée. Une amélioration prévue est l'utilisation de Cloud Score+.
- **Référence** : MODIS est un produit, pas une vérité terrain. Le résultat est une *comparaison*, pas une validation. Le périmètre EFFIS n'était pas téléchargeable lors de l'analyse (erreur serveur, novembre 2026).
- **Nettoyage** : `connectedPixelCount` dépend de l'échelle de calcul. Les surfaces sont calculées à 20 m ; l'affichage sur la carte peut varier selon le zoom.
- **Feu de Bizanet** (29 juin 2025) : situé dans le coin nord-est de la zone, il est antérieur à la période « avant » et n'apparaît donc pas dans le dNBR, ce qui est voulu.
- **dNBR absolu** : il dépend de la végétation de départ. Le RdNBR (dNBR relatif, Miller et Thode, 2007) corrigerait ce biais ; c'est une piste d'amélioration.
- **NDVI ≠ écosystème** : après un feu, herbacées et arbustes qui rejettent de souche reverdissent vite. Un NDVI revenu à la normale ne signifie pas que la forêt est revenue.
- **Taux de reprise de la classe 1** : l'écart avant/après y est faible, donc le dénominateur aussi ; le chiffre de 85 % est sensible au bruit (de l'ordre de ±10 points). La tendance reste valable.
- **Validation de la classification** : validation croisée sur 209 points, mais ces points sont voisins les uns des autres ; une validation spatiale (zones de test séparées) donnerait une précision plus prudente. Les points ont été corrigés à l'aide du RPG puis figés ; ils n'ont plus été modifiés au vu des résultats.
- **Couronne de 1 km** : elle entoure aussi les petites taches dispersées (souvent des faux positifs), ce qui l'élargit (36 000 ha). La calculer autour de la seule cicatrice principale affinerait la comparaison.
- **Vignes et coupe-feu** : corrélation, pas causalité (voir script 3). Le vent et la stratégie de lutte n'ont pas été pris en compte.

---

## Reproduire l'analyse

1. Ouvrir le [Code Editor de Google Earth Engine](https://code.earthengine.google.com) (compte GEE requis).
2. Copier le contenu d'un script de `scripts/` dans un nouveau script et cliquer sur **Run**. Chaque script est autonome. Les graphiques du script 2 et les tableaux du script 3 mettent 1 à 3 minutes à s'afficher. Le script 3 contient ses 209 points d'entraînement.
3. Les résultats s'affichent dans l'onglet **Console** ; les couches dans **Layers**. Le bouton ↗ d'un graphique permet de le télécharger en PNG ou CSV.
4. Pour récupérer les rasters (Lambert-93, 20 m), lancer les exports depuis l'onglet **Tasks** : ils sont enregistrés dans le dossier Google Drive `GEE_Aude_irem`.

## Structure du dépôt

```
├── README.md          (français)
├── README.en.md       (English)
├── LICENSE
├── scripts/
│   ├── 01_aude_dnbr.js
│   ├── 02_aude_ndvi.js
│   └── 03_aude_rf.js
└── docs/
    └── img/
        ├── 01_swir_apres.png
        ├── 02_classes_nettoyees.png
        ├── 03_comparaison_modis.png
        ├── 04_s2_seul_sources.png
        ├── 05_ndvi_mensuel.png
        ├── 06_ecart_temoin.png
        └── 07_occupation_sol.png
```

---

## Références

- Key, C. H. et Benson, N. C. (2006). *Landscape Assessment: Ground measure of severity, the Composite Burn Index; and Remote sensing of severity, the Normalized Burn Ratio.* FIREMON, USDA Forest Service, RMRS-GTR-164-CD.
- Giglio, L. et al. (2018). *The Collection 6 MODIS burned area mapping algorithm and product.* Remote Sensing of Environment, 217, 72–85.
- Miller, J. D. et Thode, A. E. (2007). *Quantifying burn severity in a heterogeneous landscape with a relative version of the delta Normalized Burn Ratio (dNBR).* Remote Sensing of Environment, 109(1), 66–80.
- Pasquarella, V. J. et al. (2023). *Comprehensive Quality Assessment of Optical Satellite Imagery Using Weakly Supervised Video Learning.* CVPR Workshops (Cloud Score+).
- Zanaga, D. et al. (2022). *ESA WorldCover 10 m 2021 v200.* Zenodo, doi:10.5281/zenodo.7254221.
- [NASA Earth Observatory — Wildfire Sweeps Through Southern France](https://science.nasa.gov/earth/earth-observatory/wildfire-sweeps-through-southern-france-154654)
- [Copernicus — Burn scar in the Aude region](https://eu-space.europa.eu/components/earth-observation-copernicus/image-of-day/burn-scar-aude-region-france)
- [Copernicus — Wildfire near Bizanet](https://eu-space.europa.eu/components/earth-observation-copernicus/image-of-day/wildfire-near-bizanet-france)
- [Reporterre — Après 23 jours, l'incendie dans l'Aude est éteint](https://reporterre.net/Apres-23-jours-l-incendie-dans-l-Aude-est-eteint)
- Breiman, L. (2001). *Random Forests.* Machine Learning, 45, 5–32.
- [Blick — La vigne, un coupe-feu naturel qui s'estompe dans les Corbières](https://www.blick.ch/fr/lifestyle/food/vin/la-vigne-un-coupe-feu-naturel-qui-sestompe-dans-les-corbieres-id21158423.html)
- [Registre parcellaire graphique (RPG) — IGN / ASP](https://geoservices.ign.fr/rpg)

---

**Auteure** : Irem Çağbayır — géomaticienne, Montpellier
[iremcagbayir.dev](https://iremcagbayir.dev) · [GitHub](https://github.com/GeoByteBrew)
