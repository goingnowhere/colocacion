import L from 'leaflet';

const iconsSize = 32;
const iconAnchor = iconsSize * 0.5;
export class CenteredIcon extends L.Icon {
    constructor(options: L.IconOptions) {
        super({
            iconSize: [iconsSize, iconsSize],
            iconAnchor: [iconAnchor, iconAnchor],
            popupAnchor: [0, -iconsSize * 0.25],
            ...options,
        });
    }
}

// Map the POI types with corresponding icons
const POI_ICON_TYPES = {
    'consent box': 'mail',
    'meeting point': 'meetuppoint',
    'emergency exit': 'emergencyexit',
    'red cross': 'ambulance',
    toilet: 'toilet',
    toilets: 'toilet',
    vipee: 'octopus',
    pms: 'tampon',
    urinal: 'toilet',
    accessible: 'wheelchair',
} as const;

export const addPointsOfInterestsTomap = async (filename: string, layerGroup: L.LayerGroup) => {
    let json = await (await fetch(`./data/nw25/poi/${filename}`)).json();

    for (let place of json['features']) {
        let { name, description, type, link } = place.properties;

        const lng = place.geometry.coordinates[0];
        const lat = place.geometry.coordinates[1];

        // Load the icon
        const icon = new CenteredIcon({ iconUrl: './img/icons/' + (POI_ICON_TYPES[type] ?? type) + '.png' });

        // Add links
        if (link && description) {
            const props = link[0] != '#' ? `target="_blank` : ``;
            description = `<a href="${link}" ${props}">${description}</a>`;
        }

        // Add the marker
        const marker = L.marker([lat, lng], { icon }).addTo(layerGroup);

        // Add a popup with the info if present
        if (name) {
            const content = `<h3>${name}</h3> <p>${description}</p>`;
            marker.bindPopup(content);
        }
    }
};
