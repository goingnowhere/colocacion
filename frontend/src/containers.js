import { createContainerMapForEntity } from './containers/map';

/** entityId should be provided in the URL, as parameter  */
const url = new URL(window.location.href);
const entityIdStr = url.searchParams.get('id');

if (entityIdStr == null) {
  throw new Error("Entity id should be provided in the URL");
}

const entityId = parseInt(entityIdStr);
createContainerMapForEntity(entityId);
