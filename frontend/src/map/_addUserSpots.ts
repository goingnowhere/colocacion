import L from 'leaflet'
import { addClickAndHoldListener } from '../utils/clickAndHold'

const STORAGE_KEY = 'user-spots'
const SIZE = 5;
const COLOR = 'red';

export function addUserSpotsToMap(map: L.Map) {
    const mapContainer = map.getContainer()
    const spotsLayerGroup = new L.LayerGroup().addTo(map)
    addClickAndHoldListener(mapContainer, (e) => {
        const containerPoint = map.mouseEventToContainerPoint(e)
        const { lat, lng } = map.containerPointToLatLng(containerPoint)
        handleCreateSpot(spotsLayerGroup, [lat, lng])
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
                const element = this.getElement()
                addClickAndHoldListener(element, () => handleUpdateSpot(layerGroup, spot), {
                    stopPropagation: true
                })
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
