import type { Feature, FeatureCollection, Polygon, Point } from "geojson";
import L from "leaflet";
import { getStyleFunction } from "../loaders/_layerStyles";
import { ENTITY_API_ADDRESS, MapEntityRepository } from "../entities/repository";
import { featureCollection, center, point, polygon } from "@turf/turf";
import "@geoman-io/leaflet-geoman-free";


interface BarrioProperties {
  type: never;
  id: number;
  name: string;
  containers: number;
}

interface ContainerProperties {
  type: 'container';
  id: number;
  name: string;
}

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
  // Create entity repository for saving containers
  const entityRepository = new MapEntityRepository(() => []);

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
  const otherBarrios = featureCollection(otherEntities.map((b) => b.geojson.features[0]! as Feature<Polygon, BarrioProperties>));
  const otherContainers = featureCollection(otherEntities.flatMap((b) => b.geojson.features.filter((f) => f.properties.type === 'container')));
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

  const barrio = selectedEntity.geojson.features[0]!;
  const containers = featureCollection(selectedEntity.geojson.features.filter((f) => f.properties.type ===
  // TODO add a title "Place containes of barrio <name>"
  // TODO add a legend / instructions

  // Add the selected barrio with a highlighted style
'container'));
  L.geoJSON(barrio, {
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
  // TODO Idea: center/fit the view on the barrio and containers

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

  // TODO Save button to send the change to the back-end
  // TODO after cancel or save, come back to the main map


  // // The first feature of each barrio is its area, the rest will be its other objects like containers
  // const barrioAreas = featureCollection(barrios.map((b) => b.features[0]!));
  // const containers = featureCollection(barrios.flatMap((b) => b.features.filter((f) => f.properties.type === 'container')));
  // L.geoJSON(barrioAreas, {
  //   pmIgnore: true,
  //   style: getStyleFunction('barrio'),
  //   onEachFeature: function (feature, layer) {
  //     layer.bindTooltip(feature.properties.name, {
  //       className: 'name-tooltip'
  //     });

  //     // Add popup on click
  //     const popupContent = document.createElement('div');
  //     popupContent.innerHTML = `
  //       <b>${feature.properties.name}</b><br>
  //       Containers: ${feature.properties.containers}
  //     `;

  //     // Create and append the "Add Container" button
  //     const addContainerBtn = document.createElement('button');
  //     addContainerBtn.textContent = 'Add Container';
  //     addContainerBtn.style.marginTop = '10px';
  //     addContainerBtn.className = 'add-container-btn';
  //     popupContent.appendChild(addContainerBtn);

  //     // Create references to our UI elements
  //     let activeContainer: L.GeoJSON | null = null;
  //     let containerSaveForm: HTMLElement | null = null;
  //     let instructionMsg: HTMLElement | null = null;

  //     // Add click handler for the button
  //     addContainerBtn.addEventListener('click', () => {
  //       // Close the popup
  //       layer.closePopup();

  //       // Get center point of the barrio area
  //       const barrioFeature = layer.feature as Feature<Polygon>;
  //       const barrioCenter = center(barrioFeature.geometry);

  //       // Create a container polygon (rectangle 5x5 meters by default)
  //       const containerCoords = barrioCenter.geometry.coordinates;

  //       // Create a container polygon with standard 20ft shipping container dimensions: 6.096m x 2.438m (20ft x 8ft)
  //       // Convert real-world meters to approximate lat/lng offsets
  //       const lat = containerCoords[1];
  //       const lng = containerCoords[0];

  //       // Convert container dimensions to lat/lng offsets
  //       // At this latitude:
  //       // 1 degree latitude ≈ 111.32 km
  //       // 1 degree longitude ≈ 83.2 km (varies with latitude)
  //       const latOffset = (2.438 / 2) / 111320; // Half-width in latitude degrees (2.438m)
  //       const lngOffset = (6.096 / 2) / 83200; // Half-length in longitude degrees (6.096m)

  //       // Get barrio information
  //       const barrioId = barrioFeature.properties.id;
  //       const barrioEntity = barrios.find((b) => b.features[0].properties.id === barrioId);
  //       if (!barrioEntity) {
  //         throw Error("Parent barrio not found");
  //       }

  //       const containerFeature = polygon([[
  //         [lng - lngOffset, lat - latOffset],
  //         [lng + lngOffset, lat - latOffset],
  //         [lng + lngOffset, lat + latOffset],
  //         [lng - lngOffset, lat + latOffset],
  //         [lng - lngOffset, lat - latOffset] // Close the polygon
  //       ]], {
  //         name: `New Container in ${feature.properties.name}`,
  //         type: 'container',
  //         barrioId: barrioFeature.properties.id,
  //         id: Math.max(0, ...barrioEntity.features.filter((f) => f.properties.type === 'container').map((f) => f.properties.id ?? 0)) + 1
  //       });

  //       // Add container to map with the container style
  //       activeContainer = L.geoJSON(containerFeature, {
  //         style: getStyleFunction('container'),
  //       }).addTo(map);

  //       // Enable dragging with Leaflet-Geoman
  //       activeContainer.pm.enable({
  //         allowEditing: false,
  //         allowRotation: true,
  //         allowRemoval: false,
  //         draggable: true,
  //       });
  //       map.pm.addControls({
  //         drawControls: false,
  //         editControls: true,
  //         optionsControls: false,
  //         customControls: false,

  //         editMode: false,
  //         cutPolygon: false,
  //         dragMode: true,
  //         rotateMode: true,
  //         removalMode: false,
  //       });

  //       // Add instruction message
  //       instructionMsg = document.createElement('div');
  //       instructionMsg.style.position = 'fixed';
  //       instructionMsg.style.top = '20px';
  //       instructionMsg.style.left = '50%';
  //       instructionMsg.style.transform = 'translateX(-50%)';
  //       instructionMsg.style.padding = '10px';
  //       instructionMsg.style.background = 'rgba(0, 0, 0, 0.7)';
  //       instructionMsg.style.color = 'white';
  //       instructionMsg.style.borderRadius = '5px';
  //       instructionMsg.style.zIndex = '1000';
  //       instructionMsg.style.textAlign = 'center';
  //       instructionMsg.textContent = 'Use the move or rotate buttons on the left, and ajust the position of the container.';
  //       document.body.appendChild(instructionMsg);

  //       // Create container save form
  //       if (containerSaveForm) {
  //         document.body.removeChild(containerSaveForm);
  //       }

  //       containerSaveForm = document.createElement('div');
  //       containerSaveForm.className = 'container-save-form';
  //       containerSaveForm.style.position = 'fixed';
  //       containerSaveForm.style.bottom = '20px';
  //       containerSaveForm.style.left = '20px';
  //       containerSaveForm.style.padding = '15px';
  //       containerSaveForm.style.background = 'white';
  //       containerSaveForm.style.border = '1px solid #ccc';
  //       containerSaveForm.style.borderRadius = '5px';
  //       containerSaveForm.style.zIndex = '1000';

  //       containerSaveForm.innerHTML = `
  //         <h3>New Container</h3>
  //         <div>
  //           <label for="container-name">Name:</label>
  //           <input type="text" id="container-name" value="Container in ${feature.properties.name}">
  //         </div>
  //         <div style="margin-top: 10px;">
  //           <button id="save-container-btn">Save Container</button>
  //           <button id="cancel-container-btn">Cancel</button>
  //         </div>
  //       `;

  //       document.body.appendChild(containerSaveForm);

  //       // Add event listeners to save and cancel buttons
  //       document.getElementById('save-container-btn')?.addEventListener('click', async () => {
  //         if (!activeContainer) return;

  //         // Get the updated GeoJSON after edits
  //         const containerGeoJSON = ((activeContainer as L.GeoJSON).toGeoJSON() as FeatureCollection).features[0] as Feature<Polygon, { id: number; name: string; barrioId: number; type: 'container'}>;
  //         const containerName = (document.getElementById('container-name') as HTMLInputElement).value;

  //         // Update the properties
  //         containerGeoJSON.properties.name = containerName;

  //         // Save to backend
  //         try {
  //           // TODO Add the container to its barrio featureCollection and save it
  //           const barrio = barrios.find((fC) => fC.features[0].properties.id === containerGeoJSON.properties.barrioId);
  //           if (!barrio) {
  //             throw new Error(`Could not find the associated barrio (id: ${containerGeoJSON.properties.barrioId})`);
  //           }

  //           const modifiedBarrio = {
  //             ...barrio,
  //             features: [
  //               ...barrio.features,
  //               containerGeoJSON
  //             ]
  //           };

  //           const response = await fetch(`${ENTITY_API_ADDRESS}/${barrioId}`, {
  //             method: 'PUT',
  //             headers: {
  //               'Content-Type': 'application/json'
  //             },
  //             body: JSON.stringify({
  //               id: containerGeoJSON.properties.barrioId,
  //               timeStamp: (new Date()).toISOString(),
  //               geoJson: JSON.stringify(modifiedBarrio)
  //             })
  //           });
  //           if (!response.ok) {
  //             throw new Error(await response.text());
  //           }

  //           // Update the local data
  //           barrios.splice(barrios.findIndex((fC) => fC.features[0].properties.id === containerGeoJSON.properties.barrioId), 1, modifiedBarrio)

  //           console.log('Container saved successfully');
  //           // Disable edit mode
  //           map.pm.disableGlobalEditMode();
  //           map.pm.removeControls();

  //           // Remove the form and instruction message
  //           if (containerSaveForm) {
  //             document.body.removeChild(containerSaveForm);
  //             containerSaveForm = null;
  //           }

  //           if (instructionMsg) {
  //             document.body.removeChild(instructionMsg);
  //             instructionMsg = null;
  //           }

  //           // Show success message
  //           const successMsg = document.createElement('div');
  //           successMsg.style.position = 'fixed';
  //           successMsg.style.bottom = '20px';
  //           successMsg.style.left = '20px';
  //           successMsg.style.padding = '15px';
  //           successMsg.style.background = 'rgba(76, 175, 80, 0.8)';
  //           successMsg.style.color = 'white';
  //           successMsg.style.borderRadius = '5px';
  //           successMsg.style.zIndex = '1000';
  //           successMsg.textContent = `Container "${containerName}" saved successfully!`;
  //           document.body.appendChild(successMsg);

  //           // Remove message after 3 seconds
  //           setTimeout(() => {
  //             document.body.removeChild(successMsg);
  //           }, 3000);
  //         } catch (error) {
  //           console.error('Error saving container:', error);
  //           alert('Failed to save container. Please try again.');
  //         }
  //       });

  //       document.getElementById('cancel-container-btn')?.addEventListener('click', () => {
  //         // Disable edit mode
  //         map.pm.disableGlobalEditMode();

  //         // Remove container from map
  //         if (activeContainer) {
  //           map.removeLayer(activeContainer);
  //           activeContainer = null;
  //         }

  //         // Remove the form and instruction message
  //         if (containerSaveForm) {
  //           document.body.removeChild(containerSaveForm);
  //           containerSaveForm = null;
  //         }

  //         if (instructionMsg) {
  //           document.body.removeChild(instructionMsg);
  //           instructionMsg = null;
  //         }
  //       });
  //     });

  //     // Bind the HTML element to the popup
  //     layer.bindPopup(popupContent);
  //   },
  // }).addTo(map);

  // // References for container editing
  // let activeContainer: L.GeoJSON | null = null;
  // let containerSaveForm: HTMLElement | null = null;
  // let instructionMsg: HTMLElement | null = null;

  // L.geoJSON(containers, {
  //   style: getStyleFunction('container'),
  //   onEachFeature: function (feature, layer) {
  //       layer.bindTooltip(feature.properties.name, {
  //         className: 'name-tooltip'
  //       });

  //       layer.pm.disable();

  //       const popupContent = document.createElement('div');
  //       popupContent.innerHTML = `
  //         <b>${feature.properties.name}</b>
  //       `;

  //       // Add buttons container with styling
  //       const buttonsContainer = document.createElement('div');
  //       buttonsContainer.className = 'container-buttons';
  //       buttonsContainer.style.marginTop = '10px';
  //       buttonsContainer.style.display = 'flex';
  //       buttonsContainer.style.gap = '8px';
  //       popupContent.appendChild(buttonsContainer);

  //       // Add edit button
  //       const editButton = document.createElement('button');
  //       editButton.textContent = 'Edit';
  //       editButton.className = 'edit-container-btn';
  //       buttonsContainer.appendChild(editButton);

  //       // Add remove button
  //       const removeButton = document.createElement('button');
  //       removeButton.textContent = 'Remove';
  //       removeButton.className = 'remove-container-btn';
  //       buttonsContainer.appendChild(removeButton);

  //       // Add event listeners
  //       editButton.addEventListener('click', () => {
  //         // Close the popup
  //         layer.closePopup();

  //         // Get the container feature and its barrio
  //         const containerId = feature.properties.id;
  //         const containerName = feature.properties.name;
  //         const barrioId = feature.properties.barrioId;

  //         console.log(`Editing container ${containerName} (${containerId}) from barrio ${barrioId}`);


  //         // Create an editable version of the container
  //         activeContainer = layer as L.GeoJSON;

  //         // Enable editing with Leaflet-Geoman
  //         activeContainer.pm.enable({
  //           allowEditing: false,
  //           allowRotation: true,
  //           allowRemoval: false,
  //           draggable: true,
  //         });
  //         map.pm.addControls({
  //           drawControls: false,
  //           editControls: true,
  //           optionsControls: false,
  //           customControls: false,

  //           editMode: false,
  //           cutPolygon: false,
  //           dragMode: true,
  //           rotateMode: true,
  //           removalMode: false,
  //         });

  //         // Add instruction message
  //         instructionMsg = document.createElement('div');
  //         instructionMsg.style.position = 'fixed';
  //         instructionMsg.style.top = '20px';
  //         instructionMsg.style.left = '50%';
  //         instructionMsg.style.transform = 'translateX(-50%)';
  //         instructionMsg.style.padding = '10px';
  //         instructionMsg.style.background = 'rgba(0, 0, 0, 0.7)';
  //         instructionMsg.style.color = 'white';
  //         instructionMsg.style.borderRadius = '5px';
  //         instructionMsg.style.zIndex = '1000';
  //         instructionMsg.style.textAlign = 'center';
  //         instructionMsg.textContent = 'Use the move or rotate buttons on the left, and adjust the position of the container.';
  //         document.body.appendChild(instructionMsg);

  //         // Create container edit form
  //         if (containerSaveForm) {
  //           document.body.removeChild(containerSaveForm);
  //         }

  //         containerSaveForm = document.createElement('div');
  //         containerSaveForm.className = 'container-save-form';
  //         containerSaveForm.style.position = 'fixed';
  //         containerSaveForm.style.bottom = '20px';
  //         containerSaveForm.style.left = '20px';
  //         containerSaveForm.style.padding = '15px';
  //         containerSaveForm.style.background = 'white';
  //         containerSaveForm.style.border = '1px solid #ccc';
  //         containerSaveForm.style.borderRadius = '5px';
  //         containerSaveForm.style.zIndex = '1000';

  //         containerSaveForm.innerHTML = `
  //           <h3>Edit Container</h3>
  //           <div>
  //             <label for="container-name">Name:</label>
  //             <input type="text" id="container-name" value="${containerName}">
  //           </div>
  //           <div style="margin-top: 10px;">
  //             <button id="save-container-btn">Save Changes</button>
  //             <button id="cancel-container-btn">Cancel</button>
  //           </div>
  //         `;

  //         document.body.appendChild(containerSaveForm);

  //         // Add event listeners to save and cancel buttons
  //         document.getElementById('save-container-btn')?.addEventListener('click', async () => {
  //           if (!activeContainer) return;

  //           // Get the updated GeoJSON after edits
  //           const containerGeoJSON = ((activeContainer as L.GeoJSON).toGeoJSON() as FeatureCollection).features[0] as Feature<Polygon, { id: number; name: string; barrioId: number; type: 'container' }>;
  //           const newContainerName = (document.getElementById('container-name') as HTMLInputElement).value;

  //           // Update the properties
  //           containerGeoJSON.properties.name = newContainerName;
  //           containerGeoJSON.properties.id = containerId;
  //           containerGeoJSON.properties.barrioId = barrioId;
  //           containerGeoJSON.properties.type = 'container';

  //           // Save the edited container inside its barrio
  //           console.log('Saving edited container:', containerGeoJSON);

  //           const barrio = barrios.find((b) => b.features[0].properties.id === barrioId);
  //           const updatedFeatures = barrio.features.map(f =>
  //             (f.properties.type === 'container' && f.properties.id === containerId)
  //               ? containerGeoJSON : f
  //           );
  //           const updatedBarrio = { ...barrio, features: updatedFeatures };
  //           const response = await fetch(`${ENTITY_API_ADDRESS}/${barrioId}`, {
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

  //           // Update the local data
  //           barrios.splice(barrios.findIndex((fC) => fC.features[0].properties.id === containerGeoJSON.properties.barrioId), 1, updatedBarrio);

  //           console.log('Container saved successfully');

  //           // Cleanup
  //           cleanup();

  //           // Show success message
  //           const successMsg = document.createElement('div');
  //           successMsg.style.position = 'fixed';
  //           successMsg.style.bottom = '20px';
  //           successMsg.style.left = '20px';
  //           successMsg.style.padding = '15px';
  //           successMsg.style.background = 'rgba(76, 175, 80, 0.8)';
  //           successMsg.style.color = 'white';
  //           successMsg.style.borderRadius = '5px';
  //           successMsg.style.zIndex = '1000';
  //           successMsg.textContent = `Container "${newContainerName}" updated successfully!`;
  //           document.body.appendChild(successMsg);

  //           // Remove message after 3 seconds
  //           setTimeout(() => {
  //             document.body.removeChild(successMsg);
  //           }, 3000);
  //         });

  //         document.getElementById('cancel-container-btn')?.addEventListener('click', () => {
  //           cleanup();
  //         });

  //         // Helper function to clean up after editing
  //         function cleanup() {
  //           // Disable edit mode
  //           map.pm.disableGlobalEditMode();
  //           map.pm.removeControls();

  //           // Remove the active container
  //           if (activeContainer) {
  //             activeContainer = null;
  //           }

  //           // Remove the form and instruction message
  //           if (containerSaveForm) {
  //             document.body.removeChild(containerSaveForm);
  //             containerSaveForm = null;
  //           }

  //           if (instructionMsg) {
  //             document.body.removeChild(instructionMsg);
  //             instructionMsg = null;
  //           }
  //         }
  //       });

  //       removeButton.addEventListener('click', () => {
  //         // Close the popup
  //         layer.closePopup();

  //         // Get the container feature and its barrio
  //         const containerId = feature.properties.id;
  //         const containerName = feature.properties.name;
  //         const barrioId = feature.properties.barrioId;

  //         // Ask for confirmation
  //         if (confirm(`Are you sure you want to remove the container "${feature.properties.name}"?`)) {
  //           // TODO: Implement the remove functionality
  //           // 1. Find the parent barrio
  //           // 2. Filter out this container from the barrio's features
  //           // 3. Save the updated barrio to the backend
  //           console.log(`Removing container ${containerName} (${containerId}) from barrio ${barrioId}`);

  //           // Pseudocode:
  //           // 1. Find barrio by barrioId
  //           // 2. Filter out the container with containerId
  //           // 3. Send PUT request to update the barrio without this container
  //           // 4. Update the local data and refresh the map
  //         }
  //       });

  //       layer.bindPopup(popupContent);
  //     }
  //   },
  // ).addTo(map);

}
