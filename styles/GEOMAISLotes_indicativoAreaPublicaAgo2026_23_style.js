var size = 0;
var placement = 'point';

var style_GEOMAISLotes_indicativoAreaPublicaAgo2026_23 = function(feature, resolution){
    var context = {
        feature: feature,
        variables: {}
    };
    
    var labelText = ""; 
    var value = feature.get("");
    var labelFont = "11.700000000000001px \'Arial\', sans-serif";
    var labelFill = "#000000";
    var bufferColor = "#fff201";
    var bufferWidth = 2.0999999999999996;
    var textAlign = 'center';
    var offsetX = 0.0;
    var offsetY = 26.0;
    var overflow = false;
    var repeat = 0;
    var placement = 'point';
    if (feature.get("PROPRIEDAD") !== null && resolution > 0 && resolution < 14) {
        labelText = String(feature.get("PROPRIEDAD"));
    }
    var style = [ new ol.style.Style({
        stroke: new ol.style.Stroke({color: 'rgba(0,0,0,1.0)', lineDash: [8.74,1.748], lineCap: 'butt', lineJoin: 'miter', width: 1.748}),fill: new ol.style.Fill({color: 'rgba(0,0,0,0.43529411764705883)'}),
        text: createTextStyle(feature, resolution, labelText, labelFont,
                              labelFill, placement, bufferColor,
                              bufferWidth, textAlign, offsetX, offsetY, overflow, repeat)
    })];

    return style;
};
