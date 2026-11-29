// =====================================================================
// Projet : Incendie de l'Aude (Corbières), août 2025
// Script 3/3 : Occupation du sol avant le feu (Random Forest)
//              et croisement avec la sévérité du brûlage
// Auteure : Irem Çağbayır
// À coller dans le Code Editor : https://code.earthengine.google.com
//
// Question : quels types de végétation ont brûlé, et avec quelle sévérité ?
//
// Données :
//   - Sentinel-2 L2A (COPERNICUS/S2_SR_HARMONIZED) + Cloud Score+
//   - SRTM 30 m (USGS/SRTMGL1_003) : altitude et pente
//   - Points d'entraînement : photo-interprétation sur les composites
//     Sentinel-2 d'avant le feu ; points « vignes » et « cultures »
//     vérifiés avec le Registre parcellaire graphique (RPG, IGN).
//     Les points ont été figés avant l'évaluation finale.
//
// Résultats obtenus (exécution du 29/11/2026) :
//   - 209 points (forêt 40, garrigue 40, vignes 42, cultures 47, bâti 40)
//   - Validation croisée en 5 plis : précision globale 0,78 ; kappa 0,72
//   - Forêt brûlée en sévérité forte : 80 % (garrigue : 23 %)
//   - Taux de brûlage dans la zone atteignable (feu + couronne de 1 km) :
//     garrigue 34 %, forêt 27 %, cultures 24 %, vignes 8 %, bâti 4 %
//     (moyenne 28 %)
//
// UTILISATION
// Les points d'entraînement sont définis au début du fichier
// (code généré depuis les « Imports » du Code Editor). Coller tout le
// fichier dans un nouveau script et cliquer sur Run.
// Pour dessiner ses propres points : supprimer ces définitions, créer
// les couches foret, garrigue, vignes, cultures, bati (voir section 3).
// =====================================================================

