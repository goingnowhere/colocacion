import * as Turf from '@turf/turf';
import * as L from 'leaflet';
import CheapRuler from 'cheap-ruler';
import type { MapEntity } from '../entities/entity';
import { ClusterCache } from '../entities/ClusterCache';
import * as Rules from './rules';
import { Feature, Geometry } from 'geojson';

export const clusterCache = new ClusterCache(); // instantiate here and use it as a global cache when calculating clusters
export const ruler = new CheapRuler(57.5, 'meters');
export enum Severity {
    None = 0,
    Low = 1,
    Medium = 2,
    High = 3,
}

export class Rule {
    private _severity: Severity;
    private _triggered: boolean;
    private _callback: (entity: MapEntity) => { triggered: boolean; shortMessage?: string; message?: string };

    public message: string;
    public shortMessage: string;

    public get severity(): Severity {
        return this._triggered ? this._severity : Severity.None;
    }

    public get triggered(): boolean {
        return this._triggered;
    }

    public checkRule(entity: MapEntity) {
        const result = this._callback(entity);
        this._triggered = result.triggered;
        if (result.shortMessage) this.shortMessage = result.shortMessage;
        if (result.message) this.message = result.message;
    }

    constructor(severity: Severity, shortMessage: string, message: string, callback: Rule['_callback']) {
        this._severity = severity;
        this._triggered = false;
        this._callback = callback;
        this.shortMessage = shortMessage;
        this.message = message;
    }
}

/** Utility function to generate a rule generator function to be used with the editor */
export function generateRulesForEditor(groups: any, placementLayers: any): () => Array<Rule> {
    return () => [
        Rules.isBiggerThanAsked(),
        Rules.hasMissingFields(),
        Rules.isOverlapping(
            placementLayers,
            2,
            'Overlapping other area!',
            'Your area is overlapping someone elses, plz fix <3',
        ),
        // Rules.isNotInsideBoundaries(
        //     groups.area,
        //     3,
        //     'Outside camping zones.',
        //     'You are outside the authorized camping zones (black dashed lines).',
        // ),
        // Rules.isNotInsideBoundaries(
        //     groups.lightningRods,
        //     2,
        //     'Not protected from lightning',
        //     'You are too far from a lightning rod. Maximum distance to rods is 90m.',
        // ),
        Rules.isOverlappingOrContained(groups.norg, 3, 'Overlapping Norg', 'Please move away from Norg structures'),
        Rules.isOverlappingOrContained(
            groups.parking,
            3,
            'Overlapping parking',
            'This space is reserved for the parking lot, please let it free!',
        ),
        // Rules.isOverlappingOrContained(
        //     groups.road,
        //     3,
        //     'Overlapping road',
        //     'The roads should not be obstructed.',
        // ),
        Rules.isOutsideSoundZone(groups),
        // Rules.isInsideKidsFriendlyZone(groups.kidsfriendly),
        // Rules.isOutsidePowerZone(groups.powergrid),
    ];
}
