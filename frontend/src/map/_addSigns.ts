import L from 'leaflet';
import { CenteredIcon } from './_addPOI';

const GEOJSON_PATH = './data/nw25/signs.geojson';
const ICON_PATH = './img/icons/hammer.png';
const SIZE = 200;

export const addSignsToMap = async (layerGroup: L.LayerGroup) => {
    const json = await (await fetch(GEOJSON_PATH)).json();
    const icon = new CenteredIcon({ iconUrl: ICON_PATH });
    const imageStyle = `max-width: ${SIZE}px; max-height: ${SIZE}px; display: block; margin: auto;`;

    for (const feature of json['features']) {
        // Add the marker
        const coordinates = feature.geometry.coordinates.toReversed();
        const marker = L.marker(coordinates, { icon }).addTo(layerGroup);

        // Add a popup with the image
        const { googleId } = feature.properties;
        const fallbackUrl = `https://drive.google.com/file/d/${googleId}/view`;
        const imageUrl = `https://drive.google.com/thumbnail?id=${googleId}&sz=w${SIZE}`;
        const html = `
            <a href="${fallbackUrl}">
                <img src="${imageUrl}" alt="${fallbackUrl}" style="${imageStyle}" referrerpolicy="no-referrer" target="_blank" />
            </a>`;
        marker.bindPopup(html, { maxWidth: SIZE, minWidth: SIZE });
    }
};
