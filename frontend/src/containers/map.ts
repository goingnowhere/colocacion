import type { Feature, FeatureCollection, Polygon, Point } from "geojson";
import L from "leaflet";
import { getStyleFunction } from "../loaders/_layerStyles";
import { MapEntityRepository } from "../entities/repository";
import { featureCollection, center, point, polygon } from "@turf/turf";
import "@geoman-io/leaflet-geoman-free";
import 'leaflet.polylinemeasure';
import { BarrioProperties, ContainerProperties } from "../entities/entity";
import DOMPurify from "dompurify";

/**
* Creates a map to edit the containers of an entity
*/
export async function createContainerMapForEntity(entityId: number) {
  // TODO: factor some layers with the main map
  // Create map
  const map = L.map('map', {
    zoomControl: true,
    maxZoom: 23,
    minZoom: 17,
    attributionControl: false,
  }).setView([41.69964, -0.13717], 17);

  // Add the Google Satellite layer
  const satelliteLayer = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
    maxZoom: 23,
    maxNativeZoom: 22,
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
      pmIgnore: true,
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

  // Loads entities (barrios and containers) from the back-end
  const repository = new MapEntityRepository(() => []);
  const allEntities = (await repository.entities())
    .filter((f) => !f.isDeleted);

  // Find the selected barrio and isolate it
  const selectedEntity = allEntities.find((e) => e.id === entityId);
  const otherEntities = allEntities.filter((e) => e.id !== entityId);

  if (!selectedEntity) {
    throw new Error(`No entity found with the id ${entityId}`);
  }

  // Add all other barrios and containers as immovable entities to the map
  const otherBarrios = featureCollection(otherEntities.map((b) => b.barrioFeature));
  const otherContainers = featureCollection(otherEntities.flatMap((b) => b.containerFeatures));
  L.geoJSON(otherBarrios, {
    pmIgnore: true,
    style: getStyleFunction('barrio'),
    onEachFeature: function (feature, layer) {
      layer.bindTooltip(feature.properties.name, {
        className: 'name-tooltip'
      });
    }
  }).addTo(map);
  L.geoJSON(otherContainers, {
    pmIgnore: true,
    style: getStyleFunction('container:other'),
    onEachFeature: function (feature, layer) {
      layer.bindTooltip(feature.properties.name, {
        className: 'name-tooltip'
      });
    }
  }).addTo(map);

  const barrioFeature = selectedEntity.barrioFeature;
  const containerFeatures = featureCollection(selectedEntity.containerFeatures);

  // Title
  const header = document.createElement('div');
  header.className= 'containers-map__header';
  const title = document.createElement('h1');
  title.textContent = `Containers/cabins for ${barrioFeature.properties.name}`;
  header.appendChild(title);
  const instructions = document.createElement('p');
  instructions.innerHTML = `Add ${leafletControlIcon('icon-add-container')}, move ${leafletControlIcon('leaflet-pm-icon-drag')}, rotate ${leafletControlIcon('leaflet-pm-icon-rotate')} or delete ${leafletControlIcon('leaflet-pm-icon-delete')} containers/cabins using the buttons on the left.`;
  header.appendChild(instructions);
  const legend = document.createElement('img');
  legend.src = 'img/container-legend.svg';
  header.appendChild(legend);
  const actions = document.createElement('div');
  actions.className = 'containers-map__actions'
  const saveButton = document.createElement('button');
  const cancelButton = document.createElement('button');
  saveButton.textContent = 'Save';
  cancelButton.textContent = 'Cancel';
  actions.appendChild(cancelButton);
  actions.appendChild(saveButton);
  header.appendChild(actions);
  document.body.appendChild(header);

  cancelButton.onclick = function cancel() {
    if (window.confirm('Your modification will be discarded. Are you sure?')) {
      returnToMainMap();
    }
  }

  // TODO add a legend


  // Add the selected barrio with a highlighted style
  const barrioLayer = L.geoJSON(barrioFeature, {
    pmIgnore: true,
    style: getStyleFunction('barrio:selected'),
    onEachFeature: function (feature, layer) {
      layer.bindTooltip(feature.properties.name, {
        className: 'name-tooltip'
      });
    }
  }).addTo(map);
  // and add its containers as en editable layer
  const containerLayer = L.geoJSON<ContainerProperties, Polygon>(containerFeatures, {
    style: getStyleFunction('container:selected'),
    onEachFeature: function (feature, layer) {
      layer.bindTooltip(feature.properties.name, {
        className: 'name-tooltip'
      });
    }
  }).addTo(map);

  // Fit the view on the barrio
  map.fitBounds(barrioLayer.getBounds());

  // Make the containers layer editable
  // They can be moved, rotated, removed, but we can't change their shapes
  containerLayer.pm.enable({
    allowEditing: false,
    allowRotation: true,
    allowRemoval: true,
    draggable: true,
  });
  map.pm.addControls({
    drawControls: false,
    editControls: true,
    optionsControls: false,
    customControls: false,

    editMode: false,
    cutPolygon: false,
    dragMode: true,
    rotateMode: true,
    removalMode: true,
  });
  // Custom button to add a container
  map.pm.Toolbar.createCustomControl({
    name: "addContainer",
    className: "icon-add-container",
    block: "edit",
    title: "Add a container",
    toggle: false,
    onClick: function addContainerToLayer() {
      const containerName = window.prompt('Name of the new container/cabin:')
      containerLayer.addData(
        generateContainer(barrioFeature, containerName)
      )
      // Switch to drag mode
      map.pm.enableGlobalDragMode();
    }
  });

  map.on("pm:remove", (e: { layer: L.Layer }) => {
    // Remove the container form the layer
    containerLayer.removeLayer(e.layer);
  });

  map.pm.Toolbar.changeControlOrder([
    "addContainer",
    "dragMode",
    "rotateMode",
    "removalMode",
  ]);

  saveButton.onclick = async function() {
    const modifiedContainersFeatureCollection = containerLayer.toGeoJSON();

    if (modifiedContainersFeatureCollection.type !== 'FeatureCollection') {
      throw new Error(`The containers layer should be a FeatureCollection, not a ${modifiedContainersFeatureCollection}`);
    }
    if (modifiedContainersFeatureCollection.features.some((f) => f.geometry.type !== "Polygon")) {
      throw new Error(`All containers should be Polygons`);
    }

    // @ts-ignore We checked the Polygon type of every feature just above
    selectedEntity.containerFeatures = modifiedContainersFeatureCollection.features;

    await repository.updateEntity(selectedEntity);

    returnToMainMap();
  }

  // Add the measure tool
  let polylineMeasure = L.control.polylineMeasure({ measureControlLabel: '&#128207;', arrow: { color: '#0000' } });
  polylineMeasure.addTo(map);
}

