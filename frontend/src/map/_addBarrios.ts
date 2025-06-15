import L from 'leaflet';

const GEOJSON_PATH = './data/nw25/barrios.geojson';
const OPACITY = 0.5;
const SOUND_ZONE_COLOR_MAP = {
    red: '#D55E00',
    orange: '#D98E04',
    yellow: '#F0E442',
    green: '#009F73',
    blue: '#56B4E8',
}

export const addBarriosToMap = async (layerGroup: L.LayerGroup) => {
    const json = await (await fetch(GEOJSON_PATH)).json();

    L.geoJSON(json, {
        style: (feature) => ({
            weight: 1,
            color: '#0002',
            fillColor: SOUND_ZONE_COLOR_MAP[feature.properties.soundZone],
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
