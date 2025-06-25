const CLICK_AND_HOLD_DURATION = 300

export function getClickAndHoldHandler() {
    let holdTimeout
    return {
        onHold: (callback) => holdTimeout = setTimeout(callback, CLICK_AND_HOLD_DURATION),
        reset: () => clearTimeout(holdTimeout),
    }
}
