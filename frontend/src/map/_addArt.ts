import L from 'leaflet';

const GEOJSON_PATH = './data/nw25/art.geojson';
const SIZE = 5;
const COLOR = '#000c';
const TOOLTIP_OFFSET = 10; // to avoid circle from covering tooltip when zoomed in

export const addArtToMap = async (layerGroup: L.LayerGroup) => {
    const json = await (await fetch(GEOJSON_PATH)).json();

    for (const feature of json['features']) {
        const coordinates = feature.geometry.coordinates.toReversed();
        const circle = L.circle(coordinates, {
            radius: SIZE,
            weight: 1,
            color: COLOR,
            fillColor: COLOR,
            fillOpacity: 1,
        })
            .bindTooltip(feature.properties.title, {
                offset: [TOOLTIP_OFFSET, 0],
                className: 'name-tooltip',
            })
            .addTo(layerGroup);

        circle.feature = {
            type: "Feature",
            properties: {
                name: feature.properties.title
            },
            geometry: feature.geometry
        }
    }
};
