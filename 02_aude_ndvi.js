// =====================================================================
// Projet : Incendie de l'Aude (Corbières), août 2025
// Script 2/3 : Reprise de la végétation (série temporelle NDVI)
// Auteure : Irem Çağbayır
// À coller dans le Code Editor : https://code.earthengine.google.com
//
// Question : la végétation se rétablit-elle plus lentement là où le feu
// a été le plus sévère ?
//
// Données :
//   - Sentinel-2 L2A (COPERNICUS/S2_SR_HARMONIZED)
//   - Cloud Score+ (GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED) : masque nuages
//   - ESA WorldCover 2021 (ESA/WorldCover/v200) : végétation naturelle
// =====================================================================

// ---------------------------------------------------------------------
// 1. Paramètres
// ---------------------------------------------------------------------
var zone = ee.Geometry.Rectangle([2.58, 42.93, 2.94, 43.15]);
Map.centerObject(zone, 11);

var DEBUT_SERIE = ee.Date('2024-07-01'); // un an avant le feu (référence)
var N_MOIS = 28;                         // juillet 2024 → octobre 2026
var SEUIL_CS = 0.60;                     // Cloud Score+ : pixel gardé si cs_cdf ≥ 0,60
var ECHELLE_STATS = 60;                  // m ; 60 m pour que les calculs restent rapides

// ---------------------------------------------------------------------
// 2. Classes de sévérité : mêmes paramètres que le script 1
// (recalculées ici pour que le script soit autonome)
// ---------------------------------------------------------------------
function masquerNuagesSCL(img) {
  var scl = img.select('SCL');
  var masque = scl.neq(0).and(scl.neq(1)).and(scl.neq(3))
    .and(scl.neq(8)).and(scl.neq(9)).and(scl.neq(10)).and(scl.neq(11));
  return img.select(['B8', 'B12']).updateMask(masque).divide(10000);
}

function compositeSCL(debut, fin) {
  return ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(zone)
    .filterDate(debut, fin)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 30))
    .map(masquerNuagesSCL)
    .median()
    .clip(zone);
}

var nbrAvant = compositeSCL('2025-07-01', '2025-08-05').normalizedDifference(['B8', 'B12']);
var nbrApres = compositeSCL('2025-08-15', '2025-09-15').normalizedDifference(['B8', 'B12']);
var dnbr = nbrAvant.subtract(nbrApres).rename('dNBR');

var brule = dnbr.gte(0.10);
var classes = dnbr.gte(0.10).add(dnbr.gte(0.27)).add(dnbr.gte(0.44)).add(dnbr.gte(0.66))
  .updateMask(brule);
var bruleNet = brule.selfMask()
  .connectedPixelCount({maxSize: 256, eightConnected: true})
  .gte(100).selfMask();
var classesNet = classes.updateMask(bruleNet);

// ---------------------------------------------------------------------
// 3. Strates d'analyse
// On garde uniquement la végétation naturelle (WorldCover : 10 arbres,
// 20 arbustes, 30 prairies). Les vignes et cultures sont exclues :
// leur NDVI suit le calendrier agricole, pas la reprise après feu.
// Témoin : végétation naturelle non brûlée, à plus de 500 m du feu.
// ---------------------------------------------------------------------
var worldcover = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map');
var vegNat = worldcover.eq(10).or(worldcover.eq(20)).or(worldcover.eq(30));

var procheDuFeu = bruleNet.unmask(0).focalMax({radius: 500, units: 'meters'});
var temoin = vegNat.and(dnbr.lt(0.10)).and(procheDuFeu.not()).clip(zone);
var classesVeg = classesNet.updateMask(vegNat);

var NOMS = ['Temoin', 'Faible', 'Moderee_faible', 'Moderee_forte', 'Forte'];
var COULEURS = ['2c7bb6', 'd4a017', 'fdae61', 'f46d43', '7f0000'];

Map.addLayer(temoin.selfMask(), {palette: ['2c7bb6']}, 'Témoin (non brûlé)', false);
Map.addLayer(classesVeg, {min: 1, max: 4,
  palette: ['fee08b', 'fdae61', 'f46d43', '7f0000']}, 'Classes – végétation naturelle');

// ---------------------------------------------------------------------
// 4. Sentinel-2 avec masque Cloud Score+
// ---------------------------------------------------------------------
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');

var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
  .filterBounds(zone)
  .filterDate(DEBUT_SERIE, DEBUT_SERIE.advance(N_MOIS, 'month'))
  .linkCollection(csPlus, ['cs_cdf'])
  .map(function(img) {
    return img.updateMask(img.select('cs_cdf').gte(SEUIL_CS))
      .normalizedDifference(['B8', 'B4']).rename('NDVI')
      .copyProperties(img, ['system:time_start']);
  });

