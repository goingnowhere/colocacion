import * as Turf from '@turf/turf';
import { Feature, Polygon } from 'geojson';
import { Rule } from '../index';

const SEVERITY = 3;
const SHORT_MESSAGE = 'Outside power zone';
const MESSAGE = 'Your barrio needs power but is outside the power zone.';

export const isOutsidePowerZone = (layerGroup: any) =>
    new Rule(SEVERITY, SHORT_MESSAGE, MESSAGE, (entity) => {
        if (!entity.powerNeed) {
            return { triggered: false };
        }

        const layers = layerGroup.getLayers();
        const barrioFeature = entity.toGeoJSON().features[0] as Feature<Polygon>;

        for (const layer of layers) {
            let otherGeoJson = layer.toGeoJSON();

            // Loop through all features if it is a feature collection
            if (otherGeoJson.features) {
                for (let i = 0; i < otherGeoJson.features.length; i++) {
                    // Ignore points (they can't contain anything)
                    if (Turf.getType(otherGeoJson.features[i]) === 'Point') {
                        continue;
                    }

                    if (getIntersection(otherGeoJson.features[i], barrioFeature)) {
                        return { triggered: false };
                    }
                }
            } else if (getIntersection(otherGeoJson, barrioFeature)) {
                return { triggered: false };
            }
        }

        return { triggered: true };
    });

const getIntersection = (first: Feature<Polygon>, second: Feature<Polygon>) =>
    Turf.intersect(Turf.featureCollection([first, second]));