// ---------------------------------------------------------------------
// 0. Points d'entraînement (209), générés depuis les « Imports »
// ---------------------------------------------------------------------
var foret = /* color: #d63000 */ee.FeatureCollection(
        [ee.Feature(
            ee.Geometry.Point([2.8280770707952474, 42.95549674553981]),
            {
              "system:index": "0"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8766572404729818, 42.950722389334075]),
            {
              "system:index": "1"
            }),
        ee.Feature(
            ee.Geometry.Point([2.904024199644928, 42.93335583492516]),
            {
              "system:index": "2"
            }),
        ee.Feature(
            ee.Geometry.Point([2.761401720735459, 42.95523519541788]),
            {
              "system:index": "3"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7885487941406506, 42.93972536295025]),
            {
              "system:index": "4"
            }),
        ee.Feature(
            ee.Geometry.Point([2.844050792086663, 42.93686335283513]),
            {
              "system:index": "5"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8867554820755004, 42.97132087244307]),
            {
              "system:index": "6"
            }),
        ee.Feature(
            ee.Geometry.Point([2.848509609985923, 42.988499275115]),
            {
              "system:index": "7"
            }),
        ee.Feature(
            ee.Geometry.Point([2.871118553596963, 42.99433993631714]),
            {
              "system:index": "8"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8301962425420513, 43.002220004288276]),
            {
              "system:index": "9"
            }),
        ee.Feature(
            ee.Geometry.Point([2.673339807084276, 43.113975430157105]),
            {
              "system:index": "10"
            }),
        ee.Feature(
            ee.Geometry.Point([2.5867206905430384, 43.09982670776854]),
            {
              "system:index": "11"
            }),
        ee.Feature(
            ee.Geometry.Point([2.620331771561002, 43.06873375320649]),
            {
              "system:index": "12"
            }),
        ee.Feature(
            ee.Geometry.Point([2.742293530920268, 43.07479582453999]),
            {
              "system:index": "13"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7472322426006412, 43.095768875010876]),
            {
              "system:index": "14"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6938110619716005, 43.066606829642176]),
            {
              "system:index": "15"
            }),
        ee.Feature(
            ee.Geometry.Point([2.709270117482263, 43.06484409793413]),
            {
              "system:index": "16"
            }),
        ee.Feature(
            ee.Geometry.Point([2.635136281917787, 43.0563922346426]),
            {
              "system:index": "17"
            }),
        ee.Feature(
            ee.Geometry.Point([2.5992139920619506, 43.04361266664899]),
            {
              "system:index": "18"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6008468623288694, 43.01707943123235]),
            {
              "system:index": "19"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6504931366600415, 42.9912709491264]),
            {
              "system:index": "20"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7370393846296626, 42.98650185697054]),
            {
              "system:index": "21"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7914824476727107, 42.9822737160638]),
            {
              "system:index": "22"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8816237370314335, 43.10701503606598]),
            {
              "system:index": "23"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9076094921434548, 43.14093116881723]),
            {
              "system:index": "24"
            }),
        ee.Feature(
            ee.Geometry.Point([2.74108559264866, 43.12844463807099]),
            {
              "system:index": "25"
            }),
        ee.Feature(
            ee.Geometry.Point([2.635691819989292, 43.14551710900949]),
            {
              "system:index": "26"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6688928486382357, 42.93809467501103]),
            {
              "system:index": "27"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6412553669487826, 42.95160384420086]),
            {
              "system:index": "28"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6899944138773124, 42.98556554378438]),
            {
              "system:index": "29"
            }),
        ee.Feature(
            ee.Geometry.Point([2.779083365403321, 43.00484826850834]),
            {
              "system:index": "30"
            }),
        ee.Feature(
            ee.Geometry.Point([2.693147520916699, 43.02472119421646]),
            {
              "system:index": "31"
            }),
        ee.Feature(
            ee.Geometry.Point([2.582455685420846, 43.00306013697044]),
            {
              "system:index": "32"
            }),
        ee.Feature(
            ee.Geometry.Point([2.850778890169008, 43.08830142864172]),
            {
              "system:index": "33"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7920362165475066, 43.13548697492113]),
            {
              "system:index": "34"
            }),
        ee.Feature(
            ee.Geometry.Point([2.787346923718945, 43.03720693606113]),
            {
              "system:index": "35"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9053668411950273, 43.06591550377882]),
            {
              "system:index": "36"
            }),
        ee.Feature(
            ee.Geometry.Point([2.931941825478863, 43.0283977211616]),
            {
              "system:index": "37"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8245827084878172, 43.05807764507758]),
            {
              "system:index": "38"
            }),
        ee.Feature(
            ee.Geometry.Point([2.722018711339964, 42.955402953775106]),
            {
              "system:index": "39"
            })]),
    garrigue = /* color: #98ff00 */ee.FeatureCollection(
        [ee.Feature(
            ee.Geometry.Point([2.8867615417849546, 43.00914603616121]),
            {
              "system:index": "0"
            }),
        ee.Feature(
            ee.Geometry.Point([2.889606177499058, 42.99118588903437]),
            {
              "system:index": "1"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9017622803269205, 42.98159554938023]),
            {
              "system:index": "2"
            }),
        ee.Feature(
            ee.Geometry.Point([2.928885523389173, 42.969840157818744]),
            {
              "system:index": "3"
            }),
        ee.Feature(
            ee.Geometry.Point([2.929724116024026, 42.957290948722786]),
            {
              "system:index": "4"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8924452508265297, 42.95225675205456]),
            {
              "system:index": "5"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9144893139329175, 42.94926449912454]),
            {
              "system:index": "6"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9315191344925706, 42.933016350812686]),
            {
              "system:index": "7"
            }),
        ee.Feature(
            ee.Geometry.Point([2.65123803116484, 42.975727176343256]),
            {
              "system:index": "8"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6177055216845124, 42.99668793037217]),
            {
              "system:index": "9"
            }),
        ee.Feature(
            ee.Geometry.Point([2.5945978063450337, 42.97787470496655]),
            {
              "system:index": "10"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6167502195074688, 42.96667940034453]),
            {
              "system:index": "11"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8684140285219506, 42.98516726535205]),
            {
              "system:index": "12"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8634849151685904, 43.00512387108115]),
            {
              "system:index": "13"
            }),
        ee.Feature(
            ee.Geometry.Point([2.876288599126493, 43.023698263394444]),
            {
              "system:index": "14"
            }),
        ee.Feature(
            ee.Geometry.Point([2.828798014430438, 43.0194485594826]),
            {
              "system:index": "15"
            }),
        ee.Feature(
            ee.Geometry.Point([2.846296022921795, 43.03695510257196]),
            {
              "system:index": "16"
            }),
        ee.Feature(
            ee.Geometry.Point([2.835499849966445, 43.03700846263554]),
            {
              "system:index": "17"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8067917909418494, 43.043666518794886]),
            {
              "system:index": "18"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6604210464247258, 43.097603324511304]),
            {
              "system:index": "19"
            }),
        ee.Feature(
            ee.Geometry.Point([2.64862997135904, 43.099008570883676]),
            {
              "system:index": "20"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6317160361321568, 43.10421687690019]),
            {
              "system:index": "21"
            }),
        ee.Feature(
            ee.Geometry.Point([2.5952017389506388, 43.12463798064035]),
            {
              "system:index": "22"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6111317123786026, 43.13862785323548]),
            {
              "system:index": "23"
            }),
        ee.Feature(
            ee.Geometry.Point([2.751020704130327, 43.14075647280039]),
            {
              "system:index": "24"
            }),
        ee.Feature(
            ee.Geometry.Point([2.797886095665061, 43.14506025579333]),
            {
              "system:index": "25"
            }),
        ee.Feature(
            ee.Geometry.Point([2.84283129842565, 43.14571471571464]),
            {
              "system:index": "26"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8232363710944863, 43.143435696818884]),
            {
              "system:index": "27"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7967743253709543, 43.14155087992789]),
            {
              "system:index": "28"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7051465729384416, 43.10237758438888]),
            {
              "system:index": "29"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7378307202696783, 43.05752568515515]),
            {
              "system:index": "30"
            }),
        ee.Feature(
            ee.Geometry.Point([2.78836594341501, 43.06150750755984]),
            {
              "system:index": "31"
            }),
        ee.Feature(
            ee.Geometry.Point([2.861607952789589, 43.06897109596517]),
            {
              "system:index": "32"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9152766330621294, 43.07658357224178]),
            {
              "system:index": "33"
            }),
        ee.Feature(
            ee.Geometry.Point([2.695082192188365, 43.04572113115108]),
            {
              "system:index": "34"
            }),
        ee.Feature(
            ee.Geometry.Point([2.726424988244349, 43.008902398234916]),
            {
              "system:index": "35"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7377732705317115, 42.972570514008]),
            {
              "system:index": "36"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8627473426384986, 43.12059092804024]),
            {
              "system:index": "37"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7943642982541217, 42.97464523004519]),
            {
              "system:index": "38"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6014446884975984, 42.93412348675272]),
            {
              "system:index": "39"
            })]),
    vignes = /* color: #0b4a8b */ee.FeatureCollection(
        [ee.Feature(
            ee.Geometry.Point([2.830392325446245, 43.01558521921476]),
            {
              "system:index": "0"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8443704793502445, 43.025493944072814]),
            {
              "system:index": "1"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8600278136451784, 43.017819116609665]),
            {
              "system:index": "2"
            }),
        ee.Feature(
            ee.Geometry.Point([2.857516028073963, 43.00535257681272]),
            {
              "system:index": "3"
            }),
        ee.Feature(
            ee.Geometry.Point([2.935971784447755, 43.00806769458039]),
            {
              "system:index": "4"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9192777155390637, 43.013339673610965]),
            {
              "system:index": "5"
            }),
        ee.Feature(
            ee.Geometry.Point([2.830789271540959, 42.96368555215805]),
            {
              "system:index": "6"
            }),
        ee.Feature(
            ee.Geometry.Point([2.851450037290326, 42.96901742779202]),
            {
              "system:index": "7"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8316604746932583, 42.97633763861784]),
            {
              "system:index": "8"
            }),
        ee.Feature(
            ee.Geometry.Point([2.708588680586672, 42.969597582712865]),
            {
              "system:index": "9"
            }),
        ee.Feature(
            ee.Geometry.Point([2.828399616779289, 42.939057356559026]),
            {
              "system:index": "10"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8256597717500753, 42.946145790725865]),
            {
              "system:index": "11"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8538528318727874, 42.95109254820274]),
            {
              "system:index": "12"
            }),
        ee.Feature(
            ee.Geometry.Point([2.860953967684159, 42.947664108073795]),
            {
              "system:index": "13"
            }),
        ee.Feature(
            ee.Geometry.Point([2.728902897267198, 43.128289249055946]),
            {
              "system:index": "14"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7167231109014445, 43.14717103416804]),
            {
              "system:index": "15"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8087171663678223, 43.139809139073904]),
            {
              "system:index": "16"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8537164326252507, 43.13855653487127]),
            {
              "system:index": "17"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8741086126255766, 43.13331779907874]),
            {
              "system:index": "18"
            }),
        ee.Feature(
            ee.Geometry.Point([2.843011960754267, 43.120423565171116]),
            {
              "system:index": "19"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8262505343408817, 43.10402592170111]),
            {
              "system:index": "20"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8425367334087914, 43.0914743761296]),
            {
              "system:index": "21"
            }),
        ee.Feature(
            ee.Geometry.Point([2.673378354461846, 43.03923662478005]),
            {
              "system:index": "22"
            }),
        ee.Feature(
            ee.Geometry.Point([2.906894862970617, 43.05157647102767]),
            {
              "system:index": "23"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9277428984674136, 43.08220059083115]),
            {
              "system:index": "24"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9161374608648494, 43.096428855989465]),
            {
              "system:index": "25"
            }),
        ee.Feature(
            ee.Geometry.Point([2.793151265502436, 43.08577277768927]),
            {
              "system:index": "26"
            }),
        ee.Feature(
            ee.Geometry.Point([2.738575119151694, 43.049762001564545]),
            {
              "system:index": "27"
            }),
        ee.Feature(
            ee.Geometry.Point([2.814804102058588, 43.0474864965955]),
            {
              "system:index": "28"
            }),
        ee.Feature(
            ee.Geometry.Point([2.766864827037079, 43.01036946597058]),
            {
              "system:index": "29"
            }),
        ee.Feature(
            ee.Geometry.Point([2.858241109126003, 43.02206115233741]),
            {
              "system:index": "30"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7553715409968316, 43.10148331152374]),
            {
              "system:index": "31"
            }),
        ee.Feature(
            ee.Geometry.Point([2.882208811025646, 43.05016674046238]),
            {
              "system:index": "32"
            }),
        ee.Feature(
            ee.Geometry.Point([2.668650669599013, 43.042474852563515]),
            {
              "system:index": "33"
            }),
        ee.Feature(
            ee.Geometry.Point([2.656522133842576, 43.04271595615208]),
            {
              "system:index": "34"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6557335273971105, 43.04862304991628]),
            {
              "system:index": "35"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7099697532973455, 42.97068392884782]),
            {
              "system:index": "36"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7436731771116385, 42.96854792933019]),
            {
              "system:index": "37"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8217932762334774, 42.94091277746068]),
            {
              "system:index": "38"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8580151500803685, 42.96902933327766]),
            {
              "system:index": "39"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8464646985238007, 42.97568143354369]),
            {
              "system:index": "40"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8418806413426356, 42.98025298985284]),
            {
              "system:index": "41"
            })]),
    cultures = /* color: #ffc82d */ee.FeatureCollection(
        [ee.Feature(
            ee.Geometry.Point([2.721452651355918, 43.10362248030102]),
            {
              "system:index": "0"
            }),
        ee.Feature(
            ee.Geometry.Point([2.783341413428295, 43.113099312202316]),
            {
              "system:index": "1"
            }),
        ee.Feature(
            ee.Geometry.Point([2.754863023716587, 43.10684181448926]),
            {
              "system:index": "2"
            }),
        ee.Feature(
            ee.Geometry.Point([2.798166219927647, 43.08578491600086]),
            {
              "system:index": "3"
            }),
        ee.Feature(
            ee.Geometry.Point([2.843222127986005, 42.957865183241786]),
            {
              "system:index": "4"
            }),
        ee.Feature(
            ee.Geometry.Point([2.852250415686046, 42.9651239034356]),
            {
              "system:index": "5"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7692843563408287, 42.97818153976907]),
            {
              "system:index": "6"
            }),
        ee.Feature(
            ee.Geometry.Point([2.739972346188604, 42.98248080414766]),
            {
              "system:index": "7"
            }),
        ee.Feature(
            ee.Geometry.Point([2.720300827061255, 43.02996403953074]),
            {
              "system:index": "8"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6685352575958987, 43.04068479243551]),
            {
              "system:index": "9"
            }),
        ee.Feature(
            ee.Geometry.Point([2.927001100533695, 43.09480086270982]),
            {
              "system:index": "10"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8521354982085922, 43.10458485333336]),
            {
              "system:index": "11"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8698481541686283, 43.135724169496804]),
            {
              "system:index": "12"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8366027975900376, 43.13899821898248]),
            {
              "system:index": "13"
            }),
        ee.Feature(
            ee.Geometry.Point([2.797617994123933, 43.12399622578172]),
            {
              "system:index": "14"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7289690239797437, 43.13442767900317]),
            {
              "system:index": "15"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7041764934226453, 43.14605572594599]),
            {
              "system:index": "16"
            }),
        ee.Feature(
            ee.Geometry.Point([2.66267100558351, 43.13990121559439]),
            {
              "system:index": "17"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6121261336759494, 42.960171780955115]),
            {
              "system:index": "18"
            }),
        ee.Feature(
            ee.Geometry.Point([2.59886619311279, 42.98108896699572]),
            {
              "system:index": "19"
            }),
        ee.Feature(
            ee.Geometry.Point([2.5828125926880263, 42.99748043333341]),
            {
              "system:index": "20"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6247018764893726, 43.00901797533328]),
            {
              "system:index": "21"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6448958145023527, 43.02496381060513]),
            {
              "system:index": "22"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6302783628251536, 43.0458259168672]),
            {
              "system:index": "23"
            }),
        ee.Feature(
            ee.Geometry.Point([2.5940200052016227, 43.06436268236576]),
            {
              "system:index": "24"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6011053070324275, 43.11324653401618]),
            {
              "system:index": "25"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6195589050548884, 43.11424903413407]),
            {
              "system:index": "26"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6684720559045783, 43.12270094718964]),
            {
              "system:index": "27"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6820986638976763, 43.10566729675451]),
            {
              "system:index": "28"
            }),
        ee.Feature(
            ee.Geometry.Point([2.724142519896824, 43.07454384617023]),
            {
              "system:index": "29"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8115373514576003, 43.051059324897004]),
            {
              "system:index": "30"
            }),
        ee.Feature(
            ee.Geometry.Point([2.845588921334432, 43.057008332343585]),
            {
              "system:index": "31"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8822582105598293, 43.05551394188625]),
            {
              "system:index": "32"
            }),
        ee.Feature(
            ee.Geometry.Point([2.910280382191064, 43.06425049998852]),
            {
              "system:index": "33"
            }),
        ee.Feature(
            ee.Geometry.Point([2.936412842889524, 43.071556177218994]),
            {
              "system:index": "34"
            }),
        ee.Feature(
            ee.Geometry.Point([2.937551415437567, 43.042568463501645]),
            {
              "system:index": "35"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8882964742743455, 43.02976604736687]),
            {
              "system:index": "36"
            }),
        ee.Feature(
            ee.Geometry.Point([2.85705824598129, 43.00885222311557]),
            {
              "system:index": "37"
            }),
        ee.Feature(
            ee.Geometry.Point([2.830603431719547, 43.013705681791755]),
            {
              "system:index": "38"
            }),
        ee.Feature(
            ee.Geometry.Point([2.789728371182334, 43.00956049168588]),
            {
              "system:index": "39"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8202249542815316, 42.99218045723371]),
            {
              "system:index": "40"
            }),
        ee.Feature(
            ee.Geometry.Point([2.843873050550254, 42.98117098376153]),
            {
              "system:index": "41"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8129908484211485, 42.97666908816659]),
            {
              "system:index": "42"
            }),
        ee.Feature(
            ee.Geometry.Point([2.785512788282656, 42.96510794776602]),
            {
              "system:index": "43"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8150460772619423, 42.93541961065885]),
            {
              "system:index": "44"
            }),
        ee.Feature(
            ee.Geometry.Point([2.863918985980405, 42.946135202890694]),
            {
              "system:index": "45"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8886347964901082, 42.93676515265889]),
            {
              "system:index": "46"
            })]),
    bati = /* color: #00ffff */ee.FeatureCollection(
        [ee.Feature(
            ee.Geometry.Point([2.8532565627979523, 43.01593555119339]),
            {
              "system:index": "0"
            }),
        ee.Feature(
            ee.Geometry.Point([2.849694589226175, 43.01455489688145]),
            {
              "system:index": "1"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8168533799934536, 42.99609190331469]),
            {
              "system:index": "2"
            }),
        ee.Feature(
            ee.Geometry.Point([2.840306927096279, 42.95702716791339]),
            {
              "system:index": "3"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7594877780926064, 42.985293174483964]),
            {
              "system:index": "4"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8601812110878466, 42.96226764410955]),
            {
              "system:index": "5"
            }),
        ee.Feature(
            ee.Geometry.Point([2.852542448299258, 42.96123117404416]),
            {
              "system:index": "6"
            }),
        ee.Feature(
            ee.Geometry.Point([2.922082349273718, 43.05522359045502]),
            {
              "system:index": "7"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9207519736023313, 43.0530284861554]),
            {
              "system:index": "8"
            }),
        ee.Feature(
            ee.Geometry.Point([2.9237989630432493, 43.051648666094124]),
            {
              "system:index": "9"
            }),
        ee.Feature(
            ee.Geometry.Point([2.8363862505357496, 43.11425623534214]),
            {
              "system:index": "10"
            }),
        ee.Feature(
            ee.Geometry.Point([2.808190837047775, 43.10374614285112]),
            {
              "system:index": "11"
            }),
        ee.Feature(
            ee.Geometry.Point([2.770650314138501, 43.10360649786103]),
            {
              "system:index": "12"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6514953286899656, 43.12796016640875]),
            {
              "system:index": "13"
            }),
        ee.Feature(
            ee.Geometry.Point([2.697629731105744, 43.13658474836677]),
            {
              "system:index": "14"
            }),
        ee.Feature(
            ee.Geometry.Point([2.700676720546662, 43.137680813791555]),
            {
              "system:index": "15"
            }),
        ee.Feature(
            ee.Geometry.Point([2.696527675499212, 43.13507925453576]),
            {
              "system:index": "16"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6991884268419852, 43.13589349648803]),
            {
              "system:index": "17"
            }),
        ee.Feature(
            ee.Geometry.Point([2.651987808869203, 43.128753764012075]),
            {
              "system:index": "18"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6640622236864697, 43.08139700113624]),
            {
              "system:index": "19"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6995441567023537, 43.08381178881308]),
            {
              "system:index": "20"
            }),
        ee.Feature(
            ee.Geometry.Point([2.700359548242881, 43.085410283858536]),
            {
              "system:index": "21"
            }),
        ee.Feature(
            ee.Geometry.Point([2.701434119136028, 43.08610351468301]),
            {
              "system:index": "22"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6991716962511525, 43.083223935002685]),
            {
              "system:index": "23"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6633465161790504, 43.05127232718262]),
            {
              "system:index": "24"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6641619077195777, 43.05102144593314]),
            {
              "system:index": "25"
            }),
        ee.Feature(
            ee.Geometry.Point([2.811442415576244, 43.101679785807676]),
            {
              "system:index": "26"
            }),
        ee.Feature(
            ee.Geometry.Point([2.85201352897416, 43.01522755356649]),
            {
              "system:index": "27"
            }),
        ee.Feature(
            ee.Geometry.Point([2.758392124677771, 42.985119127905094]),
            {
              "system:index": "28"
            }),
        ee.Feature(
            ee.Geometry.Point([2.775016462478095, 42.9776257169086]),
            {
              "system:index": "29"
            }),
        ee.Feature(
            ee.Geometry.Point([2.603500644613592, 43.05863454108697]),
            {
              "system:index": "30"
            }),
        ee.Feature(
            ee.Geometry.Point([2.605002681661932, 43.05750570291101]),
            {
              "system:index": "31"
            }),
        ee.Feature(
            ee.Geometry.Point([2.619443454310564, 43.09099383054651]),
            {
              "system:index": "32"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6197438617202318, 43.0898655882817]),
            {
              "system:index": "33"
            }),
        ee.Feature(
            ee.Geometry.Point([2.6203017611953294, 43.091253621826056]),
            {
              "system:index": "34"
            }),
        ee.Feature(
            ee.Geometry.Point([2.634549400993329, 43.10763225421956]),
            {
              "system:index": "35"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7253073404829697, 43.146930581010714]),
            {
              "system:index": "36"
            }),
        ee.Feature(
            ee.Geometry.Point([2.730070943693419, 43.147212380591746]),
            {
              "system:index": "37"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7270668695967393, 43.145177132205454]),
            {
              "system:index": "38"
            }),
        ee.Feature(
            ee.Geometry.Point([2.7220309836971746, 43.14927919353984]),
            {
              "system:index": "39"
            })]);

