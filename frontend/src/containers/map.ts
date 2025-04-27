import type { Feature, FeatureCollection, Polygon, Point } from "geojson";
import L from "leaflet";
import { getStyleFunction } from "../loaders/_layerStyles";
import { ENTITY_API_ADDRESS, MapEntityRepository } from "../entities/repository";
import { featureCollection, center, point, polygon } from "@turf/turf";
import "@geoman-io/leaflet-geoman-free";
import { BarrioProperties, ContainerProperties, getBarrioFeature, getContainersFeatures } from "../entities/entity";


// Represents an entity saved in the back-end
interface Entity {
  id: number;
  // In an entity, the first feature of the collection is the barrio. The rest should be other objects, such as containers.
  geojson: FeatureCollection<Polygon, BarrioProperties | ContainerProperties>;
}

/**
* Creates a map to edit the containers of an entity
*/
export async function createContainerMapForEntity(entityId: number) {
  // TODO: factor some layers with the main map
  // Create map
  const map = L.map('map', {
    zoomControl: true,
    maxZoom: 21,
    minZoom: 17,
    attributionControl: false,
  }).setView([41.69964, -0.13717], 17);

  // Add the Google Satellite layer
  const satelliteLayer = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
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
  const allEntities: Entity[] = (await fetch(ENTITY_API_ADDRESS).then((r) => r.json()))
    .filter((f) => !f.isDeleted)
    .map((f) => {
      let geojson = JSON.parse(f.geoJson);
      // Some barrios are only one feature (legacy data model), convert them as feature collection
      if (geojson.type === 'Feature') {
        geojson = featureCollection([geojson])
      }
      // Add the id of the barrio
      geojson.features[0].properties.id = f.id;

      return {
        id: f.id,
        geojson
      };
    });

  // Find the selected barrio and isolate it
  const selectedEntity = allEntities.find((e) => e.id === entityId);
  const otherEntities = allEntities.filter((e) => e.id !== entityId);

  if (!selectedEntity) {
    throw new Error(`No entity found with the id ${entityId}`);
  }

  // Add all other barrios and containers as immovable entities to the map
  const otherBarrios = featureCollection(otherEntities.map((b) => getBarrioFeature(b.geojson) as Feature<Polygon, BarrioProperties>));
  const otherContainers = featureCollection(otherEntities.flatMap((b) => getContainersFeatures(b.geojson)));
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
    style: getStyleFunction('container'),
    onEachFeature: function (feature, layer) {
      layer.bindTooltip(feature.properties.name, {
        className: 'name-tooltip'
      });
    }
  }).addTo(map);

  const barrio = getBarrioFeature(selectedEntity.geojson);
  const containers = featureCollection(getContainersFeatures(selectedEntity.geojson));

  // Title
  const header = document.createElement('div');
  header.className= 'containers-map__header';
  const title = document.createElement('h1');
  title.textContent = `Containers for ${barrio.properties.name}`;
  header.appendChild(title);
  const instructions = document.createElement('p');
  instructions.innerHTML = `Add ${leafletControlIcon('icon-add-container')}, move ${leafletControlIcon('leaflet-pm-icon-drag')}, rotate ${leafletControlIcon('leaflet-pm-icon-rotate')} or delete ${leafletControlIcon('leaflet-pm-icon-delete')} containers using the buttons on the left.`;
  header.appendChild(instructions);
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
      // Return to the main map
      window.location.href = './';
    }
  }

  // TODO add a legend


  // Add the selected barrio with a highlighted style
  const barrioLayer = L.geoJSON(barrio, {
    pmIgnore: true,
    style: getStyleFunction('barrio:selected'),
    onEachFeature: function (feature, layer) {
      layer.bindTooltip(feature.properties.name, {
        className: 'name-tooltip'
      });
    }
  }).addTo(map);
  // and add its containers as en editable layer
  const containerLayer = L.geoJSON(containers, {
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
      const containerName = window.prompt('Name of the new container:')
      containerLayer.addData(
        generateContainer(barrio, containerName)
      )
      // Switch to drag mode
      map.pm.enableGlobalDragMode();
    }
  });

  map.pm.Toolbar.changeControlOrder([
    "addContainer",
    "dragMode",
    "rotateMode",
    "removalMode",
  ]);

  saveButton.onclick = function onSave() {
    const modifiedContainers = containerLayer.toGeoJSON();
    console.log("SAVED NOT IMPLEMENTED YET - Modified containers:", modifiedContainers);

    // const response = await fetch(`${ENTITY_API_ADDRESS}/${barrioId}`, {
    //             method: 'PUT',
    //             headers: {
    //               'Content-Type': 'application/json'
    //             },
    //             body: JSON.stringify({
    //               id: containerGeoJSON.properties.barrioId,
    //               timeStamp: (new Date()).toISOString(),
    //               geoJson: JSON.stringify(updatedBarrio)
    //             })
    //           });
    //           if (!response.ok) {
    //             throw new Error(await response.text());
    //           }
  }
}


/**
* Generates HTML to include leaflet icons in some text.
* Used for instructions, explaining what the incons do.
*/
function leafletControlIcon(iconClass: string): string {
  return `<span class="leaflet-pm-toolbar"><i style="display: inline-block; height: 1em; width: 1em;" class="control-icon ${iconClass}"></i></span>`
}


/**
* Generates a feature for a new container, positionned at the middle of the barrio
*/
function generateContainer(barrioFeature: Feature<Polygon, BarrioProperties>, containerName?: string): Feature<Polygon, ContainerProperties> {
  const barrioCenter = center(barrioFeature.geometry);
  const containerCoords = barrioCenter.geometry.coordinates;

  // Create a container polygon with standard 20ft shipping container dimensions: 6.096m x 2.438m (20ft x 8ft)
  // Convert real-world meters to approximate lat/lng offsets
  const lat = containerCoords[1];
  const lng = containerCoords[0];

  // Convert container dimensions to lat/lng offsets
  // At this latitude:
  // 1 degree latitude ≈ 111.32 km
  // 1 degree longitude ≈ 83.2 km (varies with latitude)
  const latOffset = (2.438 / 2) / 111320; // Half-width in latitude degrees (2.438m)
  const lngOffset = (6.096 / 2) / 83200; // Half-length in longitude degrees (6.096m)

  // TODO add something like a small triangle to indicate the doors side

  return polygon([[
    [lng - lngOffset, lat - latOffset],
    [lng + lngOffset, lat - latOffset],
    [lng + lngOffset, lat + latOffset],
    [lng - lngOffset, lat + latOffset],
    [lng - lngOffset, lat - latOffset] // Close the polygon
  ]], {
    name: containerName ?? `Container of ${barrioFeature.properties.name}`,
    isContainer: true,
  });
}
