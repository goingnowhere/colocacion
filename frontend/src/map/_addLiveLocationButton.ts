import L from 'leaflet';

export function addLiveLocationButtonToMap(map: L.Map) {
    const locationControl = L.control({ position: 'bottomright' });

    const buttonEl = L.DomUtil.create('button', 'location-control');
    buttonEl.innerHTML = '<img src="./img/icons/location.png" alt="show current location">';

    const locationMarker = L.marker([0, 0]).addTo(map);
    const handleClick = () => watchLocation((lat, lng) => {
        locationMarker.setLatLng([lat, lng]);
        map.setView([lat, lng]);
    });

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

function watchLocation(callback: (latitude: number, longitude: number) => void) {
    if (!navigator.geolocation) {
        alert('Geolocation not supported.');
        return
    }
    navigator.geolocation.watchPosition(
        updatePosition,
        handleError,
        positionOptions,
    )

    const initialTimestamp = Date.now()
    const positionHistory: GeolocationPosition[] = []

    function updatePosition(position: GeolocationPosition) {
        // Show error message if no accurate positions are found after 10 seconds and 3 positions
        positionHistory.push(position)
        const accuratePositions = positionHistory.filter(p => p.coords.accuracy < MIN_ACCURACY)
        if (Date.now() - initialTimestamp > 10_000 && positionHistory.length === 3 && accuratePositions.length === 0) {
            alert('Unable to get accurate location. Please try a different browser.')
        }
        console.debug('position', { accuracy: position.coords.accuracy, age: Date.now() - initialTimestamp })

        const { latitude, longitude, accuracy } = position.coords;
        if (accuracy > MIN_ACCURACY) {
            return
        }
        if (Date.now() - position.timestamp > MAX_AGE) {
            return
        }

        callback(latitude, longitude)
    }
}

function handleError(error: GeolocationPositionError) {
    console.error('Geolocation error:', error.message);
    alert('Error: ' + error.message);
}
