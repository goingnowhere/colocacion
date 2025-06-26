const TRIGGER_TIME = 300 // ms
const DRAG_THRESHOLD = 10 // pixels

export function addClickAndHoldListener(element, callback, options = {}) {
    const activePointers = new Set();
    let downPoint
    let holdTimeout

    element.addEventListener('pointerdown', (e) => {
        if (options.stopPropagation) {
            e.stopPropagation()
        }
        activePointers.add(e.pointerId)
        if (activePointers.size > 1) {
            return // ignore multi-touch
        }
        downPoint = [e.clientX, e.clientY]
        holdTimeout = setTimeout(() => callback(e), TRIGGER_TIME)
    })
    element.addEventListener('pointermove', (e) => {
        if (downPoint) {
            const movePoint = [e.clientX, e.clientY]
            if (getDistance(movePoint, downPoint) > DRAG_THRESHOLD) {
                clearTimeout(holdTimeout)
                downPoint = null;
            }
        }
    })
    element.addEventListener('pointerup', (e) => {
        clearTimeout(holdTimeout)
        activePointers.delete(e.pointerId);
        downPoint = null;
    })
    element.addEventListener('pointercancel', e => {
        clearTimeout(holdTimeout)
        activePointers.delete(e.pointerId);
        downPoint = null;
    });
}

function getDistance(a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    return Math.abs(
        Math.sqrt(dx * dx + dy * dy)
    );
}
