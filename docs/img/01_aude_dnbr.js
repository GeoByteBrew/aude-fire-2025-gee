// =====================================================================
// Projet : Incendie de l'Aude (Corbières), août 2025
// Script 1/3 : Sévérité du brûlage (dNBR) avec Sentinel-2
// Auteure : Irem Çağbayır
// À coller dans le Code Editor : https://code.earthengine.google.com
//
// Données :
//   - Sentinel-2 L2A (COPERNICUS/S2_SR_HARMONIZED), 10–20 m
//   - MODIS MCD64A1 v6.1 (MODIS/061/MCD64A1), 500 m, pour comparaison
//
// Résultats obtenus (exécution du 28/11/2026) :
//   - Images utilisées : 10 avant, 6 après
//   - Surface brute dNBR ≥ 0,10 : 16 135 ha
//   - Après nettoyage (taches < 4 ha supprimées) : 14 200 ha
//     (99,6 % de la baisse vient de la classe 1)
//   - Par classe (nettoyé) : 1 = 4 208 | 2 = 1 517 | 3 = 2 658 | 4 = 5 817 ha
//   - Comparaison MODIS : accord 10 963 ha, Dice 0,83, IoU 0,71
//   - Taux de confirmation MODIS par classe : 33 % | 88 % | 95 % | 98 %
//   - Chiffre officiel (préfecture) : ~16 000 ha (périmètre, îlots non
//     brûlés inclus) ; Copernicus : > 17 000 ha
// =====================================================================

// ---------------------------------------------------------------------
// 1. Zone d'étude
// Rectangle ajusté après un premier affichage : décalé vers l'est pour
// inclure toute la cicatrice ; limite est à 2,94° pour exclure l'étang
// de Bages-Sigean (les changements de l'eau faussent le dNBR).
// ---------------------------------------------------------------------
var zone = ee.Geometry.Rectangle([2.58, 42.93, 2.94, 43.15]);
Map.centerObject(zone, 11);

// ---------------------------------------------------------------------
// 2. Périodes
// Départ du feu : 5 août 2025 vers 16h, près de Ribaute.
// Avant : juillet jusqu'au 4 août. Après : mi-août à mi-septembre.
// Remarque : le feu de Bizanet (29 juin 2025, coin nord-est de la zone)
// est antérieur à la période "avant" ; il n'apparaît donc pas dans le
// dNBR, ce qui est voulu.
// ---------------------------------------------------------------------
var avantDebut = '2025-07-01', avantFin = '2025-08-05';
var apresDebut = '2025-08-15', apresFin = '2025-09-15';

// ---------------------------------------------------------------------
// 3. Masque nuages avec la bande SCL (Scene Classification)
// On retire : 0 pas de donnée, 1 saturé, 3 ombres de nuages,
// 8-9 nuages, 10 cirrus, 11 neige.
// On GARDE la classe 2 (zones sombres) : les surfaces brûlées
// y sont souvent classées.
// ---------------------------------------------------------------------
function masquerNuages(img) {
  var scl = img.select('SCL');
  var masque = scl.neq(0).and(scl.neq(1)).and(scl.neq(3))
    .and(scl.neq(8)).and(scl.neq(9)).and(scl.neq(10)).and(scl.neq(11));
  return img.select(['B2', 'B3', 'B4', 'B8', 'B12'])
    .updateMask(masque)
    .divide(10000)                       // réflectance 0–1
    .copyProperties(img, ['system:time_start']);
}

function collection(debut, fin) {
  return ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(zone)
    .filterDate(debut, fin)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 30));
}

function composite(debut, fin) {
  return collection(debut, fin)
    .map(masquerNuages)
    .median()
    .clip(zone);
}

var avant = composite(avantDebut, avantFin);
var apres = composite(apresDebut, apresFin);

// Nombre d'images utilisées (à noter dans le rapport)
print('Images avant', collection(avantDebut, avantFin).size());
print('Images après', collection(apresDebut, apresFin).size());

