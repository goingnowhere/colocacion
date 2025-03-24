import * as Turf from '@turf/turf';
import { Severity, Rule } from '../index';

export const isInsideBoundaries = (layerGroup: any, severity: Severity, shortMsg: string, message: string) =>
    checkEntityBoundaries(layerGroup, severity, shortMsg, message, true);

export const isNotInsideBoundaries = (layerGroup: any, severity: Severity, shortMsg: string, message: string) =>
    checkEntityBoundaries(layerGroup, severity, shortMsg, message, false);

const checkEntityBoundaries = (
    layerGroup: any,
    severity: Severity,
    shortMsg: string,
    message: string,
    shouldBeInside: boolean,
) =>
    new Rule(severity, shortMsg, message, (entity) => {
        const layers = layerGroup.getLayers();

        for (const layer of layers) {
            let otherGeoJson = layer.toGeoJSON();

            // Loop through all features if it is a feature collection
            if (otherGeoJson.features) {
                for (let i = 0; i < otherGeoJson.features.length; i++) {
                    // Ignore points (they can't contain anything)
                    if (Turf.getType(otherGeoJson.features[i]) === 'Point') {
                        continue;
                    }

                    const barrioFeature = entity.toGeoJSON().features[0];
                    if (Turf.booleanContains(otherGeoJson.features[i], barrioFeature)) {
                        return { triggered: shouldBeInside };
                    }
                }
            } else {
                const barrioFeature = entity.toGeoJSON().features[0];
                if (Turf.booleanContains(otherGeoJson, barrioFeature)) {
                    return { triggered: shouldBeInside };
                }
            }
        }

        return { triggered: !shouldBeInside };
    });
