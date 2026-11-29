# Incendie de l'Aude (Corbières), août 2025 — Analyse par télédétection

*[English version](README.en.md)*

Analyse de l'incendie du 5 août 2025 dans les Corbières (Aude) avec **Google Earth Engine** : sévérité du brûlage (dNBR, Sentinel-2), comparaison avec un produit indépendant (MODIS MCD64A1), puis suivi de la reprise de la végétation et classification de l'occupation du sol.

> Projet personnel en cours. Les scripts 1 et 2 sont terminés ; le script 3 est à venir.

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
| `03_aude_rf.js` | Occupation du sol (Random Forest) et évaluation de la précision | ⏳ À venir |

---

## Données

| Donnée | Collection GEE | Résolution | Usage |
|---|---|---|---|
| Sentinel-2 L2A | [`COPERNICUS/S2_SR_HARMONIZED`](https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED) | 10–20 m | Composites avant / après, NBR |
| MODIS Burned Area v6.1 | [`MODIS/061/MCD64A1`](https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MCD64A1) | 500 m | Référence indépendante (script 1) |
| Cloud Score+ | [`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED) | 10 m | Masque nuages (script 2) |
| ESA WorldCover 2021 | [`ESA/WorldCover/v200`](https://developers.google.com/earth-engine/datasets/catalog/ESA_WorldCover_v200) | 10 m | Végétation naturelle (script 2) |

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

## Limites

- **Seuils USGS** : calibrés pour des forêts nord-américaines. En contexte méditerranéen agricole, le seuil de 0,10 capte aussi des changements non liés au feu.
- **Masque nuages SCL** : il laisse passer des nuages fins et de la fumée. Une amélioration prévue est l'utilisation de Cloud Score+.
- **Référence** : MODIS est un produit, pas une vérité terrain. Le résultat est une *comparaison*, pas une validation. Le périmètre EFFIS n'était pas téléchargeable lors de l'analyse (erreur serveur, novembre 2026).
- **Nettoyage** : `connectedPixelCount` dépend de l'échelle de calcul. Les surfaces sont calculées à 20 m ; l'affichage sur la carte peut varier selon le zoom.
- **Feu de Bizanet** (29 juin 2025) : situé dans le coin nord-est de la zone, il est antérieur à la période « avant » et n'apparaît donc pas dans le dNBR, ce qui est voulu.
- **dNBR absolu** : il dépend de la végétation de départ. Le RdNBR (dNBR relatif, Miller et Thode, 2007) corrigerait ce biais ; c'est une piste d'amélioration.
- **NDVI ≠ écosystème** : après un feu, herbacées et arbustes qui rejettent de souche reverdissent vite. Un NDVI revenu à la normale ne signifie pas que la forêt est revenue.
- **Taux de reprise de la classe 1** : l'écart avant/après y est faible, donc le dénominateur aussi ; le chiffre de 85 % est sensible au bruit (de l'ordre de ±10 points). La tendance reste valable.

---

## Reproduire l'analyse

1. Ouvrir le [Code Editor de Google Earth Engine](https://code.earthengine.google.com) (compte GEE requis).
2. Copier le contenu de `scripts/01_aude_dnbr.js` (ou `scripts/02_aude_ndvi.js`) dans un nouveau script et cliquer sur **Run**. Le script 2 est autonome ; ses graphiques mettent 1 à 3 minutes à s'afficher.
3. Les résultats s'affichent dans l'onglet **Console** ; les couches dans **Layers**. Le bouton ↗ d'un graphique permet de le télécharger en PNG ou CSV.
4. Pour récupérer les rasters (Lambert-93, 20 m), lancer les exports depuis l'onglet **Tasks** : ils sont enregistrés dans le dossier Google Drive `GEE_Aude_irem`.

## Structure du dépôt

```
├── README.md          (français)
├── README.en.md       (English)
├── LICENSE
├── scripts/
│   ├── 01_aude_dnbr.js
│   └── 02_aude_ndvi.js
└── docs/
    └── img/
        ├── 01_swir_apres.png
        ├── 02_classes_nettoyees.png
        ├── 03_comparaison_modis.png
        ├── 04_s2_seul_sources.png
        ├── 05_ndvi_mensuel.png
        └── 06_ecart_temoin.png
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

---

**Auteure** : Irem Çağbayır — géomaticienne, Montpellier
[iremcagbayir.dev](https://iremcagbayir.dev) · [GitHub](https://github.com/GeoByteBrew)
