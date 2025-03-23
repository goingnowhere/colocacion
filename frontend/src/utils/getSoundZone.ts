import * as L from 'leaflet';
import * as Turf from '@turf/turf';

export const SOUND_ZONE_COLORS = ['blue', 'green', 'yellow', 'orange', 'red'];

export function getSoundZone(feature: L.GeoJSON, groups: L.FeatureGroup<any>) {
  let maxArea = 0, maxAreaColor = null;

  for (const color of SOUND_ZONE_COLORS) {
      const zone = groups[`${color}soundzone`].toGeoJSON().features[0]
      if (Turf.booleanContains(zone, feature)) {
          return color;
      }

      const intersection = Turf.intersect(zone, feature);
      if (intersection) {
          const area = Turf.area(intersection);
          if (area > maxArea) {
              maxArea = area;
              maxAreaColor = color;
          }
      }
  }

  return maxAreaColor;
}
