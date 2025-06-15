const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 24;

export function adjustTooltipsFontSize(map) {
    const zoom = map.getZoom();
    const min = map.getMinZoom();
    const max = map.getMaxZoom();

    const fontSize = MIN_FONT_SIZE + (zoom - min) / (max - min) * (MAX_FONT_SIZE - MIN_FONT_SIZE);

    document.querySelectorAll('.name-tooltip').forEach(el => {
        el.style.fontSize = `${fontSize}px`;
    });
}