// ---------------------------------------------------------------------
// 4. NBR et dNBR
// NBR = (PIR - SWIR2) / (PIR + SWIR2) = (B8 - B12) / (B8 + B12)
// dNBR = NBR avant - NBR après (valeur élevée = brûlage sévère)
// ---------------------------------------------------------------------
var nbrAvant = avant.normalizedDifference(['B8', 'B12']).rename('NBR');
var nbrApres = apres.normalizedDifference(['B8', 'B12']).rename('NBR');
var dnbr = nbrAvant.subtract(nbrApres).rename('dNBR');

// ---------------------------------------------------------------------
// 5. Classes de sévérité (seuils USGS, Key & Benson 2006)
// 0,10–0,27 faible | 0,27–0,44 modérée-faible
// 0,44–0,66 modérée-forte | > 0,66 forte
// Limite : ces seuils ont été calibrés pour les forêts nord-américaines ;
// en contexte méditerranéen agricole, le seuil de 0,10 capte aussi des
// changements non liés au feu (voir sections 8 et 9).
// ---------------------------------------------------------------------
var brule = dnbr.gte(0.10);
// Somme de seuils : même résultat qu'une chaîne de .where(), mais plus
// léger en mémoire (évite l'erreur "memory capacity exceeded" à l'affichage).
var classes = dnbr.gte(0.10)
  .add(dnbr.gte(0.27))
  .add(dnbr.gte(0.44))
  .add(dnbr.gte(0.66))
  .updateMask(brule)
  .rename('classe');

// ---------------------------------------------------------------------
// 6. Affichage
// ---------------------------------------------------------------------
var visRGB = {bands: ['B4', 'B3', 'B2'], min: 0, max: 0.3};
var visSWIR = {bands: ['B12', 'B8', 'B4'], min: 0, max: 0.4}; // cicatrice = brun/rouge
var paletteClasses = ['fee08b', 'fdae61', 'f46d43', '7f0000'];

Map.addLayer(avant, visRGB, 'Avant – couleurs naturelles', false);
Map.addLayer(apres, visRGB, 'Après – couleurs naturelles', false);
Map.addLayer(apres, visSWIR, 'Après – fausses couleurs SWIR');
Map.addLayer(dnbr, {min: -0.2, max: 0.9,
  palette: ['1a9850', 'ffffbf', 'fdae61', 'f46d43', 'a50026']}, 'dNBR', false);
Map.addLayer(classes, {min: 1, max: 4, palette: paletteClasses},
  'Classes de sévérité (brutes)', false);

// ---------------------------------------------------------------------
// 7. Surfaces brutes (hectares)
// ---------------------------------------------------------------------
var surfaceHa = ee.Image.pixelArea().divide(10000);

var total = surfaceHa.updateMask(brule).reduceRegion({
  reducer: ee.Reducer.sum(), geometry: zone, scale: 20, maxPixels: 1e10
});
print('Surface totale dNBR ≥ 0,10 (ha)', total);

var parClasse = surfaceHa.addBands(classes).reduceRegion({
  reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'classe'}),
  geometry: zone, scale: 20, maxPixels: 1e10
});
print('Surface par classe (ha) : 1 faible … 4 forte', parClasse);

// ---------------------------------------------------------------------
// 8. Nettoyage : suppression des petites taches isolées
// Les taches de moins de 100 pixels (≈ 4 ha à 20 m) sont surtout des
// changements agricoles (vignes, chaumes), pas le feu.
// Attention : connectedPixelCount dépend de l'échelle de calcul. Les
// surfaces ci-dessous sont calculées à 20 m ; sur la carte, l'aspect
// de la couche peut varier selon le niveau de zoom.
// ---------------------------------------------------------------------
var taille = brule.selfMask()
  .connectedPixelCount({maxSize: 256, eightConnected: true});
var bruleNet = taille.gte(100).selfMask();
var classesNet = classes.updateMask(bruleNet);

Map.addLayer(classesNet, {min: 1, max: 4, palette: paletteClasses},
  'Classes de sévérité (nettoyées)');

