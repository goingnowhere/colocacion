import L from 'leaflet';
import 'leaflet.locatecontrol';
import 'leaflet.polylinemeasure';
import 'leaflet-copy-coordinates-control';
import '@geoman-io/leaflet-geoman-free';
import ToKML from '@maphubs/tokml';
import { addPowerGridTomap } from './_addPowerGrid';
import { addPointsOfInterestsTomap } from './_addPOI';
import { addLightningRodsToMap } from './_addLightningRods';
import { addLegends } from './_addLegends';

import { loadGeoJsonFeatureCollections } from '../loaders/loadGeoJsonFeatureCollections';

import { hash } from '../utils';
import { showNotification, showDrawer } from '../messages';
import { Editor } from '../editor';

/** Initializes the leaflet map and load data to create layers */
export const createMap = async () => {
    // Define the default visible map layers
    let visibleLayers = new Set(['Placement', 'Placement_map', 'POI']);

    // Create map
    const map = L.map('map', {
        zoomControl: false,
        maxZoom: 21,
        minZoom: 17,
        drawControl: true,
        attributionControl: false,
    }).setView([41.69964, -0.13717], 17);

    // Create map groups
    map.groups = {
        lightningRods: new L.LayerGroup(),
        placement: new L.LayerGroup(),
        mapstuff: new L.LayerGroup(),
        neighbourhoods: new L.LayerGroup(),
        quarters: new L.LayerGroup(),
        plazas: new L.LayerGroup(),
        poi: new L.LayerGroup(),
        powergrid: new L.LayerGroup(),
        soundspots: new L.LayerGroup(),
    };

    // Add the Google Satellite layer
    map.groups.googleSatellite = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        maxZoom: 21,
        maxNativeZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    }).addTo(map);

    // Load reference drawings
    // fetch('./data/analysis/references.geojson')
    //     .then((response) => response.json())
    //     .then((response) => {
    //         L.geoJSON(response.features, { style: { color: '#ffffff', weight: 1 } }).addTo(map.groups.mapstuff);
    //     });

    await loadGeoJsonFeatureCollections(map, 'type', './data/bl24/placement_areas.geojson'); // FIXME kept because all the necessary layers it contains are not yet in nw25/placement-areas.geojson
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/CampingZones.geojson', false, (props) => ({
        ...props,
        type: 'area',
    }));
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/norg.geojson', true, (props) => ({
        ...props,
        name: props.Name,
        type: props.Name === 'Parking lot' ? 'parking' : 'norg',
    }));
    await loadGeoJsonFeatureCollections(map, 'type', './data/nw25/SoundZone.geojson', false, (props) => ({
        type: `${props.soundZone}soundzone`,
    }));

    await loadGeoJsonFeatureCollections(map, 'type', './data/bl24/plazas.geojson');
    await loadGeoJsonFeatureCollections(map, 'type', './data/bl24/neighbourhoods.geojson');

    // Combine the Placement Area layers
    map.groups.area.addTo(map.groups.mapstuff);
    map.removeLayer(map.groups.area);
    map.groups.hiddenforbidden.addTo(map.groups.mapstuff);

    // Add known objects
    map.groups.parking.addTo(map.groups.mapstuff);
    map.removeLayer(map.groups.parking);
    map.groups.norg.addTo(map.groups.mapstuff);
    map.removeLayer(map.groups.norg);

    // Camp names layer - used by the editor to render names of placement
    map.groups.names = new L.LayerGroup();
    map.groups.names.addTo(map);

    // Combine and add sound zones
    map.groups.soundguide = new L.LayerGroup();
    map.groups.bluesoundzone.addTo(map.groups.soundguide);
    map.removeLayer(map.groups.bluesoundzone);
    map.groups.greensoundzone.addTo(map.groups.soundguide);
    map.removeLayer(map.groups.greensoundzone);
    map.groups.yellowsoundzone.addTo(map.groups.soundguide);
    map.removeLayer(map.groups.yellowsoundzone);
    map.groups.orangesoundzone.addTo(map.groups.soundguide);
    map.removeLayer(map.groups.orangesoundzone);
    map.groups.redsoundzone.addTo(map.groups.soundguide);
    map.removeLayer(map.groups.redsoundzone);

    // TODO: Its unknown what this does
    map.on('overlayadd', function (eventLayer) {
        map.groups.names.setZIndex(101);
        if (eventLayer.name === 'Soundguide') {
            map.groups.bluesoundzone.bringToBack();
            map.groups.greensoundzone.bringToBack();
            map.groups.yellowsoundzone.bringToBack();
            map.groups.orangesoundzone.bringToBack();
            map.groups.redsoundzone.bringToBack();
        }
    });

    var availableLayers = {
        Placement_map: map.groups.mapstuff,
        POI: map.groups.poi,
        PowerGrid: map.groups.powergrid,
        LightningRods: map.groups.lightningRods,
        Soundguide: map.groups.soundguide,
        Placement: map.groups.placement,
        Names: map.groups.names,
    };

    // Initialize the editor
    const editor = new Editor(map, map.groups);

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

    // Add the download button
    const downloadButton = L.Control.extend({
        options: { position: 'topleft' },
        onAdd: () => {
            let btn = L.DomUtil.create('button', 'leaflet-bar help-button');
            btn.title = 'Save everything';
            btn.textContent = '💾';
            L.DomEvent.disableClickPropagation(btn);

            btn.onclick = async () => {
                const quit = !confirm(
                    'This will download all the current map information as several KML and GeoJSON files, are you sure?',
                );
                if (quit) {
                    return;
                }
                const exportableLayers = [
                    ['mapstuff'],
                    ['poi'],
                    ['powergrid'],
                    ['soundguide'],
                    ['plazas'],
                    ['names'],
                    ['neighbourhoods'],
                    ['placement'],
                ];
                showNotification('Downloading map data...');
                for (const [groupName] of exportableLayers) {
                    try {
                        const layer = map.groups[groupName];
                        const geojson = layer.toGeoJSON();
                        var kml = ToKML(geojson, {
                            documentName: groupName,
                            name: 'name',
                            description: 'description',
                        });
                        for (const [data, filetype] of [
                            [kml, '.kml'],
                            [JSON.stringify(geojson), '.geojson'],
                        ]) {
                            const link = document.createElement('a');
                            const uri = 'data:text/kml;charset=utf-8,' + encodeURIComponent(data);
                            link.download = groupName + filetype;
                            link.target = '_blank';
                            link.href = uri;
                            link.click();
                            console.log('Downloading map data from layergroup ' + groupName);
                            await new Promise((r) => setTimeout(r, 500));
                        }
                    } catch (err) {
                        console.error(err);
                        console.warn('Failed to download map data from layergroup ' + groupName);
                    }
                }
            };

            return btn;
        },
    });
    map.addControl(new downloadButton());

    // Add the measure tool
    let polylineMeasure = L.control.polylineMeasure({ measureControlLabel: '&#128207;', arrow: { color: '#0000' } });
    polylineMeasure.addTo(map);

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
        console.log(e.latlng);
        coordinatesControl.setCoordinates(e);
    });

    // Add points of interests to the map
    await addPointsOfInterestsTomap('poi.json', map.groups.poi);

    // Add lightning rods to map
    await addLightningRodsToMap(map.groups.lightningRods);

    // Add the power grid to the map
    await addPowerGridTomap(map.groups.powergrid);

    // Add soundspots and add it to the soundguide layer
    await addPointsOfInterestsTomap('soundspots.json', map.groups.soundspots);
    map.groups.soundspots.addTo(map.groups.soundguide);
    map.removeLayer(map.groups.soundspots);

    // Add layer control and legends
    await addLegends(map, availableLayers, visibleLayers);

    // Load all entities from the API
    await editor.addAPIEntities();
    map.groups.placement.addTo(map);

    // Access the query string and zoom to entity if id is present
    const urlParams = new URLSearchParams(window.location.search);
    const id = Number(urlParams.get('id'));
    if (id) {
        editor.gotoEntity(id);
    }

    // Done!
    showNotification('Loaded everything!', 'success');
};
