import L from 'leaflet';

const NODE_GEOJSON_PATH = './data/nw25/power-nodes.geojson';
const NODE_SIZE = 15;

export async function addPowerToMap(layerGroup: L.LayerGroup) {
    const nodesJson = await (await fetch(NODE_GEOJSON_PATH)).json();
    addNodesToMap(nodesJson.features, layerGroup);
};

function addNodesToMap(features: any[], layerGroup: L.LayerGroup) {
    for (const feature of features) {
        const coordinates = feature.geometry.coordinates[0]?.toReversed();
        if (!coordinates) {
            continue;
        }

        const icon = L.divIcon({
            className: 'power-node',
            html: '<div></div>',
            iconSize: [NODE_SIZE, NODE_SIZE],
            iconAnchor: [NODE_SIZE / 2, NODE_SIZE / 2],
        });
        const nodeDataHtml = JSON.stringify(feature.properties, null, 2).replace(/\n/g, '<br>')

        L.marker(coordinates, { icon })
            .bindTooltip(nodeDataHtml, {
                className: 'name-tooltip',
            })
            .addTo(layerGroup);
    }
}
