import { Rule } from '../index';

export const hasMissingFields = () =>
    new Rule(
        2,
        'Missing info',
        'Fill in name, contact info, power need, sound amplification and sound zone please.',
        (entity) => {
            return {
                triggered:
                    !entity.name ||
                    !entity.contactInfo ||
                    entity.powerNeed === -1 ||
                    entity.amplifiedSound === -1 ||
                    !entity.soundZone,
            };
        },
    );