/**
* Generates HTML to include leaflet icons in some text.
* Used for instructions, explaining what the incons do.
*/
function leafletControlIcon(iconClass: string): string {
  return `<span class="leaflet-pm-toolbar"><i style="display: inline-block; height: 1em; width: 1em;" class="control-icon ${iconClass}"></i></span>`
}



/**
* Generates a feature for a new container, positioned at the middle of the barrio.
* The polygon includes a small point on one side to indicate doors.
*/
function generateContainer(barrioFeature: Feature<Polygon, BarrioProperties>, containerName?: string): Feature<Polygon, ContainerProperties> {
  const barrioCenter = center(barrioFeature.geometry);
  const containerCoords = barrioCenter.geometry.coordinates;

  const lat = containerCoords[1];
  const lng = containerCoords[0];

  // Convert container dimensions to lat/lng offsets
  // At this latitude:
  // 1 degree latitude ≈ 111.32 km
  // 1 degree longitude ≈ 83.2 km (varies with latitude)
  const latOffset = (2.438 / 2) / 111320; // Half-width in latitude degrees (2.438m)
  const lngOffset = (6.096 / 2) / 83200; // Half-length in longitude degrees (6.096m)
  const doorIndicatorLatRatio = 0.3;
  const doorIndicatorLngRatio = 0.3;

  return polygon([[
    [lng - lngOffset, lat - latOffset],   // bottom-left
    [lng + lngOffset, lat - latOffset],   // bottom-right

    // door indicator (triangle)
    [lng + lngOffset, lat - latOffset * doorIndicatorLatRatio],
    [lng + lngOffset + lngOffset * doorIndicatorLngRatio, lat],
    [lng + lngOffset, lat + latOffset * doorIndicatorLatRatio],

    [lng + lngOffset, lat + latOffset],   // top-right
    [lng - lngOffset, lat + latOffset],   // top-left
    [lng - lngOffset, lat - latOffset]    // close the polygon
  ]], {
    name: DOMPurify.sanitize(containerName) ?? `Container of ${barrioFeature.properties.name}`,
    isContainer: true,
  });
}

function returnToMainMap() {
  window.location.href = './';
}
