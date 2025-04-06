import L from 'leaflet';

export const addLegends = async (map, toggableLayers, visibleLayers) => {
    // Create the sound legend
    let soundLegend = L.control({ position: 'bottomright' });
    soundLegend.onAdd = function (map) {
        var div = L.DomUtil.create('div', 'legend');
        div.innerHTML +=
            '<a target="blank" href="https://docs.google.com/document/d/1JjJArPpIsX-F82Xmcr2Y2dSPHtu2TjGTeYbP4ASkOWY"><img src="./img/soundlegend.png" alt="legend" width="150" height="165"></a>';
        return div;
    };

    // Toggle what legends to show when layers are made visible
    map.on('overlayadd', function (eventLayer) {
        switch (eventLayer.name) {
            case 'Sound':
                soundLegend.addTo(map);
                break;
        }
    });

    // Toggle what legends to show when layers are made hidden
    map.on('overlayremove', function (eventLayer) {
        switch (eventLayer.name) {
            case 'Sound':
                map.removeControl(soundLegend);
                break;
        }
    });

    // Add all toggable layers as a control to the map
    L.control.layers(undefined, toggableLayers, { position: 'bottomright' }).addTo(map);

    // Add scale indicator to the UI
    L.control.scale({ metric: true, imperial: false, position: 'bottomright' }).addTo(map);
};
