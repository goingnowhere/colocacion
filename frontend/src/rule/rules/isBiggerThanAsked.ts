import { MAX_CLUSTER_SIZE } from '../../../SETTINGS';
import { Rule } from '../index';

export const isBiggerThanAsked = () =>
    new Rule(
        1,
        'Bigger than requested',
        'Your area is bigger than the ampount of square meters you requested.',
        (entity) => {
            return {
                triggered: entity.area > entity.sizeSqm * 1.05,
                message: `Your area is <b>${
                    entity.area - entity.sizeSqm
                }m² bigger</b> than the area size you requested. Consider making it smaller or increase the requested size in "Edit info".`,
            };
        },
    );
