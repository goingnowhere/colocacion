export class InvalidMapEntityGeoJSONError extends Error {
    mapEntityGeoJson: any;

    constructor(message: string = 'Invalid map entity', mapEntityGeoJson: any = null) {
        super(message);
        this.name = 'InvalidMapEntityError';
        this.mapEntityGeoJson = mapEntityGeoJson;
        // Capture the stack trace (optional but useful for debugging)
        Error.captureStackTrace(this, this.constructor);
    }

    toString(): string {
        return `${this.name}: ${this.message}\nGeoJSON: ${JSON.stringify(this.mapEntityGeoJson, null, 2)}`;
    }
}
