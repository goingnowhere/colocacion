import L from 'leaflet';
import { getIcon } from '../utils/getIcon';

const GEOJSON_PATH = './data/nw25/fire-extinguishers.geojson';
const ICON = 'fireext'

export const addFireToMap = async (layerGroup: L.LayerGroup) => {
    const json = await (await fetch(GEOJSON_PATH)).json();
    const icon = getIcon(ICON);

    for (const feature of json['features']) {
        const coordinates = feature.geometry.coordinates.toReversed();
        L.marker(coordinates, { icon })
            .addTo(layerGroup);
    }
};