// ---------------------------------------------------------------------
// 5. Composites mensuels : NDVI médian par strate
// ---------------------------------------------------------------------
var mensuel = ee.ImageCollection.fromImages(
  ee.List.sequence(0, N_MOIS - 1).map(function(i) {
    var d0 = DEBUT_SERIE.advance(ee.Number(i), 'month');
    var col = s2.filterDate(d0, d0.advance(1, 'month'));
    var ndvi = col.median();
    var strates = ee.Image.cat([
      ndvi.updateMask(temoin),
      ndvi.updateMask(classesVeg.eq(1)),
      ndvi.updateMask(classesVeg.eq(2)),
      ndvi.updateMask(classesVeg.eq(3)),
      ndvi.updateMask(classesVeg.eq(4))
    ]).rename(NOMS);
    var vide = ee.Image.constant([0, 0, 0, 0, 0]).rename(NOMS).updateMask(0);
    return ee.Image(ee.Algorithms.If(col.size().gt(0), strates, vide))
      .set('system:time_start', d0.millis())
      .set('mois', d0.format('YYYY-MM'))
      .set('n_images', col.size());
  })
);

// Moyenne régionale de chaque strate, mois par mois
var stats = ee.FeatureCollection(mensuel.map(function(img) {
  var moy = img.reduceRegion({
    reducer: ee.Reducer.mean(), geometry: zone,
    scale: ECHELLE_STATS, maxPixels: 1e10, bestEffort: true
  });
  return ee.Feature(null, moy)
    .set('system:time_start', img.get('system:time_start'))
    .set('mois', img.get('mois'))
    .set('n_images', img.get('n_images'));
}));

// Écart à la strate témoin : retire l'effet des saisons (sécheresse d'été)
var CLASSES = NOMS.slice(1);
var ecarts = stats.map(function(f) {
  var t = f.get('Temoin');
  var props = CLASSES.map(function(nom) {
    var v = f.get(nom);
    return ee.Algorithms.If(ee.Algorithms.IsEqual(v, null), null,
      ee.Algorithms.If(ee.Algorithms.IsEqual(t, null), null,
        ee.Number(v).subtract(ee.Number(t))));
  });
  return ee.Feature(null, ee.Dictionary.fromLists(CLASSES, props))
    .set('system:time_start', f.get('system:time_start'))
    .set('mois', f.get('mois'));
});

// ---------------------------------------------------------------------
// 6. Graphiques (bouton ↗ en haut à droite pour télécharger en CSV/PNG)
// ---------------------------------------------------------------------
print(ui.Chart.feature.byFeature({
  features: stats, xProperty: 'system:time_start', yProperties: NOMS
}).setChartType('LineChart').setOptions({
  title: 'NDVI moyen mensuel par classe de sévérité (feu : 5 août 2025)',
  vAxis: {title: 'NDVI'}, hAxis: {title: 'Mois', format: 'MM/yy'},
  colors: COULEURS, lineWidth: 2, pointSize: 3, interpolateNulls: true
}));

print(ui.Chart.feature.byFeature({
  features: ecarts, xProperty: 'system:time_start', yProperties: CLASSES
}).setChartType('LineChart').setOptions({
  title: 'Écart de NDVI au témoin non brûlé (0 = même NDVI que le témoin)',
  vAxis: {title: 'NDVI classe − NDVI témoin'}, hAxis: {title: 'Mois', format: 'MM/yy'},
  colors: COULEURS.slice(1), lineWidth: 2, pointSize: 3, interpolateNulls: true
}));

// ---------------------------------------------------------------------
// 7. Taux de reprise
// Reprise = (écart actuel − écart après feu) / (écart avant feu − écart après feu)
// 0 % = pas de reprise depuis septembre 2025 ; 100 % = retour à l'état d'avant.
// Avant = juillet 2025 ; après = septembre 2025 ; actuel = octobre 2026.
// ---------------------------------------------------------------------
function ecartDuMois(mois) {
  return ee.Feature(ecarts.filter(ee.Filter.eq('mois', mois)).first());
}
var avant = ecartDuMois('2025-07');
var apres = ecartDuMois('2025-09');
var actuel = ecartDuMois('2026-10');

var reprise = ee.Dictionary.fromLists(CLASSES, CLASSES.map(function(nom) {
  var a = ee.Number(avant.get(nom));
  var p = ee.Number(apres.get(nom));
  var c = ee.Number(actuel.get(nom));
  return c.subtract(p).divide(a.subtract(p)).multiply(100).round();
}));
print('Taux de reprise en octobre 2026 (%)', reprise);

// Nombre d'images Sentinel-2 par mois (contrôle de qualité)
print('Images par mois', stats.aggregate_array('mois'), stats.aggregate_array('n_images'));

// Surfaces analysées (ha) : végétation naturelle uniquement
var surfaceHa = ee.Image.pixelArea().divide(10000);
print('Surface par strate (ha)', ee.Image.cat([
  surfaceHa.updateMask(temoin).rename('Temoin'),
  surfaceHa.updateMask(classesVeg.eq(1)).rename('Faible'),
  surfaceHa.updateMask(classesVeg.eq(2)).rename('Moderee_faible'),
  surfaceHa.updateMask(classesVeg.eq(3)).rename('Moderee_forte'),
  surfaceHa.updateMask(classesVeg.eq(4)).rename('Forte')
]).reduceRegion({
  reducer: ee.Reducer.sum(), geometry: zone, scale: 20, maxPixels: 1e10
}));
