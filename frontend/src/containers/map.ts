import type { Feature, FeatureCollection, Polygon } from "geojson";
import L from "leaflet";
import { getStyleFunction } from "../loaders/_layerStyles";
import { ENTITY_API_ADDRESS, MapEntityRepository } from "../entities/repository";
import { featureCollection } from "@turf/turf";

export async function createMap() {
  // Create map
  const map = L.map('map', {
      zoomControl: false,
      maxZoom: 21,
      minZoom: 17,
      attributionControl: false,
  }).setView([41.69964, -0.13717], 17);

  // Add the Google Satellite layer
  const satelliteLayer  = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      maxZoom: 21,
      maxNativeZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
  }).addTo(map);

  // Loads Norg zones, roads and freecamping zones
  const fixedZonesCollections: (FeatureCollection & { name?: string })[] = await Promise.all([
    fetch('./data/nw25/roads.geojson'),
    fetch('./data/nw25/norg.geojson'),
    fetch('./data/nw25/freecamping.geojson'),
  ].map(async (r) => (await r).json())
  );
  const fixedZonesLayer = fixedZonesCollections.map((fC) => {
    L.geoJSON(fC, {
      style: getStyleFunction(fC.name),
      onEachFeature: function (feature, layer) {
        if (feature.properties.Name) {
          layer.bindTooltip(feature.properties.Name, {
            className: 'name-tooltip'
          });
        }
      },
    }).addTo(map);
  });

  // Loads barrios
  const barrios: FeatureCollection<Polygon>[] = (await fetch(ENTITY_API_ADDRESS).then((r) => r.json()))
    .filter((f) => !f.isDeleted)
    .map((f) => JSON.parse(f.geoJson))
    .map((f: Feature<Polygon> | FeatureCollection<Polygon>) =>
      // Some barrios are feature, convert them as feature collection
      f.type === 'Feature' ? featureCollection([f]) : f
    );
  // The first feature of each barrio is its area, the rest will be its other objects like containers
  const barrioAreas = featureCollection(barrios.map((b) => b.features[0]!))
  L.geoJSON(barrioAreas, {
    style: getStyleFunction('barrio'),
    onEachFeature: function (feature, layer) {
      layer.bindTooltip(feature.properties.name, {
        className: 'name-tooltip'
      });
    },
  }).addTo(map);


}
