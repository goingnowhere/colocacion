import L from 'leaflet'

const TRIGGER_CLICK_COUNT = 7
const TRIGGER_CLICK_INTERVAL = 1000 // ms
const STORAGE_KEY = 'user-spots'
const SIZE = 5;
const COLOR = 'red';

export function addUserSpotsToMap(map: L.Map, triggerElement: HTMLElement) {
    if (!isUserSpotsFeatureEnabled()) {
        addTriggerListener(triggerElement, enableUserSpotsFeature)
        return
    }

    const setClickMarker = getClickMarkerSetter(map)
    const setControl = getControlSetter(map)
    const spotsLayerGroup = new L.LayerGroup().addTo(map)

    map.on('click', (e) => {
        const { lat, lng } = e.latlng
        const coordinates: L.LatLngTuple = [lat, lng]
        setClickMarker(coordinates)
        setControl('Save Spot', () => {
            handleCreateSpot(coordinates)
            refreshSpots()
        })
    })

    refreshSpots()

    // Helpers

    function refreshSpots() {
        spotsLayerGroup.clearLayers()
        for (const spot of storage.loadSpots()) {
            L.circle(spot.coordinates, {
                radius: SIZE,
                weight: 1,
                color: COLOR,
                fillColor: COLOR,
                fillOpacity: 1,
            })
                .bindTooltip(spot.text, {
                    className: 'name-tooltip',
                })
                .on('click', (e) => {
                    L.DomEvent.stopPropagation(e)
                    setClickMarker(null)
                    setControl('Edit Spot', () => {
                        handleEditSpot(spot)
                        refreshSpots()
                    })
                })
                .addTo(spotsLayerGroup)
        }
    }
}

function addTriggerListener(element: HTMLElement, callback: () => void) {
    let clickCount = 0;
    let lastClickTime = 0;

    element.addEventListener('click', () => {
        const now = Date.now();
        if (now - lastClickTime < TRIGGER_CLICK_INTERVAL) {
            clickCount++;
            if (clickCount >= TRIGGER_CLICK_COUNT) {
                callback()
            }
        } else {
            clickCount = 1;
        }
        lastClickTime = now;
    })
}

function enableUserSpotsFeature() {
    if (storage.loadSpots() === null) {
        storage.saveSpots([])
    }
    location.reload()
}

function isUserSpotsFeatureEnabled() {
    return storage.loadSpots() !== null
}

function getClickMarkerSetter(map: L.Map) {
    let marker: L.Circle | null = null

    return (coordinates: L.LatLngTuple | null) => {
        if (marker) {
            marker.removeFrom(map)
        }
        if (!coordinates) {
            return
        }
        marker = L.circle(coordinates, {
            radius: SIZE / 2,
            weight: 0,
            color: COLOR,
            fillColor: COLOR,
            fillOpacity: 0.5,
        })
            .addTo(map)
    }
}

function getControlSetter(map: L.Map) {
    let control: L.Control | null = null

    return (text: string, callback: () => void) => {
        if (control) {
            map.removeControl(control)
        }

        const button = L.DomUtil.create('button');
        button.innerText = text
        button.onclick = callback

        control = L.control({ position: 'bottomleft' });
        control.onAdd = () => button
        control.addTo(map)
    }
}

function handleCreateSpot(coordinates: L.LatLngTuple) {
    const text = prompt('Save spot')
    if (text?.trim().length > 0) {
        storage.createSpot(coordinates, text)
    }
}

function handleEditSpot(spot: Spot) {
    const text = prompt('Edit spot (leave empty to delete)', spot.text)
    if (text === null) {
        return
    }
    if (text.trim().length > 0) {
        storage.updateSpot(spot.timestamp, text)
    } else {
        storage.removeSpot(spot.timestamp)
    }
}

const storage = {
    loadSpots() {
        const json = localStorage.getItem(STORAGE_KEY)
        return JSON.parse(json)
    },
    saveSpots(spots: Spot[]) {
        const json = JSON.stringify(spots)
        localStorage.setItem(STORAGE_KEY, json)
    },
    createSpot(coordinates: L.LatLngTuple, text: string) {
        const spots = storage.loadSpots()
        const newSpot = {
            coordinates,
            text,
            timestamp: Date.now(),
        }
        const updated = [...spots, newSpot]
        storage.saveSpots(updated)
    },
    updateSpot(timestamp: number, text: string) {
        const spots = storage.loadSpots()
        const updated = spots.map(s => s.timestamp === timestamp ? ({ ...s, text }) : s)
        storage.saveSpots(updated)
    },
    removeSpot(timestamp: number) {
        const spots = storage.loadSpots()
        const updated = spots.filter(s => s.timestamp !== timestamp)
        storage.saveSpots(updated)
    }
}

interface Spot {
    coordinates: L.LatLngTuple,
    text: string,
    timestamp: number,
}