// ---------------------------------------------------------------------
// 1. Paramètres
// ---------------------------------------------------------------------
var zone = ee.Geometry.Rectangle([2.58, 42.93, 2.94, 43.15]);
Map.centerObject(zone, 11);

var BANDES = ['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B11', 'B12'];
var SEUIL_CS = 0.60;
var GRAINE = 42;          // graine aléatoire : résultats reproductibles

var CLASSES = ['Forêt', 'Garrigue / maquis', 'Vignes', 'Cultures / friches', 'Bâti / sol nu'];
var PALETTE = ['1b5e20', '8bc34a', '7b1fa2', 'ffd54f', '9e9e9e'];

// ---------------------------------------------------------------------
// 2. Prédicteurs : deux saisons avant le feu + relief
// Printemps (avril–mai) et été (juillet) : les vignes et cultures changent
// beaucoup entre les deux saisons, la garrigue et la forêt très peu.
// ---------------------------------------------------------------------
var csPlus = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');

function compositeCS(debut, fin, suffixe) {
  var img = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(zone)
    .filterDate(debut, fin)
    .linkCollection(csPlus, ['cs_cdf'])
    .map(function(i) {
      return i.updateMask(i.select('cs_cdf').gte(SEUIL_CS))
        .select(BANDES).divide(10000);
    })
    .median()
    .clip(zone);
  var ndvi = img.normalizedDifference(['B8', 'B4']).rename('NDVI');
  var noms = BANDES.concat(['NDVI']).map(function(b) { return b + suffixe; });
  return img.addBands(ndvi).rename(noms);
}

