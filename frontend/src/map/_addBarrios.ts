import L from 'leaflet';

const GEOJSON_PATH = './data/nw25/barrios.geojson';
const OPACITY = 0.5;

export const addBarriosToMap = async (layerGroup: L.LayerGroup) => {
    const json = await (await fetch(GEOJSON_PATH)).json();

    L.geoJSON(json, {
        style: (feature) => ({
            weight: 1,
            color: '#0002',
            fillColor: feature.properties.soundZone,
            fillOpacity: OPACITY,
        }),
        onEachFeature: function (feature, layer) {
            layer.bindTooltip(feature.properties.name, {
                className: 'name-tooltip',
                permanent: true
            });
        }
    }).addTo(layerGroup);
};
