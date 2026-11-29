# Aude (Corbières) Wildfire, August 2025 — Remote Sensing Analysis

*[Version française](README.md)*

Analysis of the 5 August 2025 wildfire in the Corbières (Aude, France) with **Google Earth Engine**: burn severity (dNBR, Sentinel-2), comparison with an independent product (MODIS MCD64A1), then vegetation recovery monitoring and land-cover classification.

> Personal project. All three scripts are complete.

## At a glance

- **Burned area**: 14,200 ha detected by Sentinel-2, consistent with MODIS (Dice 0.83).
- **Recovery**: one year later, lightly burned areas have regained 85% of their NDVI; moderately to severely burned areas, about 30%.
- **What burned**: forest burned most severely (80% of burned forest in high severity), garrigue most widely. **Vineyards** burned at only 8% within the area the fire could reach, against 28% on average.

![Cleaned severity classes](docs/img/02_classes_nettoyees.png)

---

## Context

The fire started on **5 August 2025 around 4 pm near Ribaute** and affected **15 municipalities** in the Corbières. It was extinguished after 23 days. It is France's largest wildfire since 1949.

Official burned area figures:
- Aude Prefecture: **about 16,000 ha** (fire perimeter, unburned islands included)
- Copernicus: **more than 17,000 ha**

This fire was chosen because it is recent, large, well documented and covered by Sentinel-2, during a dry season that makes the analysis harder (vineyards and stubble fields also change in August): a good case for discussing the method's limits.

## Research question

> *To what extent can Sentinel-2 imagery reliably estimate the area and severity of a large Mediterranean wildfire, in a landscape where vineyards and crops also change in summer? And how does vegetation recover depending on burn severity?*

## Objectives

| Script | Question addressed | Status |
|---|---|---|
| `01_aude_dnbr.js` | Area and severity: dNBR, cleaning, MODIS comparison | ✅ Done |
| `02_aude_ndvi.js` | Vegetation recovery by severity (NDVI time series) | ✅ Done |
| `03_aude_rf.js` | What burned: land cover (Random Forest) × severity | ✅ Done |

---

## Data

