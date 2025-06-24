import L from 'leaflet'

const STORAGE_KEY = 'user-spots'
const NODE_SIZE = 15;

let spotsLayerGroup: L.LayerGroup
let clickedCoordinates: L.LatLngTuple

export function addUserSpotsToMap(map: L.Map) {
    if (spotsLayerGroup) {
        map.removeLayer(spotsLayerGroup)
    }
    spotsLayerGroup = new L.LayerGroup()

    for (const spot of loadSpots()) {
        const icon = L.divIcon({
            className: 'user-spot',
            html: '<div></div>',
            iconSize: [NODE_SIZE, NODE_SIZE],
            iconAnchor: [NODE_SIZE / 2, NODE_SIZE / 2],
        });
        L.marker(spot.coordinates, { icon })
            .bindTooltip(spot.text, {
                className: 'name-tooltip',
            })
            .addTo(spotsLayerGroup)
            .on('click', function () {
                const text = prompt(spot.text)
                if (text === null) {
                    return
                }
                if (text.trim().length > 0) {
                    this.setTooltipContent(text)
                    updateSpot(spot.timestamp, text)
                } else {
                    removeSpot(spot.timestamp)
                }
                addUserSpotsToMap(map)
            });
    }

    spotsLayerGroup.addTo(map)
}

export function addCreateSpotControlToMap(map: L.Map) {
    map.on('click', function (e) {
        const { lat, lng } = e.latlng
        clickedCoordinates = [lat, lng]
    })

    const button = L.DomUtil.create('button');
    button.innerText = 'Add Spot'
    button.onclick = () => {
        if (!clickedCoordinates) {
            return
        }
        const text = prompt()
        if (text.trim().length > 0) {
            createSpot(clickedCoordinates, text)
            addUserSpotsToMap(map)
        }
    }

    const control = L.control({ position: 'bottomleft' });
    control.onAdd = () => button
    map.addControl(control);
}

function createSpot(coordinates: L.LatLngTuple, text: string) {
    const spots = loadSpots()
    const newSpot = {
        coordinates,
        text,
        timestamp: Date.now(),
    }
    const updated = [...spots, newSpot]
    saveSpots(updated)
}

function updateSpot(timestamp, text) {
    const spots = loadSpots()
    const updated = spots.map(s => s.timestamp === timestamp ? ({ ...s, text }) : s)
    saveSpots(updated)
}

function removeSpot(timestamp) {
    const spots = loadSpots()
    const updated = spots.filter(s => s.timestamp !== timestamp)
    saveSpots(updated)
}

function loadSpots() {
    const json = localStorage.getItem(STORAGE_KEY)
    return JSON.parse(json) ?? []
}

function saveSpots(spots: Spot[]) {
    const json = JSON.stringify(spots)
    localStorage.setItem(STORAGE_KEY, json)
}

interface Spot {
    coordinates: L.LatLngTuple,
    text: string,
    timestamp: number,
}
