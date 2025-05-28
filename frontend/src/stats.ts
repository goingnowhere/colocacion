import { TabulatorFull } from 'tabulator-tables';
import ExcelJS from 'exceljs';
import { REPOSITORY_URL } from '../SETTINGS';
import { getBarrioFeature, getContainersFeatures, normalizeMapEntityGeoJson } from './entities/entity';
import { featureCollection } from '@turf/turf';

/** The URL to the API */
const ENTITIES_URL = REPOSITORY_URL + '/api/v1/mapentities';


/** Any ID selected in the URL as search parameter */
const ID = new URLSearchParams(window.location.search).get('id');

/** Columns visible on the /stats url and in the excel export */
const COLUMNS: Array<{ title: String; field: keyof Entity; [key: string]: any }> = [
    {
        title: 'Location',
        field: 'id',
        formatter: 'link',
        formatterParams: {
            labelField: 'id',
            urlPrefix: '/index.html?id=',
            target: '_blank',
        },
    },
    { title: 'Name', field: 'name' },
    { title: 'Contact Info', field: 'contactInfo' },
    { title: 'Nr of People', field: 'nrOfPeople' },
    { title: 'Nr of Containers', field: 'nrOfContainers' },
    { title: 'Color', field: 'color', formatter: 'color' },
    { title: 'Requested size (m2)', field: 'sizeSqm' },
    { title: 'Power need', field: 'powerNeed' },
    { title: 'Sound Zone', field: 'soundZone', formatter: 'color' },
    {
        title: 'Description',
        field: 'description',
        formatter: 'textarea',
        resizable: true,
        width: 600,
        variableHeight: true,
    },
];

type Entity = {
    id: number;
    name: string;
    timeStamp: Date;
    isDeleted: boolean;
    deleteReason: string;
    sizeSqm: number;
    color: string;
    contactInfo: string;
    description: string;
    nrOfPeople: number;
    nrOfContainers: number;
    powerNeed: boolean;
    revision: number;
    supressWarnings: number;
    soundZone: string;
};

const createRowFromEntity = (row: Entity) => {
    const newEntity = {};
    for (const { field } of COLUMNS) {
        newEntity[field] = row[field];
    }
    return newEntity;
};

