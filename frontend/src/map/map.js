import L from 'leaflet';
import 'leaflet.locatecontrol';
import 'leaflet.polylinemeasure';
import 'leaflet-copy-coordinates-control';
import '@geoman-io/leaflet-geoman-free';
import ToKML from '@maphubs/tokml';
import { IS_EDITING_POSSIBLE } from '../../SETTINGS';
import { addBarriosToMap } from './_addBarrios';
import { addPointsOfInterestsTomap } from './_addPOI';
import { addLightningRodsToMap } from './_addLightningRods';
import { addSignsToMap } from './_addSigns';
import { addArtToMap } from './_addArt';
import { addPowerToMap } from './_addPower';
import { addLegends } from './_addLegends';
import { addLiveLocationButtonToMap } from './_addLiveLocationButton';
import { addUserSpotsToMap } from './_addUserSpots';
import { addFireToMap } from './_addFire';

import { loadGeoJsonFeatureCollections } from '../loaders/loadGeoJsonFeatureCollections';

import { hash } from '../utils';
import { adjustTooltipsFontSize } from '../utils/adjustTooltipsFontSize';
import { hideOverlappingTooltips } from '../utils/hideOverlappingTooltips';
import { showNotification, showDrawer } from '../messages';
import { Editor } from '../editor';

