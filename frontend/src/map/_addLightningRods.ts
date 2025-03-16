import L from 'leaflet';
import { circle, featureCollection, union } from '@turf/turf';
import { CenteredIcon } from './_addPOI';

export const addLightningRodsToMap = async (layerGroup: L.LayerGroup) => {
    const lightningRods = (await (
        await fetch(`./data/nw25/lightning-rods.geojson`)
    ).json()) as GeoJSON.FeatureCollection<GeoJSON.Point, { fid: number; name: string }>;

    const lightingRodsLayer = L.geoJSON(lightningRods, {
        pointToLayer(geoJsonPoint, latlng) {
            const description = `Lightning rod ${geoJsonPoint.properties.name ?? ''}`;
            return L.marker(latlng, {
                icon: new CenteredIcon({ iconUrl: './img/icons/electricity.png' }),
                alt: description,
                title: description,
                keyboard: false,
                interactive: false,
            }).bindTooltip(description);
        },
    });
    layerGroup.addLayer(lightingRodsLayer);

    // Generated a layer containing circles of 90m radius around each lightning rod
    const lightingRodsCircles = lightningRods.features.map((rod) => circle(rod, 0.09, { units: 'kilometers' }));
    const lightningRodsCoveringZone = union(featureCollection(lightingRodsCircles));

    layerGroup.addLayer(
        L.geoJSON(lightningRodsCoveringZone, {
            interactive: false,
            style: {
                color: 'yellow',
                fillOpacity: 0.1,
                stroke: true,
                dashArray: '5',
                weight: 1,
            },
        }),
    );
};
