import { Rule } from '../index';
import { getCurrentSoundZone } from '../../utils/getCurrentSoundZone';

export const isOutsideSoundZone = (groups: L.FeatureGroup<any>) =>
    new Rule(
        2,
        'Wrong sound zone?',
        'Your barrio is not inside the sound zone you selected.',
        (entity) => {
            //@ts-ignore
            const geoJson = entity.layer.toGeoJSON().features[0];
            const currentSoundZone = getCurrentSoundZone(geoJson, groups);
            return {
                triggered: entity.soundZone && (currentSoundZone !== entity.soundZone),
                message: `Your barrio is not inside the ${entity.soundZone} sound zone.`,
            };
        },
    );
