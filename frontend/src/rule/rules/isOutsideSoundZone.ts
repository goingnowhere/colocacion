import { Rule } from '../index';
import { booleanContains }from '@turf/turf';

export const isOutsideSoundZone = (groups: L.FeatureGroup<any>) =>
  new Rule(2, 'Wrong sound zone?', 'Your barrio is not inside the sound zone you selected.', (entity) => {
    if (!entity.soundZone) {
      return {
        triggered: true,
        message: `Select a sound zone in "Edit info".`,
      };
    }

    const zone = groups[`${entity.soundZone}soundzone`];
    if (!zone) {
      return {
        triggered: true,
        message: `Invalid selected sound zone: ${entity.soundZone}`,
      };
    }
    const zoneFeature = zone.toGeoJSON().features[0];

    //@ts-ignore
    const geoJson = entity.layer.toGeoJSON().features[0];
    const contained = booleanContains(zoneFeature, geoJson);

    return {
        triggered: !contained,
        message: `Your barrio is not inside the ${entity.soundZone} sound zone.`,
    };
  });
