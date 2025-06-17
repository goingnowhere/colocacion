import L from 'leaflet';

export const addLegends = async (map, toggableLayers, visibleLayers) => {
    // Create the sound legend
    let soundLegend = L.control({ position: 'bottomleft' });
    soundLegend.onAdd = function (map) {
        var div = L.DomUtil.create('div', 'legend');
        div.innerHTML = `
            <button>Sound Legend</button>
            <img src="./img/soundlegend.png" alt="legend" />
        `
        return div;
    };

    const layerLegendsMap = {
        Barrios: soundLegend,
        Sound: soundLegend,
    }

    const addLayerLegendToMap = (layerName) => {
        const legend = layerLegendsMap[layerName];
        if (legend) {
            map.addControl(legend);
        }
    }

    const removeLayerLegendFromMap = (layerName) => {
        const legend = layerLegendsMap[layerName];
        if (legend) {
            map.removeControl(legend);
        }
    }

    // Toggle what legends to show when layers are made visible
    map.on('overlayadd', (layer) => addLayerLegendToMap(layer.name));

    // Toggle what legends to show when layers are made hidden
    map.on('overlayremove', (layer) => removeLayerLegendFromMap(layer.name));

    visibleLayers.forEach(addLayerLegendToMap)
};
