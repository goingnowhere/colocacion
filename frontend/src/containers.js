import { createMap } from './containers/map';

/** Main method for index.html */
async function index() {
    // Create the map
    try {
        await createMap();
    } catch (err) {
        console.error(err);
    }
}
window.indexMain = index;
