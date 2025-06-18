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

const locationOptions = {
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 10_000,
}

function watchLocation(callback: (latitude: number, longitude: number) => void) {
    if (!navigator.geolocation) {
        alert('Geolocation not supported.');
        return
    }
    navigator.geolocation.getCurrentPosition(
        (position) => {
            updatePosition(position)
            navigator.geolocation.watchPosition(
                updatePosition,
                handleError,
                locationOptions,
            )
        },
        handleError,
        locationOptions,
    );

    function updatePosition(position: GeolocationPosition) {
        const { latitude, longitude, accuracy } = position.coords;
        console.log({ accuracy, age: Date.now() - position.timestamp })
        if (accuracy > 50) {
            return; // require accuracy under 50 meters
        }
        if (Date.now() - position.timestamp > 10_000) {
            return; // ignore if older than 10s
        }
        callback(latitude, longitude)
    }
}

function handleError(error: GeolocationPositionError) {
    console.error('Geolocation error:', error.message);
    alert('Error: ' + error.message);
}
