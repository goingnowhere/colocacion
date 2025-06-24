import L from 'leaflet';

export function addLiveLocationButtonToMap(map: L.Map) {
    const locationControl = L.control({ position: 'bottomright' });

    const buttonEl = L.DomUtil.create('button', 'location-control');
    buttonEl.innerHTML = '<img src="./img/icons/location.png" alt="show current location">';

    const locationMarker = L.marker([0, 0]).addTo(map);
    const handleClick = () => new Promise((resolve) => {
        watchLocation((location) => {
            locationMarker.setLatLng(location);
            resolve(location);
        })
    }).then((location) => map.setView(location))

    locationControl.onAdd = () => {
        buttonEl.addEventListener('click', handleClick)
        return buttonEl;
    };
    locationControl.onRemove = () => {
        buttonEl.removeEventListener('click', handleClick)
    };

    map.addControl(locationControl);
}

const MIN_ACCURACY = 50 // meters
const MAX_AGE = 10_000 // milliseconds

const positionOptions = {
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 10_000,
}

function watchLocation(callback: (location: [number, number]) => void) {
    if (!navigator.geolocation) {
        alert('Geolocation not supported.');
        return
    }
    navigator.geolocation.watchPosition(
        updatePosition,
        handleError,
        positionOptions,
    )

    const accuracyTimeout = setTimeout(
        () => alert('Unable to get accurate location. Please try a different browser.'),
        10_000,
    )

    function updatePosition(position: GeolocationPosition) {
        const { accuracy, latitude, longitude } = position.coords;
        if (accuracy > MIN_ACCURACY) {
            return
        }
        if (Date.now() - position.timestamp > MAX_AGE) {
            return
        }
        clearTimeout(accuracyTimeout)

        callback([latitude, longitude])
    }
}

function handleError(error: GeolocationPositionError) {
    console.error('Geolocation error:', error.message);
    alert('Error: ' + error.message);
}
