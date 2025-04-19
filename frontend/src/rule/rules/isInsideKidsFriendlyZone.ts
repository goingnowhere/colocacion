import * as Turf from '@turf/turf';
import { Feature, Polygon } from 'geojson';
import { Rule } from '../index';

const SEVERITY = 2;
const SHORT_MESSAGE = 'Inside kids-friendly zone';
const MESSAGE = 'Your barrio is marked as adult, but is close to Ohana House (kids-friendly zone).';

export const isInsideKidsFriendlyZone = (layerGroup: any) =>
    new Rule(SEVERITY, SHORT_MESSAGE, MESSAGE, (entity) => {
        if (!entity.adult) {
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
                        return { triggered: true };
                    }
                }
            } else if (getIntersection(otherGeoJson, barrioFeature)) {
                return { triggered: true };
            }
        }

        return { triggered: false };
    });

const getIntersection = (first: Feature<Polygon>, second: Feature<Polygon>) =>
    Turf.intersect(Turf.featureCollection([first, second]));
