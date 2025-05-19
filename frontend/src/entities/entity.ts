import * as L from 'leaflet';
import '@geoman-io/leaflet-geoman-free';
import * as Turf from '@turf/turf';
import type { Rule } from '../rule';
import DOMPurify from 'dompurify';
import { GeoJSON, Feature, FeatureCollection, Polygon, Geometry } from 'geojson';
import { InvalidMapEntityGeoJSONError } from './errors';

// For some reason leaflet doesn't export the type of this function, so
// let's patch it here
declare module 'leaflet' {
    interface Layer {
        toGeoJSON(): GeoJSON.Feature;
    }
}

/** The representation of a Map Entity in the API */
export interface EntityDTO {
    id: number;
    revision: number;
    geoJson: string;
    timeStamp: number;
    isDeleted: boolean;
    deleteReason: string;
}

export interface EntityDifferences {
    what: string;
    changeShort: string;
    changeLong: string;
}
export enum Colors {
    Green = '#00FF40',
    ElectricBlue = '#7AE9FF',
    Yellow = '#FFBB00',
    Red = '#FF0000',
    LightGrey = '#D1D1D1',
    Orange = '#FFA200',
}

export const DefaultColor = Colors.ElectricBlue;
/** Returns the default style to use for map entities on the map */
export const DefaultLayerStyle: L.PathOptions = {
    color: DefaultColor,
    fillColor: DefaultColor,
    fillOpacity: 0.3,
    weight: 1,
};

export const WarningLayerStyle: L.PathOptions = {
    color: Colors.Yellow,
    fillColor: Colors.Yellow,
    fillOpacity: 0.75,
    weight: 3,
};

export const DangerLayerStyle: L.PathOptions = {
    color: Colors.Red,
    fillColor: Colors.Red,
    fillOpacity: 0.95,
    weight: 5,
};

export class ShippingContainerEntity {
    public name: string;
    public layer: L.Layer & { pm?: any };
    public remarks: string;
    public readonly isContainer = true;

    constructor(feature: Feature) {
        this.layer = new L.GeoJSON(feature, {
            pmIgnore: false,
            interactive: true,
            bubblingMouseEvents: false,
            snapIgnore: true,
            style: DefaultLayerStyle,
        });
        this.name = DOMPurify.sanitize(feature.properties.name);
        this.remarks = DOMPurify.sanitize(feature.properties.remarks);
    }

    toGeoJSON(withEntityProperties: boolean = true): Feature {
        const feature: Feature = _ensureSingleFeature(this.layer.toGeoJSON());
        feature.properties = feature.properties ?? {};
        if (withEntityProperties) {
            feature.properties = {
                ...feature.properties,
                isContainer: true,
                name: DOMPurify.sanitize(this.name),
                remarks: DOMPurify.sanitize(this.remarks),
            };
        }
        return feature;
    }
}

// Sometimes leaflet's .toGeoJSON() method returns a feature collection even thought the layer is a single feature.
// This little utility can be used to fix it up when we want to be sure.
const _ensureSingleFeature = (featureOrCollection: Feature | FeatureCollection): Feature => {
    return featureOrCollection.type === 'Feature' ? featureOrCollection : featureOrCollection.features[0];
};

/**
 * A MapEntity's GeoJSON can have two formats:
 * - A single feature (this is the old data format before shipping containers were added)
 * - A feature collection containing at least one feature that is not a container (therefore it's the barrio limits)
 */
export function normalizeMapEntityGeoJson<T extends Geometry, P>(mapEntityGeoJson: Feature<T, P> | FeatureCollection<T, P>): FeatureCollection<T, P> {
    if (mapEntityGeoJson.type === 'Feature') {
        return {
            type: 'FeatureCollection',
            features: [mapEntityGeoJson],
        };
    } else if (mapEntityGeoJson.type === 'FeatureCollection') {
        return mapEntityGeoJson;
    } else {
        throw new InvalidMapEntityGeoJSONError(
            "A MapEntity's GeoJSON should be either a Feature or a FeatureCollection",
        );
    }
}

export interface BarrioProperties {
  name: string;
  isContainer?: false;

  contactInfo: string;
  nrOfPeople: number;
  sizeSqm: number;
  powerNeed: boolean;
  adult: boolean;
  color: string;
  supressWarnings?: boolean;
  soundZone: string;
}

export interface ContainerProperties {
  isContainer: true;
  type: 'container' | 'cabin';
  name: string;
}

