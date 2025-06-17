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
                    const lat = pos.coords.latitude;
                    const lng = pos.coords.longitude;
                    locationMarker.setLatLng([lat, lng]);
                    map.setView([lat, lng]);
                },
                (err) => console.error(err),
                { enableHighAccuracy: true }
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