var totalNet = surfaceHa.updateMask(bruleNet).reduceRegion({
  reducer: ee.Reducer.sum(), geometry: zone, scale: 20, maxPixels: 1e10
});
print('Surface totale nettoyée (ha)', totalNet);

var parClasseNet = surfaceHa.addBands(classesNet).reduceRegion({
  reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'classe'}),
  geometry: zone, scale: 20, maxPixels: 1e10
});
print('Surface par classe nettoyée (ha)', parClasseNet);

// ---------------------------------------------------------------------
// 9. Comparaison avec un produit indépendant : MODIS MCD64A1 (500 m)
// BurnDate = jour de l'année du brûlage (0 = non brûlé).
// 5 août 2025 = jour 217 ; on garde jusqu'au jour 243 (31 août).
// Le périmètre EFFIS n'était pas téléchargeable (erreur serveur) le
// 28/11/2026 ; MCD64A1 sert de référence indépendante.
// Il s'agit d'une comparaison entre deux produits, pas d'une validation
// par une vérité terrain.
// ---------------------------------------------------------------------
var mcd = ee.ImageCollection('MODIS/061/MCD64A1')
  .filterDate('2025-08-01', '2025-09-01');
print('Images MCD64A1 août 2025', mcd.size());

var jour = mcd.first().select('BurnDate').clip(zone);
var modisBrule = jour.gte(217).and(jour.lte(243)).selfMask();
Map.addLayer(modisBrule, {palette: ['2166ac']}, 'MODIS MCD64A1', false);

var m = modisBrule.unmask(0);
var s = bruleNet.unmask(0);
var comparaison = ee.Image.cat([
  surfaceHa.updateMask(m).rename('modis_total'),
  surfaceHa.updateMask(s.and(m)).rename('accord'),
  surfaceHa.updateMask(s.and(m.not())).rename('s2_seul'),
  surfaceHa.updateMask(m.and(s.not())).rename('modis_seul')
]).reduceRegion({
  reducer: ee.Reducer.sum(), geometry: zone, scale: 20, maxPixels: 1e10
});
print('Comparaison Sentinel-2 / MODIS (ha)', comparaison);

// Indices d'accord : Dice = 2A / (S2 + MODIS) ; IoU = A / (S2 ∪ MODIS)
var accord = ee.Number(comparaison.get('accord'));
var s2Total = accord.add(ee.Number(comparaison.get('s2_seul')));
var modisTotal = ee.Number(comparaison.get('modis_total'));
var union = s2Total.add(ee.Number(comparaison.get('modis_seul')));
print('Dice', accord.multiply(2).divide(s2Total.add(modisTotal)));
print('IoU (Jaccard)', accord.divide(union));

// Répartition par classe de la surface détectée par Sentinel-2 seul
// (si collée au bord de la cicatrice : bordures peu sévères que MODIS
// ne voit pas ; si dispersée : bruit agricole résiduel)
var s2Seul = s.and(m.not());
Map.addLayer(s2Seul.selfMask(), {palette: ['ff00ff']}, 'Sentinel-2 seul', false);
var parClasseS2Seul = surfaceHa.updateMask(s2Seul).addBands(classesNet)
  .reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'classe'}),
    geometry: zone, scale: 20, maxPixels: 1e10
  });
print('Sentinel-2 seul, par classe (ha)', parClasseS2Seul);

// ---------------------------------------------------------------------
// 10. Exports vers Google Drive (Lambert-93), à lancer dans l'onglet Tasks
// Dossier au nom unique pour éviter un dossier partagé en lecture seule.
// ---------------------------------------------------------------------
Export.image.toDrive({
  image: dnbr.toFloat(),
  description: 'dNBR_Aude_2025',
  folder: 'GEE_Aude_irem',
  region: zone,
  scale: 20,
  crs: 'EPSG:2154',
  maxPixels: 1e10
});

Export.image.toDrive({
  image: classesNet.toByte(),
  description: 'Classes_severite_nettoyees_Aude_2025',
  folder: 'GEE_Aude_irem',
  region: zone,
  scale: 20,
  crs: 'EPSG:2154',
  maxPixels: 1e10
});