export function getBarrioFeature(mapEntityGeoJson: FeatureCollection<Polygon, BarrioProperties | ContainerProperties>): Feature<Polygon, BarrioProperties> {
    return mapEntityGeoJson.features.find((f): f is Feature<Polygon, BarrioProperties> => f.properties.isContainer !== true);
}

export function getContainersFeatures(mapEntityGeoJson: FeatureCollection<Polygon, BarrioProperties | ContainerProperties>): Feature<Polygon, ContainerProperties>[] {
    return mapEntityGeoJson.features.filter((f): f is Feature<Polygon, ContainerProperties> => f.properties.isContainer === true);
}

/**
 * Represents the fields and data for single Map Entity and includes
 * methods both for persisting and updating it, and representing it on a map
 */
export class MapEntity implements EntityDTO {
    private _rules: Array<Rule>;
    private _originalGeoJson: string;
    private readonly _bufferWidth: number = 5;
    private readonly _sqmPerPerson: number = 10;

    public readonly id: number;
    public readonly revision: number;
    public readonly timeStamp: number;
    public readonly isDeleted: boolean;
    public readonly deleteReason: string;
    public readonly layer: L.Layer & { pm?: any };
    public bufferLayer: L.Layer;
    public revisions: Record<number, MapEntity>;
    public nameMarker: L.Marker;

    // Information fields
    public name: string;
    public contactInfo: string;
    public nrOfPeople: number;
    public sizeSqm: number;
    public powerNeed: boolean;
    public adult: boolean;
    public color: string;
    public supressWarnings: boolean = false;
    public soundZone: string;
    public containers: Array<ShippingContainerEntity>;

    // Geographic features
    public readonly featureCollection: FeatureCollection<Polygon, BarrioProperties | ContainerProperties>;
    public readonly barrioFeature: Feature<Polygon, BarrioProperties>;
    public containerFeatures: Feature<Polygon, ContainerProperties>[];


    /** Calculated area needed for this map entity from the given information */
    public get calculatedAreaNeeded(): number {
        try {
            let calculatedareaneed = 0;

            if (this.nrOfPeople) {
                calculatedareaneed += this.nrOfPeople * this._sqmPerPerson;
            }

            return calculatedareaneed;
        } catch {
            return NaN;
        }
    }

    public get calculatedFireExtinguisherNeeded(): number {
        try {
            let calculatedFireExtinguisherNeeded = 1; //TODO: Set the correct values for the calculations
            return calculatedFireExtinguisherNeeded;
        } catch {
            return NaN;
        }
    }

    public get severityOfRulesBroken(): number {
        return this._rules.reduce<number>((severity, rule) => Math.max(severity, rule.severity), 0);
    }

    /** Calculated area from the leaflet layer */
    public get area(): number {
        return Math.round(Turf.area(this.layer.toGeoJSON()));
    }

    constructor(data: EntityDTO, rules: Array<Rule>) {
        this.id = data.id;
        this._rules = rules;
        this.revision = data.revision;
        this.timeStamp = data.timeStamp;
        this.isDeleted = data.isDeleted;
        this.deleteReason = data.deleteReason;

        // Keep the original geoJson in memory for checking if changes has been made
        this._originalGeoJson = data.geoJson;

        // Extract the geoJson data from the DTO
        let geoJson: FeatureCollection<Polygon, BarrioProperties | ContainerProperties> | Feature<Polygon, BarrioProperties> = JSON.parse(data.geoJson);
        this.featureCollection = normalizeMapEntityGeoJson(geoJson);

        this.barrioFeature = getBarrioFeature(this.featureCollection);
        this.containerFeatures = getContainersFeatures(this.featureCollection);

        this.layer = new L.GeoJSON(this.barrioFeature, {
            pmIgnore: false,
            interactive: true,
            bubblingMouseEvents: false,
            snapIgnore: true,
            style: (/*feature*/) => this.GetDefaultLayerStyle(),
        });

        this.revisions = {};

        // Extract information fields from the geoJson
        this.name = DOMPurify.sanitize(this.barrioFeature.properties.name);
        this.contactInfo = DOMPurify.sanitize(this.barrioFeature.properties.contactInfo) ?? '';
        this.nrOfPeople = this.barrioFeature.properties.nrOfPeople ?? 0;
        this.sizeSqm = this.barrioFeature.properties.sizeSqm ?? 0;
        this.powerNeed = Boolean(this.barrioFeature.properties.powerNeed);
        this.adult = Boolean(this.barrioFeature.properties.adult);
        this.color = this.barrioFeature.properties.color ?? DefaultColor;
        this.supressWarnings = this.barrioFeature.properties.supressWarnings ?? false;
        this.soundZone = this.barrioFeature.properties.soundZone;

        this.containers = this.containerFeatures.map((containerFeature) => new ShippingContainerEntity(containerFeature));

        this.updateBufferedLayer();
    }
    private GetDefaultLayerStyle(cleancolors: boolean = false): L.PathOptions {
        let colorToSet = this.color;
        if (cleancolors) {
            colorToSet = Colors.Green;
        }
        return { color: colorToSet, fillColor: colorToSet, fillOpacity: 0.3, weight: 1 };
    }