var printemps = compositeCS('2025-04-01', '2025-06-01', '_p');
var ete = compositeCS('2025-07-01', '2025-08-05', '_e');

var mnt = ee.Image('USGS/SRTMGL1_003').clip(zone);
var relief = mnt.rename('altitude').addBands(ee.Terrain.slope(mnt).rename('pente'));

var predicteurs = ee.Image.cat([printemps, ete, relief]);

// Couches d'aide à la photo-interprétation
Map.addLayer(ete, {bands: ['B4_e', 'B3_e', 'B2_e'], min: 0, max: 0.25},
  'Été 2025 – couleurs naturelles');
Map.addLayer(ete, {bands: ['B8_e', 'B4_e', 'B3_e'], min: 0, max: 0.4},
  'Été 2025 – fausses couleurs (PIR)', false);
Map.addLayer(printemps, {bands: ['B4_p', 'B3_p', 'B2_p'], min: 0, max: 0.25},
  'Printemps 2025 – couleurs naturelles', false);
Map.addLayer(ete.select('NDVI_e').subtract(printemps.select('NDVI_p')),
  {min: -0.3, max: 0.3, palette: ['b2182b', 'f7f7f7', '2166ac']},
  'Écart NDVI été − printemps', false);

// ---------------------------------------------------------------------
// 3. Points d'entraînement (dessinés dans le Code Editor)
// Créer une couche de géométrie par classe, importée en FeatureCollection,
// avec exactement ces noms : foret, garrigue, vignes, cultures, bati.
// La classe est attribuée ici par le code : aucune propriété à ajouter.
// Objectif : 40 points par classe, répartis sur toute la zone.
// ---------------------------------------------------------------------
var couches = [];
var manquantes = [];

