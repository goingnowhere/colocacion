import { Rule } from '../index';

export const hasMissingFields = () =>
    new Rule(
        2,
        'Missing info',
        'Fill in name, contact info and sound zone please.',
        (entity) => {
            return {
                triggered: !entity.name || !entity.contactInfo || !entity.soundZone,
            };
        },
    );