    public checkAllRules() {
        // Check which rules are currently broken
        for (const rule of this._rules) {
            rule.checkRule(this);
        }
    }

    public setLayerStyle(mode: 'severity' | 'sound' | 'power' | 'cleancolors' = 'severity') {
        if (mode == 'severity' || mode == 'cleancolors') {
            if (this.severityOfRulesBroken >= 3) {
                //@ts-ignore
                this.layer.setStyle(DangerLayerStyle);
            } else if (this.severityOfRulesBroken == 2 && !this.supressWarnings) {
                //@ts-ignore
                this.layer.setStyle(WarningLayerStyle);
            } else {
                //@ts-ignore
                this.layer.setStyle(this.GetDefaultLayerStyle(mode == 'cleancolors'));
            }
        } else if (mode == 'power') {
            const color = this.powerNeed ? Colors.Green : Colors.LightGrey;
            //@ts-ignore
            this.layer.setStyle({ color: color, fillColor: color, fillOpacity: 0.3, weight: 1 });
        }
    }

    public getAllTriggeredRules(): Array<Rule> {
        return this._rules.filter((r) => r.triggered);
    }

    public updateBufferedLayer() {
        // Update the buffer layer so that its geometry is the same as this.layers geometry
        //@ts-ignore
        const geoJson = this.layer.toGeoJSON();
        const buffered = Turf.buffer(geoJson, this._bufferWidth, { units: 'meters' });
        //const weight = this.getAllTriggeredRules().findIndex((r) => r.severity == 3) > -1 ? 0.75 : 0;
        const weight = 0;
        if (!this.bufferLayer) {
            this.bufferLayer = L.geoJSON(buffered, {
                style: {
                    color: 'red',
                    fillOpacity: 0.0,
                    weight, // Set the outline width
                    dashArray: '5, 5', // Set the outline to be dashed,
                },
                interactive: false,
            });
        } else {
            //@ts-ignore
            this.bufferLayer.clearLayers();
            //@ts-ignore
            this.bufferLayer.addData(buffered);
        }
    }

    /**
     * Converts the current map entity data represented as GeoJSON
     * Pass withEntityProperties = false if you only need the geometries for calculations
     */
    public toGeoJSON(withEntityProperties: boolean = true): FeatureCollection {
        const geoJson: FeatureCollection = {
            type: 'FeatureCollection',
            features: [],
        };

        // Add the main barrio perimeter feature, always as the first one
        const barrioFeature = _ensureSingleFeature(this.layer.toGeoJSON());
        if (withEntityProperties) {
            barrioFeature.properties = {
                ...barrioFeature.properties,
                isContainer: false,
                name: DOMPurify.sanitize(this.name).substring(0, 100),
                contactInfo: DOMPurify.sanitize(this.contactInfo),
                nrOfPeople: this.nrOfPeople,
                sizeSqm: this.sizeSqm,
                powerNeed: this.powerNeed,
                adult: this.adult,
                color: this.color,
                supressWarnings: this.supressWarnings,
                soundZone: this.soundZone,
            };
        }
        geoJson.features.push(barrioFeature);

        // Add all the shipping containers
        geoJson.features.push(...this.containerFeatures);

        return geoJson;
    }

    /** The GeoJSON representation of this entity as a string, including all properties */
    public get geoJson(): string {
        return JSON.stringify(this.toGeoJSON(true));
    }

    /** Returns true if the geo-json of this map entity has been modified since last saved */
    public hasChanges(): boolean {
        return this._originalGeoJson != this.geoJson;
    }
}
