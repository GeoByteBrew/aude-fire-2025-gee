// =====================================================================
// Projet : Incendie de l'Aude (Corbières), août 2025
// Étape 2 : Sévérité du brûlage (dNBR) avec Sentinel-2
// Auteure : Irem Çağbayır
// À coller dans le Code Editor : https://code.earthengine.google.com
// =====================================================================

// ---------------------------------------------------------------------
// 1. Zone d'étude
// Rectangle large autour de Ribaute / Saint-Laurent-de-la-Cabrerisse.
// À ajuster après le premier affichage (ou dessiner un polygone avec
// l'outil de dessin et remplacer "zone" par "geometry").
// ---------------------------------------------------------------------
// Version finale : décalée vers l'est pour inclure toute la cicatrice,
// limite est à 2,94 pour exclure l'étang de Bages-Sigean.
var zone = ee.Geometry.Rectangle([2.58, 42.93, 2.94, 43.15]);
Map.centerObject(zone, 11);

// ---------------------------------------------------------------------
// 2. Périodes
// Départ du feu : 5 août 2025 vers 16h, près de Ribaute.
// Avant : juillet jusqu'au 4 août. Après : mi-août à mi-septembre.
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
// ---------------------------------------------------------------------
var brule = dnbr.gte(0.10);
// Somme de seuils (plus léger en mémoire qu'une chaîne de .where())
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
Map.addLayer(avant, visRGB, 'Avant – couleurs naturelles', false);
Map.addLayer(apres, visRGB, 'Après – couleurs naturelles', false);
Map.addLayer(apres, visSWIR, 'Après – fausses couleurs SWIR');
Map.addLayer(dnbr, {min: -0.2, max: 0.9,
  palette: ['1a9850', 'ffffbf', 'fdae61', 'f46d43', 'a50026']}, 'dNBR', false);
Map.addLayer(classes, {min: 1, max: 4,
  palette: ['fee08b', 'fdae61', 'f46d43', '7f0000']}, 'Classes de sévérité');

// ---------------------------------------------------------------------
// 7. Surfaces (hectares)
// Valeur officielle relayée par la presse : environ 16 000 ha.
// Si le total est bien plus grand, des changements non liés au feu
// (vignes, chaumes, sécheresse d'été) dépassent sans doute le seuil
// de 0,10 : c'est un point d'analyse intéressant pour le rapport.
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
// 7b. Nettoyage : suppression des petites taches isolées
// Les taches de moins de 100 pixels (≈ 4 ha à 20 m) sont surtout des
// changements agricoles (vignes, chaumes), pas le feu.
// Résultat (28/11/2026) : 16 135 ha → 14 200 ha ; 99,6 % de la baisse
// vient de la classe 1, les classes 3 et 4 sont inchangées.
// ---------------------------------------------------------------------
var taille = brule.selfMask()
  .connectedPixelCount({maxSize: 256, eightConnected: true});
var bruleNet = taille.gte(100).selfMask();
var classesNet = classes.updateMask(bruleNet);

Map.addLayer(classesNet, {min: 1, max: 4,
  palette: ['fee08b', 'fdae61', 'f46d43', '7f0000']}, 'Classes – nettoyées');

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
// (Le périmètre EFFIS n'était pas téléchargeable le 28/11/2026.)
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

// Répartition par classe de la surface détectée par Sentinel-2 seul
var s2Seul = s.and(m.not());
Map.addLayer(s2Seul.selfMask(), {palette: ['ff00ff']}, 'Sentinel-2 seul', false);
var parClasseS2Seul = surfaceHa.updateMask(s2Seul).addBands(classesNet)
  .reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'classe'}),
    geometry: zone, scale: 20, maxPixels: 1e10
  });
print('Sentinel-2 seul, par classe (ha)', parClasseS2Seul);

// ---------------------------------------------------------------------
// 8. Export vers Google Drive (Lambert-93), à lancer dans l'onglet Tasks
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