| Dataset | GEE collection | Resolution | Use |
|---|---|---|---|
| Sentinel-2 L2A | [`COPERNICUS/S2_SR_HARMONIZED`](https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED) | 10–20 m | Pre/post composites, NBR |
| MODIS Burned Area v6.1 | [`MODIS/061/MCD64A1`](https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MCD64A1) | 500 m | Independent reference (script 1) |
| Cloud Score+ | [`GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED) | 10 m | Cloud mask (script 2) |
| ESA WorldCover 2021 | [`ESA/WorldCover/v200`](https://developers.google.com/earth-engine/datasets/catalog/ESA_WorldCover_v200) | 10 m | Natural vegetation (script 2) |
| SRTM | [`USGS/SRTMGL1_003`](https://developers.google.com/earth-engine/datasets/catalog/USGS_SRTMGL1_003) | 30 m | Elevation and slope (script 3) |
| RPG (IGN) | [Géoportail](https://www.geoportail.gouv.fr) | parcel | Checking vineyard and cropland points (script 3) |

**Study area**: rectangle `[2.58, 42.93, 2.94, 43.15]` (WGS84), adjusted to contain the whole burn scar and exclude the Bages-Sigean lagoon.

**Periods**:
- Pre-fire: 1 July – 4 August 2025 (10 images)
- Post-fire: 15 August – 15 September 2025 (6 images)

---

## Method (script 1)

1. **Median composites** before and after the fire, with a cloud mask based on the SCL band. SCL class 2 (dark areas) is kept because burned surfaces are often classified there.
2. **NBR = (B8 − B12) / (B8 + B12)**, then **dNBR = pre-fire NBR − post-fire NBR**.
3. **Severity classes** using the USGS thresholds (Key & Benson, 2006):

   | Class | dNBR |
   |---|---|
   | 1 – Low | 0.10 – 0.27 |
   | 2 – Moderate-low | 0.27 – 0.44 |
   | 3 – Moderate-high | 0.44 – 0.66 |
   | 4 – High | > 0.66 |

4. **Cleaning**: removal of isolated patches smaller than 100 pixels (≈ 4 ha at 20 m).
5. **Pixel-by-pixel comparison** with MODIS MCD64A1 (pixels burned between 5 and 31 August 2025), using the Dice and IoU (Jaccard) indices.

---

## Results

### Burned area

| Class | Raw (ha) | Cleaned (ha) |
|---|---|---|
| 1 – Low | 6,135 | 4,208 |
| 2 – Moderate-low | 1,525 | 1,517 |
| 3 – Moderate-high | 2,658 | 2,658 |
| 4 – High | 5,817 | 5,817 |
| **Total** | **16,135** | **14,200** |

Cleaning removes 1,935 ha, **99.6% of it in class 1**: the small isolated patches are weak changes (mostly agricultural), not the fire. Classes 3 and 4 do not change.

### Comparison with MODIS

| | ha |
|---|---|
| Sentinel-2 (cleaned) | 14,200 |
| MODIS MCD64A1 | 12,219 |
| Agreement (both) | 10,963 |
| Sentinel-2 only | 3,236 |
| MODIS only | 1,256 |

- **Dice = 0.83**; **IoU = 0.71**
- 90% of the MODIS burned area is also detected by Sentinel-2.

**Share confirmed by MODIS, by class**:

| Class | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Confirmed by MODIS | 33% | 88% | 95% | 98% |

Reliability increases with severity. The core of the fire (classes 2 to 4, about 10,000 ha) is confirmed by both products; class 1 remains uncertain.

![Comparison with MODIS](docs/img/03_comparaison_modis.png)

### Where does the "Sentinel-2 only" area come from?

The area detected only by Sentinel-2 (3,236 ha, 87% of it in class 1) combines three sources, identified by visual inspection of the composites:

1. **Truly burned edges** that MODIS misses: some boundaries are perfectly straight and follow the edge of a 500 m MODIS pixel, while the post-fire image clearly shows burned ground.
2. **Agricultural changes**: harvesting and ploughing between July and September.
3. **Cloud or smoke residues** not masked by the SCL band.

![Sources of the Sentinel-2-only area](docs/img/04_s2_seul_sources.png)

### Retained estimate

| Assumption | Area |
|---|---|
| Fire core, confirmed by two products (classes 2–4) | ≈ 10,000 ha |
| All classes, after cleaning | 14,200 ha |
| Official figure (perimeter) | 16,000 – 17,000 ha |

The gap with the official figure is expected: the official perimeter includes unburned islands, while dNBR only counts pixels that actually burned.

---

## Script 2 — Vegetation recovery

### Method

1. **Natural vegetation only** (WorldCover: trees, shrubs, grassland). Vineyards and crops are excluded: their NDVI follows the farming calendar, not post-fire recovery.
2. **Control**: unburned natural vegetation, more than 500 m from the fire.
3. **Cloud Score+ cloud mask** (`cs_cdf ≥ 0.60`), more reliable than the SCL band for thin clouds and smoke.
4. **Monthly median NDVI** from July 2024 to October 2026 (28 months, 11 to 20 images per month, no empty month), averaged by severity class.
5. **Difference from control** (class NDVI − control NDVI): removes the seasonal effect, especially the Mediterranean summer drought.
6. **Recovery rate** = (Oct. 2026 difference − Sept. 2025 difference) / (July 2025 difference − Sept. 2025 difference). 0% = no recovery; 100% = back to the pre-fire state.

### Results

![Monthly NDVI by class](docs/img/05_ndvi_mensuel.png)

![NDVI difference from control](docs/img/06_ecart_temoin.png)

| Class | Recovery rate (October 2026) |
|---|---|
| 1 – Low | 85% |
| 2 – Moderate-low | 40% |
| 3 – Moderate-high | 27% |
| 4 – High | 31% |

**The more severe the fire, the slower the recovery.** One year later, lightly burned areas have almost returned to their pre-fire NDVI, while moderately to severely burned areas have only covered about a third of the way. The gap between classes 3 and 4 (27% vs 31%) is within the method's uncertainty: these two classes recover at the same pace.

**Pre-fire observation**: the areas that later burned most severely had the highest NDVI, even higher than the control. Two explanations combine: dense vegetation provides more fuel, and dNBR, an absolute difference, mechanically produces higher values where the starting vegetation is greener.

---

## Script 3 — What burned

### Method

1. **Pre-fire land cover** in 5 classes: forest, garrigue / maquis, vineyards, cropland / fallow, built-up / bare soil.
2. **Predictors**: two pre-fire Sentinel-2 composites (spring: April–May 2025; summer: July 2025), 9 bands + NDVI each, Cloud Score+ mask, plus elevation and slope (22 variables). Vineyards and cropland change a lot between the two seasons; garrigue and forest very little.
3. **Training points**: 211 points photo-interpreted on the Sentinel-2 composites (not on the Google basemap, which postdates the fire), spread over the whole area, one point per parcel. Forest and garrigue checked with NDVI and the visible bands; **vineyards and cropland checked against the French parcel register (RPG)**. Two conflicting points (a vineyard label and a cropland label on the same pixel) were removed: 209 points remain. The points were frozen before the final evaluation.
4. **Random Forest** (200 trees), assessed by **5-fold cross-validation**: each point is predicted once by a model that has not seen it. The final map comes from a model trained on all points.
5. **Cross-tabulation** with the cleaned severity classes from script 1.
6. **Did the fire "choose"?** What burned is compared with what was available around it: the burned area plus a 1 km unburned ring.

### Accuracy

**Overall accuracy 0.78; kappa 0.72** over the 209 points (about ±6 points).

A single 70/30 split gave between 75% and 94% depending on the draw: with about 200 points this figure depends too much on chance, hence cross-validation.

| Class | Producer's accuracy | User's accuracy |
|---|---|---|
| Forest | 95% | 97% |
| Garrigue | 88% | 78% |
| Vineyards | 71% | 71% |
| Cropland | 60% | 60% |
| Built-up / bare soil | 78% | 86% |

Forest and garrigue separate well. Errors come mostly from the agricultural classes: vineyards and cropland (18 points), cropland and built-up / bare soil (14 points). Fodder crops that stay green in summer (alfalfa) look like vineyards; stubble and ploughed fields look like bare soil.

The most useful variables are the summer bands (red B4, red-edge B5, NDVI, SWIR B12); elevation and slope matter less.

![Pre-fire land cover](docs/img/07_occupation_sol.png)

### Land cover × severity (ha)

| Land cover | Low | Moderate-low | Moderate-high | High | **Total** |
|---|---|---|---|---|---|
| Forest | 322 | 207 | 543 | **4,347** | **5,420** |
| Garrigue | 1,838 | 1,021 | 2,099 | 1,470 | **6,428** |
| Cropland | 1,894 | 265 | 13 | 0 | **2,172** |
| Vineyards | 122 | 22 | 4 | 0 | **148** |
| Built-up / bare soil | 26 | 1 | 0 | 0 | **27** |
| **Total** | 4,202 | 1,516 | 2,658 | 5,817 | **14,194** |

- **Forest burned most severely**: 80% of burned forest is in high severity, against 23% for garrigue. Corbières forests are mostly Aleppo pine, prone to crown fires; the absolute-dNBR bias (see Limitations) may also contribute.
- **Burned cropland and built-up** areas are almost all low severity: these are mostly the agricultural false positives (harvests) identified in script 1.

### Did the fire avoid some land covers?

Reachable area = burned area + 1 km unburned ring (50,298 ha).

| Class | Burned (ha) | Reachable (ha) | **Burn rate** |
|---|---|---|---|
| Garrigue | 6,428 | 19,060 | **34%** |
| Forest | 5,420 | 19,811 | **27%** |
| Cropland | 2,172 | 8,945 | **24%** |
| Vineyards | 148 | 1,750 | **8%** |
| Built-up / bare soil | 27 | 733 | **4%** |
| **All** | 14,194 | 50,298 | **28%** |

**Vineyards burned three times less than average.** Keeping only moderate and high severities (9,992 ha, without the agricultural false positives), vineyards make up 0.3% of the burned area, against 3.5% of the reachable area. The result is **stable**: over five runs (successive versions of the points, different splits), the vineyard burn rate stayed between 8 and 10%, and the share of burned forest in high severity between 78 and 81%. Since 29% of vineyards are misclassified (mostly as cropland), vineyard area is underestimated; the burn rate still holds if this error is the same inside and outside the fire.

This connects with the public debate after the fire about vineyards acting as firebreaks in the Corbières, and about vineyard decline. It is, however, a correlation: these data cannot separate the effect of the vines themselves (little fuel) from that of firefighting (accessible vineyards also serve as control lines).

---

## Limitations

- **USGS thresholds**: calibrated for North American forests. In a Mediterranean agricultural landscape, the 0.10 threshold also captures changes unrelated to fire.
- **SCL cloud mask**: lets thin clouds and smoke through. A planned improvement is to use Cloud Score+.
- **Reference**: MODIS is a product, not ground truth. The result is a *comparison*, not a validation. The EFFIS perimeter could not be downloaded at the time of analysis (server error, November 2026).
- **Cleaning**: `connectedPixelCount` depends on the computation scale. Areas are computed at 20 m; the map display may vary with zoom level.
- **Bizanet fire** (29 June 2025): located in the north-east corner of the study area, it predates the pre-fire period and therefore does not appear in the dNBR, which is intended.
- **Absolute dNBR**: it depends on the starting vegetation. RdNBR (relative dNBR, Miller and Thode, 2007) would correct this bias; it is a possible improvement.
- **NDVI ≠ ecosystem**: after a fire, grasses and resprouting shrubs green up quickly. NDVI back to normal does not mean the forest has come back.
- **Class 1 recovery rate**: the pre/post difference is small there, so the denominator is too; the 85% figure is sensitive to noise (around ±10 points). The trend still holds.
- **Classification validation**: cross-validation over 209 points, but these points are close to one another; a spatial validation (separate test zones) would give a more cautious accuracy. The points were corrected with the RPG and then frozen; they were not changed in light of the results.
- **1 km ring**: it also surrounds the small scattered patches (often false positives), which enlarges it (36,000 ha). Computing it around the main burn scar only would refine the comparison.
- **Vineyards as firebreaks**: correlation, not causation (see script 3). Wind and firefighting strategy were not taken into account.

---

## Reproducing the analysis

1. Open the [Google Earth Engine Code Editor](https://code.earthengine.google.com) (GEE account required).
2. Paste the content of a script from `scripts/` into a new script and click **Run**. Each script is self-contained. Script 2's charts and script 3's tables take 1 to 3 minutes to appear. Script 3 includes its 209 training points.
3. Results are printed in the **Console** tab; layers are in **Layers**. A chart's ↗ button lets you download it as PNG or CSV.
4. To get the rasters (Lambert-93, 20 m), start the exports from the **Tasks** tab: they are saved to the Google Drive folder `GEE_Aude_irem`.

Code comments and layer names are in French.

## Repository structure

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

## References

- Key, C. H. and Benson, N. C. (2006). *Landscape Assessment: Ground measure of severity, the Composite Burn Index; and Remote sensing of severity, the Normalized Burn Ratio.* FIREMON, USDA Forest Service, RMRS-GTR-164-CD.
- Giglio, L. et al. (2018). *The Collection 6 MODIS burned area mapping algorithm and product.* Remote Sensing of Environment, 217, 72–85.
- Miller, J. D. and Thode, A. E. (2007). *Quantifying burn severity in a heterogeneous landscape with a relative version of the delta Normalized Burn Ratio (dNBR).* Remote Sensing of Environment, 109(1), 66–80.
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

**Author**: Irem Çağbayır — geomatics specialist, Montpellier
[iremcagbayir.dev](https://iremcagbayir.dev) · [GitHub](https://github.com/GeoByteBrew)