function ajouter(fc, code, nom) {
  couches.push(ee.FeatureCollection(fc).map(function(f) {
    return f.set('classe', code);
  }));
}

if (typeof foret !== 'undefined') { ajouter(foret, 1); } else { manquantes.push('foret'); }
if (typeof garrigue !== 'undefined') { ajouter(garrigue, 2); } else { manquantes.push('garrigue'); }
if (typeof vignes !== 'undefined') { ajouter(vignes, 3); } else { manquantes.push('vignes'); }
if (typeof cultures !== 'undefined') { ajouter(cultures, 4); } else { manquantes.push('cultures'); }
if (typeof bati !== 'undefined') { ajouter(bati, 5); } else { manquantes.push('bati'); }

if (manquantes.length > 0) {
  print('Couches de points manquantes : ' + manquantes.join(', '));
  print('Dessiner les points puis relancer le script (voir section 3).');
} else {
  lancerClassification();
}

// ---------------------------------------------------------------------
// 4. Classification et évaluation
// ---------------------------------------------------------------------
function lancerClassification() {
  var points = ee.FeatureCollection(couches).flatten();
  print('Nombre de points par classe', points.aggregate_histogram('classe'));

  var echantillons = predicteurs.sampleRegions({
    collection: points, properties: ['classe'], scale: 10, geometries: true
  });

  // Validation croisée en 5 plis : chaque point sert une fois à la
  // validation, avec un modèle entraîné sur les 4 autres plis.
  // Plus stable qu'un seul partage 70/30 avec environ 200 points.
  var K = 5;
  var bandes = predicteurs.bandNames();
  var parametresRF = {numberOfTrees: 200, seed: GRAINE};
  var avecPli = echantillons.randomColumn('alea', GRAINE).map(function(f) {
    return f.set('pli', ee.Number(f.get('alea')).multiply(K).floor());
  });
  print('Points par pli', avecPli.aggregate_histogram('pli'));

  var predictionsCV = ee.FeatureCollection(
    ee.List.sequence(0, K - 1).map(function(k) {
      var entr = avecPli.filter(ee.Filter.neq('pli', k));
      var test = avecPli.filter(ee.Filter.eq('pli', k));
      var modele = ee.Classifier.smileRandomForest(parametresRF).train({
        features: entr, classProperty: 'classe', inputProperties: bandes
      });
      return test.classify(modele);
    })
  ).flatten();

  // Modèle final, entraîné sur tous les points, pour la carte
  var rf = ee.Classifier.smileRandomForest(parametresRF).train({
    features: echantillons, classProperty: 'classe', inputProperties: bandes
  });

  var carte = predicteurs.classify(rf).rename('occupation');
  Map.addLayer(carte, {min: 1, max: 5, palette: PALETTE},
    'Occupation du sol (Random Forest)');

  // Matrice de confusion sur tous les points (validation croisée)
  // (lignes = vérité, colonnes = prédiction ; la ligne/colonne 0 est vide)
  var matrice = predictionsCV.errorMatrix('classe', 'classification');
  print('Matrice de confusion (validation croisée, 5 plis)', matrice);
  print('Précision globale', matrice.accuracy());
  print('Kappa', matrice.kappa());
  print('Précision producteur (par classe, 0 = vide)', matrice.producersAccuracy());
  print('Précision utilisateur (par classe, 0 = vide)', matrice.consumersAccuracy());

  // Importance des variables
  print('Importance des variables', ee.Dictionary(rf.explain().get('importance')));

  // -------------------------------------------------------------------
  // 5. Croisement occupation du sol × sévérité
  // Classes de sévérité recalculées comme dans les scripts 1 et 2.
  // -------------------------------------------------------------------
  var dnbr = dnbrScript1();
  var brule = dnbr.gte(0.10);
  var classesSev = dnbr.gte(0.10).add(dnbr.gte(0.27)).add(dnbr.gte(0.44))
    .add(dnbr.gte(0.66)).updateMask(brule);
  var bruleNet = brule.selfMask()
    .connectedPixelCount({maxSize: 256, eightConnected: true})
    .gte(100).selfMask();
  var sevNet = classesSev.updateMask(bruleNet);

  // Code combiné : dizaine = occupation (1–5), unité = sévérité (1–4)
  var code = carte.multiply(10).add(sevNet).rename('code');
  var surfaceHa = ee.Image.pixelArea().divide(10000);
  var croisement = surfaceHa.addBands(code).reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'code'}),
    geometry: zone, scale: 20, maxPixels: 1e10
  });
  print('Surface brûlée par occupation × sévérité (ha) ' +
    '[code 23 = garrigue, sévérité modérée-forte]', croisement);

  // -------------------------------------------------------------------
  // 6. Le feu a-t-il « choisi » certaines occupations du sol ?
  // On compare ce qui a brûlé à ce qui était disponible autour du feu :
  // la surface brûlée + une couronne non brûlée de 1 km autour d'elle.
  // Si une classe brûle beaucoup moins que sa part disponible, le feu
  // l'a évitée ou s'y est arrêté (effet coupe-feu possible).
  // -------------------------------------------------------------------
  var distance = bruleNet.unmask(0)
    .distance(ee.Kernel.euclidean(1000, 'meters'));   // masqué au-delà de 1 km
  var couronne = distance.gt(0);                       // non brûlé, à moins de 1 km
  var brulee = bruleNet.unmask(0).eq(1);

  function surfaceParClasse(masque) {
    return surfaceHa.updateMask(masque).addBands(carte).reduceRegion({
      reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'classe'}),
      geometry: zone, scale: 20, maxPixels: 1e10
    });
  }
  print('Surface brûlée par classe (ha)', surfaceParClasse(brulee));
  print('Couronne non brûlée de 1 km, par classe (ha)', surfaceParClasse(couronne));
  print('Toute la zone d\'étude, par classe (ha)', surfaceParClasse(ee.Image(1)));

  Map.addLayer(couronne.selfMask(), {palette: ['00bcd4']},
    'Couronne non brûlée (1 km)', false);

  // Export de la carte (Lambert-93, 10 m)
  Export.image.toDrive({
    image: carte.toByte(),
    description: 'Occupation_sol_RF_Aude_2025',
    folder: 'GEE_Aude_irem',
    region: zone,
    scale: 10,
    crs: 'EPSG:2154',
    maxPixels: 1e10
  });
}

// dNBR avec les mêmes paramètres que le script 1 (masque SCL)
function dnbrScript1() {
  function masquer(img) {
    var scl = img.select('SCL');
    var m = scl.neq(0).and(scl.neq(1)).and(scl.neq(3))
      .and(scl.neq(8)).and(scl.neq(9)).and(scl.neq(10)).and(scl.neq(11));
    return img.select(['B8', 'B12']).updateMask(m).divide(10000);
  }
  function nbr(debut, fin) {
    return ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
      .filterBounds(zone).filterDate(debut, fin)
      .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 30))
      .map(masquer).median().clip(zone)
      .normalizedDifference(['B8', 'B12']);
  }
  return nbr('2025-07-01', '2025-08-05')
    .subtract(nbr('2025-08-15', '2025-09-15')).rename('dNBR');
}
