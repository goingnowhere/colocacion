import * as L from 'leaflet';
import * as Turf from '@turf/turf';

export function getSoundZone(feature: L.GeoJSON, groups: L.FeatureGroup<any>) {
  const zoneColors = ['blue', 'green', 'yellow', 'orange', 'red'];
  let maxArea = 0, maxAreaColor = null;

  for (const color of zoneColors) {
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
