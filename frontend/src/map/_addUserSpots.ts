import L from 'leaflet'
import { getClickAndHoldHandler } from '../utils/clickAndHold'

const STORAGE_KEY = 'user-spots'
const SIZE = 5;
const COLOR = 'red';

const spotIcon = L.divIcon({
    className: 'user-spot',
    html: '<div></div>',
    iconSize: [SIZE, SIZE],
    iconAnchor: [SIZE / 2, SIZE / 2],
});

export function addUserSpotsToMap(map: L.Map) {
    const mapContainer = map.getContainer()
    const activePointers = new Set();
    const clickAndHold = getClickAndHoldHandler()
    const spotsLayerGroup = new L.LayerGroup().addTo(map)

    mapContainer.addEventListener('pointerdown', (e) => {
        activePointers.add(e.pointerId)
        if (activePointers.size > 1) {
            return // ignore multi-touch
        }
        clickAndHold.onHold(() => {
            const containerPoint = map.mouseEventToContainerPoint(e)
            const { lat, lng } = map.containerPointToLatLng(containerPoint)
            handleCreateSpot(spotsLayerGroup, [lat, lng])
        })
    })
    mapContainer.addEventListener('pointermove', clickAndHold.reset)
    mapContainer.addEventListener('pointerup', (e) => {
        activePointers.delete(e.pointerId);
        clickAndHold.reset()
    })

    refreshSpots(spotsLayerGroup, handleChangeSpot)
}

function handleCreateSpot(layerGroup: L.LayerGroup, coordinates: L.LatLngTuple) {
    const text = prompt('Save spot')
    if (text?.trim().length > 0) {
        storage.createSpot(coordinates, text)
        refreshSpots(layerGroup, handleChangeSpot)
    }
}

function refreshSpots(layerGroup: L.LayerGroup, handleUpdateSpot: (layerGroup: L.LayerGroup, spot: Spot) => void) {
    const clickAndHold = getClickAndHoldHandler()
    layerGroup.clearLayers()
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
            .on('add', function () {
                const markerElement = this.getElement()
                markerElement.addEventListener('pointerdown', (e: PointerEvent) => {
                    e.stopPropagation()
                    clickAndHold.onHold(() => handleUpdateSpot(layerGroup, spot))
                });
                markerElement.addEventListener('pointermove', clickAndHold.reset)
                markerElement.addEventListener('pointerup', clickAndHold.reset)
            })
            .addTo(layerGroup)
    }
}

function handleChangeSpot(layerGroup: L.LayerGroup, spot: Spot) {
    const text = prompt('Edit spot (leave empty to delete)', spot.text)
    if (text === null) {
        return
    }
    if (text.trim().length > 0) {
        storage.updateSpot(spot.timestamp, text)
    } else {
        storage.removeSpot(spot.timestamp)
    }
    refreshSpots(layerGroup, handleChangeSpot)
}

const storage = {
    loadSpots() {
        const json = localStorage.getItem(STORAGE_KEY)
        return JSON.parse(json) ?? []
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
