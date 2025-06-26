import L from 'leaflet';

const SIZE = 32;
const ANCHOR = SIZE * 0.5;

const DEFAULTS = {
    iconSize: [SIZE, SIZE],
    iconAnchor: [ANCHOR, ANCHOR],
    popupAnchor: [0, -SIZE * 0.25],
}

export function getIcon(name, options) {
    return new L.Icon({
        ...DEFAULTS,
        iconUrl: `./img/icons/${name}.png`,
        ...options,
    });
}
