import L from 'leaflet';

export function addLiveLocationButtonToMap(map: L.Map) {
    const locationButton = L.control({ position: 'bottomright' });

    const div = L.DomUtil.create('button', 'location-control');
    div.innerHTML = '<img src="./img/icons/location.png" alt="current location">';

    const locationMarker = L.marker([0, 0]).addTo(map);
    const showLiveLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.watchPosition(
                (pos) => {
                    const { latitude, longitude, accuracy } = pos.coords;
                    if (accuracy > 50) {
                        return; // require accuracy under 50 meters
                    }
                    if (Date.now() - pos.timestamp > 10_000) {
                        return; // ignore if older than 10s
                    }
                    locationMarker.setLatLng([latitude, longitude]);
                    map.setView([latitude, longitude]);
                },
                (err) => console.error(err),
                {
                    enableHighAccuracy: true,
                    maximumAge: 0,
                    timeout: 10_000,
                }
            );
        } else {
            alert('Geolocation is not supported.');
        }
    }

    locationButton.onAdd = () => {
        div.addEventListener('click', showLiveLocation)
        return div;
    };
    locationButton.onRemove = () => {
        div.removeEventListener('click', showLiveLocation)
    };

    map.addControl(locationButton);
}
