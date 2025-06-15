export function hideOverlappingTooltips() {
    const tooltips = Array.from(document.querySelectorAll('.leaflet-tooltip'));
    const shuffledTooltips = shuffleArray(tooltips); // shuffle to show different barrios each time
    const visibleTooltips = [];

    shuffledTooltips.forEach(tt => {
        tt.style.display = 'block'; // reset in case previously hidden
        const rect = tt.getBoundingClientRect();

        const overlaps = visibleTooltips.some(other => isOverlap(rect, other.getBoundingClientRect()));
        if (overlaps) {
            tt.style.display = 'none';
        } else {
            visibleTooltips.push(tt);
        }
    });
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function isOverlap(a, b) {
    return !(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom);
}