/** Initializes the statistics page */
export const createStats = async () => {
  /// Add columns visible only when a id is selected
  if (ID) {
    COLUMNS.push({ title: 'Revision', field: 'revision' });
    COLUMNS.push({ title: 'Timestamp', field: 'timeStamp' });
    COLUMNS.push({
      title: 'Deleted',
      formatter: 'tickCross',
      field: 'isDeleted',
    });
    COLUMNS.push({
      title: 'Deleted because',
      field: 'deleteReason',
    });
  }

  // Fetch the data
  const resp = await fetch(ENTITIES_URL + (ID ? '/' + ID : ''));
  const entries = await resp.json();

  const parsedEntries = [];
  const stats = {
    totalNrOfPeople: { value: 0, title: 'total nr. of campers', unit: 'persons' },
    totalPowerNeed: { value: 0, title: 'total power need of all camps', unit: 'watts' },
    totalNrOfEntries: { value: entries.length, title: 'total nr. of shapes on the map', unit: 'shapes' },
  };

  for (const entry of entries) {
    const geoJSON = normalizeMapEntityGeoJson(JSON.parse(entry.geoJson));
    const { properties } = getBarrioFeature(geoJSON);
    const containers = getContainersFeatures(geoJSON);
    const entity: Entity = {
      id: Number(entry.id),
      name: String(properties.name),
      timeStamp: new Date(entry.timeStamp),
      isDeleted: Boolean(entry.isDeleted),
      deleteReason: String(entry.deleteReason),
      sizeSqm: Number(properties.sizeSqm),
      color: String(properties.color),
      contactInfo: String(properties.contactInfo),
      description: String(properties.description),
      nrOfPeople: Number(properties.nrOfPeople),
      nrOfContainers: Number(containers.length),
      powerNeed: Boolean(properties.powerNeed),
      revision: Number(entry.revision),
      supressWarnings: Number(properties.supressWarnings),
      soundZone: String(properties.soundZone),
    };
    stats.totalNrOfPeople.value += +entity.nrOfPeople;
    parsedEntries.push(entity);
  }

  // Create Tabulator view
  new TabulatorFull('#stats', {
    data: parsedEntries,
    columns: COLUMNS,
  });

  // Create Excel export file
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Borderland Community Cocreators';
  const worksheet = workbook.addWorksheet('Camps');
  worksheet.columns = COLUMNS.map((column) => ({ header: column.title, key: column.field } as ExcelJS.Column));
  parsedEntries.forEach((entity) => worksheet.addRow(createRowFromEntity(entity)));

  // Create header title
  const title = document.createElement('h1');
  title.innerHTML = ID ? 'History for shape with id ' + ID : 'All camps and statistics';
  document.querySelector('#header').appendChild(title);

  // Create statistics list
  const list = document.createElement('ul');
  for (const { value, title, unit } of Object.values(stats)) {
    const entry = document.createElement('li');
    entry.innerHTML = `${title}: ${value} ${unit}`;
    list.appendChild(entry);
  }
  document.querySelector('#header').appendChild(list);

  // Create excel download button
  const buffer = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/xlsx' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'camps.xlsx';
  const btn = document.createElement('sl-button');
  btn.innerHTML = 'Download XLSX File';
  btn.setAttribute('variant', 'primary');
  link.appendChild(btn);
  document.querySelector('#header').appendChild(link);

  // Download Barrios GeoJSON
  const linkDownloadBarriosGeoJSON = document.createElement('a');
  const barriosGeojsonButton = document.createElement('sl-button');
  barriosGeojsonButton.innerHTML = 'Download Barrios GeoJSON layer';
  barriosGeojsonButton.setAttribute('variant', 'primary');
  linkDownloadBarriosGeoJSON.download = 'barrios.geojson';
  const barriosGeojsonData = entries.map((e) => {
    const geoJSON = normalizeMapEntityGeoJson(JSON.parse(e.geoJson));
    return getBarrioFeature(geoJSON);
  });
  const barriosGeoJsonString = JSON.stringify(featureCollection(barriosGeojsonData), null, 2);
  linkDownloadBarriosGeoJSON.href = `data:application/json;,${encodeURIComponent(barriosGeoJsonString)}`;
  linkDownloadBarriosGeoJSON.appendChild(barriosGeojsonButton);
  document.querySelector('#header').appendChild(linkDownloadBarriosGeoJSON);

  // Download Containers GeoJSON
  // TODO: factor both buttons
  const linkDownloadContainersGeoJSON = document.createElement('a');
  const containersGeojsonButton = document.createElement('sl-button');
  containersGeojsonButton.innerHTML = 'Download Containers GeoJSON layer';
  containersGeojsonButton.setAttribute('variant', 'primary');
  linkDownloadContainersGeoJSON.download = 'containers.geojson';
  const containersGeojsonData = entries.flatMap((e) => {
    const geoJSON = normalizeMapEntityGeoJson(JSON.parse(e.geoJson));
    const barrioName = getBarrioFeature(geoJSON).properties.name;
    return getContainersFeatures(geoJSON).map((c) => ({
      ...c,
      properties: {
        ...c.properties,
        barrio: barrioName
      }
    }));
  });
  const containersGeoJsonString = JSON.stringify(featureCollection(containersGeojsonData), null, 2);
  linkDownloadContainersGeoJSON.href = `data:application/json;,${encodeURIComponent(containersGeoJsonString)}`;
  linkDownloadContainersGeoJSON.appendChild(containersGeojsonButton);
  document.querySelector('#header').appendChild(linkDownloadContainersGeoJSON);
};
