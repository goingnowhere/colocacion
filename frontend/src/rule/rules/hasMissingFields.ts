import { Rule } from '../index';

export const hasMissingFields = () =>
    new Rule(
        2,
        'Missing info',
        'Fill in name, contact info, power need and sound amplification please.',
        (entity) => {
            return {
                triggered:
                    !entity.name ||
                    !entity.contactInfo ||
                    entity.powerNeed === -1 ||
                    entity.amplifiedSound === -1,
            };
        },
    );