/** Initializes the leaflet map and load data to create layers */
export const createMap = async () => {
    // Define the default visible map layers
    let visibleLayers = new Set(['Barrios', 'Roads', 'Free Camping']);

    // Create map
    const map = L.map('map', {
        zoomControl: false,
        maxZoom: 20,
        minZoom: 16,
        drawControl: true,
        attributionControl: false,
    }).setView([41.69964, -0.13717], 17);

    // Create map groups
    map.groups = {
        barrios: new L.LayerGroup(),
        containers: new L.LayerGroup(),
        lightningRods: new L.LayerGroup(),
        placement: new L.LayerGroup(),
        mapstuff: new L.LayerGroup(),
        poi: new L.LayerGroup(),
        signs: new L.LayerGroup(),
        art: new L.LayerGroup(),
        power: new L.LayerGroup(),
        fire: new L.LayerGroup(),
    };

    // Add the Google Satellite layer
    map.groups.googleSatellite = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 23,
        maxNativeZoom: 22,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    }).addTo(map);

    // Load reference drawings
    // fetch('./data/analysis/references.geojson')
    //     .then((response) => response.json())
    //     .then((response) => {
    //         L.geoJSON(response.features, { style: { color: '#ffffff', weight: 1 } }).addTo(map.groups.mapstuff);
    //     });

    // await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/CampingZones.geojson', false, (props) => ({
    //     ...props,
    //     type: 'area',
    // }));
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/freecamping.geojson', true, (props) => ({
        ...props,
        name: props.Name,
        type: 'freecamping',
    }));
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/roads.geojson', false, (props) => ({
        ...props,
        type: 'road',
    }));
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/norg.geojson', 'permanent', (props) => ({
        ...props,
        name: props.Name,
        type: props.Name.toLowerCase().includes('parking') ? 'parking' : 'norg',
    }));
    // await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/SoundZone.geojson', false, (props) => ({
    //     type: `${props.soundZone}soundzone`,
    // }));
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/power-lines.geojson', false, (props) => ({
        ...props,
        type: 'power',
        name: JSON.stringify(props),
    }));
    // await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/KidsFriendlyZone.geojson', false, (props) => ({
    //     ...props,
    //     type: 'kidsfriendly',
    // }));
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/containers.geojson', true);

    // Combine the Placement Area layers
    // map.groups.area.addTo(map.groups.mapstuff);
    // map.removeLayer(map.groups.area);

    // Add known objects
    map.groups.parking.addTo(map.groups.mapstuff);
    map.removeLayer(map.groups.parking);
    map.groups.norg.addTo(map.groups.mapstuff);
    map.removeLayer(map.groups.norg);

    // // Combine and add sound zones
    // map.groups.soundguide = new L.LayerGroup();
    // map.groups.bluesoundzone.addTo(map.groups.soundguide);
    // map.removeLayer(map.groups.bluesoundzone);
    // map.groups.greensoundzone.addTo(map.groups.soundguide);
    // map.removeLayer(map.groups.greensoundzone);
    // map.groups.yellowsoundzone.addTo(map.groups.soundguide);
    // map.removeLayer(map.groups.yellowsoundzone);
    // map.groups.orangesoundzone.addTo(map.groups.soundguide);
    // map.removeLayer(map.groups.orangesoundzone);
    // map.groups.redsoundzone.addTo(map.groups.soundguide);
    // map.removeLayer(map.groups.redsoundzone);

    map.addLayer(map.groups.mapstuff);

    // Merge container and cabin layer groups
    map.groups.container.addTo(map.groups.containers);
    map.removeLayer(map.groups.container);
    map.groups.cabin.addTo(map.groups.containers);
    map.removeLayer(map.groups.cabin);

    // Move layers behind barrios
    map.on('overlayadd', function (eventLayer) {
        switch (eventLayer.name) {
            // case 'Sound': {
            //     map.groups.bluesoundzone.bringToBack();
            //     map.groups.greensoundzone.bringToBack();
            //     map.groups.yellowsoundzone.bringToBack();
            //     map.groups.orangesoundzone.bringToBack();
            //     map.groups.redsoundzone.bringToBack();
            // }
            case 'Free Camping': {
                map.groups.freecamping.bringToBack();
            }
            case 'Roads': {
                map.groups.road.bringToBack();
            }
            // case 'Kids Friendly': {
            //     map.groups.kidsfriendly.bringToBack();
            // }
        }
    });

    var availableLayers = {
        "Barrios": map.groups.barrios,
        Containers: map.groups.containers,
        "Points of Interest": map.groups.poi,
        "Free Camping": map.groups.freecamping,
        LightningRods: map.groups.lightningRods,
        // Sound: map.groups.soundguide,
        // "Kids Friendly": map.groups.kidsfriendly,
        "Roads": map.groups.road,
        "Signs": map.groups.signs,
        "Art": map.groups.art,
        "Power": map.groups.power,
        "Fire": map.groups.fire,
    };

    // Initialize the editor
    const editor = new Editor(map, map.groups);

    if (IS_EDITING_POSSIBLE) {
        // Add the guide button
        const guideButton = L.Control.extend({
            options: { position: 'topleft' },
            onAdd: () => {
                let btn = L.DomUtil.create('button', 'leaflet-bar help-button');
                btn.title = 'Guide to the placement process';
                btn.textContent = '⛑️';
                L.DomEvent.disableClickPropagation(btn);

                btn.onclick = () => {
                    showDrawer({
                        file: 'guide-home',
                        position: 'end',
                        onClose: () => {
                            localStorage.setItem('hasSeenPlacementWelcome', 'true');
                        },
                    });
                };

                return btn;
            },
        });
        map.addControl(new guideButton());

        // Add Discord button
        const discordButton = L.Control.extend({
            options: { position: 'topleft' },
            onAdd: () => {
                let btn = L.DomUtil.create('button', 'leaflet-bar help-button');
                btn.title = 'Discuss with other barrios and the placement team on Discord';
                btn.textContent = '💬';
                L.DomEvent.disableClickPropagation(btn);

                btn.onclick = () => {
                    window.open('https://discord.com/channels/691576576961151006/1363438754487996466', '_blank');
                };

                return btn;
            },
        });
        map.addControl(new discordButton());

        // // Add the download button
        // const downloadButton = L.Control.extend({
        //     options: { position: 'topleft' },
        //     onAdd: () => {
        //         let btn = L.DomUtil.create('button', 'leaflet-bar help-button');
        //         btn.title = 'Save everything';
        //         btn.textContent = '💾';
        //         L.DomEvent.disableClickPropagation(btn);

        //         btn.onclick = async () => {
        //             const quit = !confirm(
        //                 'This will download all the current map information as several KML and GeoJSON files, are you sure?',
        //             );
        //             if (quit) {
        //                 return;
        //             }
        //             const exportableLayers = [
        //                 ['mapstuff'],
        //                 ['poi'],
        //                 ['powergrid'],
        //                 ['soundguide'],
        //                 ['placement'],
        //             ];
        //             showNotification('Downloading map data...');
        //             for (const [groupName] of exportableLayers) {
        //                 try {
        //                     const layer = map.groups[groupName];
        //                     const geojson = layer.toGeoJSON();
        //                     var kml = ToKML(geojson, {
        //                         documentName: groupName,
        //                         name: 'name',
        //                         description: 'description',
        //                     });
        //                     for (const [data, filetype] of [
        //                         [kml, '.kml'],
        //                         [JSON.stringify(geojson), '.geojson'],
        //                     ]) {
        //                         const link = document.createElement('a');
        //                         const uri = 'data:text/kml;charset=utf-8,' + encodeURIComponent(data);
        //                         link.download = groupName + filetype;
        //                         link.target = '_blank';
        //                         link.href = uri;
        //                         link.click();
        //                         console.log('Downloading map data from layergroup ' + groupName);
        //                         await new Promise((r) => setTimeout(r, 500));
        //                     }
        //                 } catch (err) {
        //                     console.error(err);
        //                     console.warn('Failed to download map data from layergroup ' + groupName);
        //                 }
        //             }
        //         };

        //         return btn;
        //     },
        // });
        // map.addControl(new downloadButton());
    }

    // Add the coordinates tool
    let coordinatesControl = new L.Control.Coordinates({
        position: 'topright',
        latitudeText: 'lat',
        longitudeText: 'lng',
        promptText: 'Current Coordinaes:',
        precision: 10,
    });
    coordinatesControl.addTo(map);

    // FIXME fisabled the layer synchronisation with the URL, that's messing up with the order of the layers
    // // Make all layers in the URL hash visible on load
    // map.on('hashmetainit', function (initState) {
    //     hash.decode(initState.meta);
    //     hash.layers.filter((name) => name in availableLayers).forEach((layerName) => visibleLayers.add(layerName));
    visibleLayers.forEach((layer) => map.addLayer(availableLayers[layer]));
    // });

    // // Add any visible layers to in the URL hash
    // map.on('overlayadd', function (event) {
    //     visibleLayers.add(event.name);
    //     hash.layers = visibleLayers;
    // });

    // // Remove any hidden layers from the URL hash
    // map.on('overlayremove', function (event) {
    //     visibleLayers.delete(event.name);
    //     hash.layers = visibleLayers;
    // });

    // ON LOAD

    // Link the map to the URL hash
    hash.map = map;

    // Force the URL hash to update on the initial load.
    // hash.layers = visibleLayers;

    // Log the the lat and long to the console when clicking the map or a layer or marker
    map.on('click', function (e) {
        console.debug(e.latlng);
        coordinatesControl.setCoordinates(e);
        clickedCoordinates = e.latlng
    });

    map.on('zoomend', () => adjustTooltipsFontSize(map))
    map.on('zoomend', hideOverlappingTooltips);

    // Add barrios to the map
    await addBarriosToMap(map.groups.barrios);

    // Add points of interests to the map
    await addPointsOfInterestsTomap('poi.geojson', map.groups.poi);

    // Add lightning rods to map
    await addLightningRodsToMap(map.groups.lightningRods);

    // Add signs to the map
    await addSignsToMap(map.groups.signs);

    // Add art to the map
    await addArtToMap(map.groups.art);

    await addPowerToMap(map.groups.power);

    // Add layer control and legends
    await addLegends(map, availableLayers, visibleLayers);

    await addFireToMap(map.groups.fire);

    // Load all entities from the API
    // COMMENTED OUT NOW THAT PLACEMENT IS FINISHED
    // await editor.addAPIEntities();
    // map.groups.placement.addTo(map);

    // Access the query string and zoom to entity if id is present
    const urlParams = new URLSearchParams(window.location.search);
    const id = Number(urlParams.get('id'));
    if (id) {
        editor.gotoEntity(id);
    }

    if (!IS_EDITING_POSSIBLE) {
        editor.addSearchControl([
            map.groups.mapstuff,
            map.groups.barrios,
            map.groups.freecamping,
            map.groups.art,
        ]);
    }

    // Add the measure tool
    let polylineMeasure = L.control.polylineMeasure({ measureControlLabel: '&#128207;', arrow: { color: '#0000' } });
    polylineMeasure.addTo(map);

    hideOverlappingTooltips()

    // Add scale indicator to the UI
    L.control.scale({ metric: true, imperial: false, position: 'bottomright' }).addTo(map);

    // Add all toggable layers as a control to the map
    L.control.layers(undefined, availableLayers, { position: 'bottomright' }).addTo(map);

    addLiveLocationButtonToMap(map);

    addUserSpotsToMap(map, polylineMeasure.getContainer())

    // Done!
    showNotification('Loaded everything!', 'success');
};
