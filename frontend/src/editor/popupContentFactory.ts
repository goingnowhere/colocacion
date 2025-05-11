import DOMPurify from 'dompurify';
import { MapEntity, MapEntityRepository } from '../entities';
import * as Buttons from './buttonsFactory';
import { EntityDifferences } from '../entities/entity';
import L from 'leaflet';
import { IS_EDITING_CONTAINERS_POSSIBLE } from '../../SETTINGS';

import BARRIOS_DATA from './barriosData.json';

const SOUND_ZONE_COLORS = ['blue', 'green', 'yellow', 'orange', 'red'];
const collator = Intl.Collator(undefined, {caseFirst: 'false'});

export class PopupContentFactory {
    private _formatDate(
        timeStamp: any,
        styleDate: 'full' | 'long' | 'medium' | 'short' = 'short',
        styleTime: 'full' | 'long' | 'medium' | 'short' = 'short',
    ): string {
        // let date = new Date(Date.parse(timeStamp + ' UTC'));
        let date = new Date(Date.parse(timeStamp));
        // console.log('date', date);
        let formatted: string = date.toLocaleString('sv', { dateStyle: styleDate, timeStyle: styleTime });
        // console.log('formatted', formatted);
        return formatted;
    }

    public CreateInfoPopup(
        entity: MapEntity,
        isEditMode: boolean,
        setMode: (nextMode: string, nextEntity?: MapEntity) => void,
    ): HTMLElement {
        const content = document.createElement('div');

        const personText = entity.nrOfPeople === 1 ? ' person,' : ' people';
        const entityName = entity.name ? entity.name : 'No name yet';
        const entityContactInfo = entity.contactInfo
            ? entity.contactInfo
            : 'Please add contact info! Without it, your area might be removed.';
        const entitySoundZone = entity.soundZone || 'Please set sound zone!';

        content.innerHTML = `<h2 style="margin-bottom: 0">${DOMPurify.sanitize(entityName)}</h2>
                                    <p style="font-size:14px; margin-top:0px !important; margin-bottom:0px !important">
                                    <b>Contact:</b> ${DOMPurify.sanitize(entityContactInfo)}
                                    </br>
                                    <b style="text-align:right;">Sound Zone:</b> ${entitySoundZone}
                                    </br>
                                    <b style="text-align:right;">Power needed:</b> ${entity.powerNeed ? 'yes' : 'no'}
                                    </br>
                                    <b style="text-align:right;">Adult:</b> ${entity.adult ? 'yes' : 'no'}
                                    </p>
                                    <div style="font-size: 14px; color:#5c5c5c; margin-bottom: 10px !important">
                                        <b>${entity.area}</b> m² ${
                                            entity.sizeSqm > 0
                                                ? '(' + entity.sizeSqm + ' m² requested)'
                                                : ''
                                        } -
                                        ${entity.nrOfPeople > 0 ? '<b>' + entity.nrOfPeople + '</b>' + personText : ''}
                                    </div>
                                    `;

        const sortedRules = entity.getAllTriggeredRules().sort((a, b) => b.severity - a.severity);

        if (sortedRules.length > 0) {
            if (!entity.supressWarnings)
                content.innerHTML += `<p style="margin-bottom: 0px !important"><b>${sortedRules.length}</b> issues found:</p> `;

            const ruleMessages = document.createElement('div');
            // ruleMessages.style.marginTop = '10px';
            ruleMessages.style.maxHeight = '200px';
            ruleMessages.style.overflowY = 'auto';
            ruleMessages.style.marginBottom = '10px';
            content.appendChild(ruleMessages);

            for (const rule of sortedRules) {
                if (rule.severity >= 3) {
                    ruleMessages.innerHTML += `<p class="error">${' ' + rule.message}</p>`;
                } else if (!entity.supressWarnings) {
                    if (rule.severity >= 2) {
                        ruleMessages.innerHTML += `<p class="warning">${' ' + rule.message}</p>`;
                    } else {
                        ruleMessages.innerHTML += `<p class="info">${' ' + rule.message}</p>`;
                    }
                }
            }
        }

        if (isEditMode) {
            const editShapeButton = Buttons.simple('Edit shape', (e) => {
                e.stopPropagation();
                e.preventDefault();
                setMode('editing-shape', entity);
            });
            content.appendChild(editShapeButton);

            const moveShapeButton = Buttons.simple('Move', (e) => {
                e.stopPropagation();
                e.preventDefault();
                setMode('moving-shape', entity);
            });
            content.appendChild(moveShapeButton);

            const editInfoButton = Buttons.simple('Edit info', (e) => {
                e.stopPropagation();
                e.preventDefault();
                setMode('editing-info', entity);
            });
            content.appendChild(editInfoButton);
        }

        if (IS_EDITING_CONTAINERS_POSSIBLE) {
          const containersText = document.createElement('p');
          containersText.innerText = `Containers/cabins: ${entity.containers.length} currently placed`
          content.appendChild(containersText);
          // TODO idea: indicate how many containers are placed, versus the number indicated in the form
          const editContainersButton = Buttons.simple('Place containers/cabins', (e) => {
            e.stopPropagation();
            e.preventDefault();
            window.location.href = `./containers.html?id=${entity.id}`;
          });
          content.appendChild(editContainersButton);
        }

        return content;
    }

    public CreateEditPopup(
        entity: MapEntity,
        isEditMode: boolean,
        setMode: (nextMode: string, nextEntity?: MapEntity) => void,
        setPopup: (display: string, entity?: MapEntity | null) => void,
        refreshEntity: (entity: MapEntity, checkRules?: boolean) => void,
        updateOnScreenDisplay: (entity: MapEntity | null, customMsg?: string) => void,
    ): HTMLElement {
        let updateTextAboutNeededSpace = (entity: MapEntity, div: HTMLElement = null) => {
            refreshEntity(entity);
            updateOnScreenDisplay(entity);
            let areaInfo = document.getElementById('areaInfo');
            if (!areaInfo) {
                areaInfo = div;
            }
            areaInfo.innerHTML =
                'Currently the drawn area on the map is <b>' +
                entity?.area +
                'm².</b>';
        };

        const content = document.createElement('div');
        content.innerHTML = ``;
        content.appendChild(document.createElement('label')).innerHTML = 'Name of barrio/area';

        const barriosNamesList: HTMLOptionElement[] = BARRIOS_DATA.map((b) => b.name).sort(collator.compare).map((b) => {
          const el: HTMLOptionElement = document.createElement(('option'));
          el.text = b;
          return el;
        });

        const nameField: HTMLSelectElement = document.createElement('select');
        nameField.append(...barriosNamesList);
        nameField.value = entity.name;
        nameField.oninput = () => {
            entity.name = nameField.value;

            // Prefill the info we got from the JSON file when changing the barrio
            const barrioData = BARRIOS_DATA.find((b) => b.name === nameField.value);
            if (barrioData) {
              entity.contactInfo = barrioData.contact;
              contactField.value = barrioData.contact;

              entity.adult = barrioData.adult;
              adultInput.checked = barrioData.adult;

              entity.powerNeed = barrioData.powerNeed;
              powerNeededInput.checked = barrioData.powerNeed;

              entity.nrOfPeople = barrioData.people;
              peopleInput.value = String(barrioData.people);

              entity.soundZone = barrioData.soundZone;
              soundZoneField.value = barrioData.soundZone;

              entity.sizeSqm = barrioData.size;
              sizeSqmInput.value = String(barrioData.size);
            }

            refreshEntity(entity);
        };
        content.appendChild(nameField);

        content.appendChild(document.createElement('br'));

        content.appendChild(document.createElement('label')).innerHTML = 'Contact info';
        const contactField = document.createElement('input');
        contactField.type = 'text';
        contactField.value = entity.contactInfo;
        contactField.placeholder = 'Email, phone, discord name etc';
        contactField.oninput = () => {
            entity.contactInfo = contactField.value;
            refreshEntity(entity);
            updateOnScreenDisplay(entity);
        };
        content.appendChild(contactField);

        const peopleLabelAndInput = document.createElement('div');
        peopleLabelAndInput.style.display = 'flex';
        peopleLabelAndInput.style.flexDirection = 'row';
        peopleLabelAndInput.style.alignItems = 'baseline';
        peopleLabelAndInput.style.justifyContent = 'space-between';

        const peopleInputLabel = document.createElement('b');
        peopleInputLabel.innerHTML = 'People';
        peopleInputLabel.id = 'peopleInputLabel';
        peopleLabelAndInput.appendChild(peopleInputLabel);

        const peopleInput = document.createElement('input');
        peopleInput.title = 'Number of people expected in the barrio';
        peopleInput.ariaLabelledBy = 'peopleInputLabel';
        peopleInput.style.width = '6em';
        peopleInput.style.marginBottom = '7px';
        peopleInput.type = 'number';
        peopleInput.value = String(entity.nrOfPeople);
        peopleInput.min = '0';
        peopleInput.oninput = () => {
            entity.nrOfPeople = Number(peopleInput.value);
        };
        peopleLabelAndInput.appendChild(peopleInput);

        content.appendChild(peopleLabelAndInput);

        const sizeSqmLabelAndInput = document.createElement('div');
        sizeSqmLabelAndInput.style.display = 'flex';
        sizeSqmLabelAndInput.style.flexDirection = 'row';
        sizeSqmLabelAndInput.style.alignItems = 'baseline';
        sizeSqmLabelAndInput.style.justifyContent = 'space-between';

        const sizeSqmInputLabel = document.createElement('b');
        sizeSqmInputLabel.style.flex = "1";
        sizeSqmInputLabel.style.whiteSpace = "no-wrap";
        sizeSqmInputLabel.innerHTML = 'Expected size (in m²)';
        sizeSqmInputLabel.id = 'sizeSqmInputLabel';
        sizeSqmLabelAndInput.appendChild(sizeSqmInputLabel);

        const sizeSqmInput = document.createElement('input');
        sizeSqmInput.title = 'Number of sizeSqm expected in the barrio';
        sizeSqmInput.ariaLabelledBy = 'sizeSqmInputLabel';
        sizeSqmInput.style.width = '6em';
        sizeSqmInput.style.marginBottom = '7px';
        sizeSqmInput.type = 'number';
        sizeSqmInput.value = String(entity.sizeSqm);
        sizeSqmInput.min = '0';
        sizeSqmInput.oninput = () => {
            entity.sizeSqm = Number(sizeSqmInput.value);
        };
        sizeSqmLabelAndInput.appendChild(sizeSqmInput);

        content.appendChild(sizeSqmLabelAndInput);

        let areaInfo = content.appendChild(document.createElement('div'));
        areaInfo.id = 'areaInfo';
        areaInfo.style.marginTop = '10px';
        areaInfo.style.marginBottom = '5px';
        areaInfo.style.fontSize = '12px';
        updateTextAboutNeededSpace(entity, areaInfo);

        content.appendChild(document.createElement('br'));

        const soundZoneLabelAndInput = document.createElement('div');
        soundZoneLabelAndInput.style.display = 'flex';
        soundZoneLabelAndInput.style.flexDirection = 'row';
        soundZoneLabelAndInput.style.alignItems = 'baseline';
        soundZoneLabelAndInput.style.justifyContent = 'space-between';

        const soundZoneInputLabel = document.createElement('b');
        soundZoneInputLabel.innerHTML = 'Sound zone';
        soundZoneInputLabel.id = 'soundZoneInputLabel';
        soundZoneLabelAndInput.appendChild(soundZoneInputLabel);

        const soundZoneField = document.createElement('select') as HTMLSelectElement;
        soundZoneField.id = 'soundZoneInput';
        soundZoneField.ariaLabelledBy = 'soundZoneInputLabel';
        soundZoneField.title = 'Check sound zones layer to see their locations';
        SOUND_ZONE_COLORS.forEach((color) => {
            const option = document.createElement('option');
            option.value = color;
            option.text = color;
            soundZoneField.appendChild(option);
        });
        soundZoneField.value = String(entity.soundZone);
        soundZoneField.oninput = () => {
            //@ts-ignore
            entity.soundZone = soundZoneField.value;
            refreshEntity(entity);
            updateOnScreenDisplay(entity);
        };
        soundZoneLabelAndInput.appendChild(soundZoneField);

        content.appendChild(soundZoneLabelAndInput);

        const powerNeededLabelAndInput = document.createElement('div');
        powerNeededLabelAndInput.style.display = 'flex';
        powerNeededLabelAndInput.style.flexDirection = 'row';
        powerNeededLabelAndInput.style.alignItems = 'baseline';
        powerNeededLabelAndInput.style.justifyContent = 'space-between';

        const powerNeededInputLabel = document.createElement('b');
        powerNeededInputLabel.innerHTML = 'Power needed';
        powerNeededInputLabel.id = 'powerNeededInputLabel';
        powerNeededLabelAndInput.appendChild(powerNeededInputLabel);

        const powerNeededInput = document.createElement('input') as HTMLInputElement;
        powerNeededInput.title = 'Check if you would need to be connected to a generator';
        powerNeededInput.type = 'checkbox';
        powerNeededInput.ariaLabelledBy = 'powerNeededInputLabel';
        powerNeededInput.checked = Boolean(entity.powerNeed);
        powerNeededInput.oninput = () => {
            //@ts-ignore
            entity.powerNeed = powerNeededInput.checked;
            refreshEntity(entity);
            updateOnScreenDisplay(entity);
        };
        powerNeededLabelAndInput.appendChild(powerNeededInput);

        content.appendChild(powerNeededLabelAndInput);


        const adultLabelAndInput = document.createElement('div');
        adultLabelAndInput.style.display = 'flex';
        adultLabelAndInput.style.flexDirection = 'row';
        adultLabelAndInput.style.alignItems = 'baseline';
        adultLabelAndInput.style.justifyContent = 'space-between';

        const adultInputLabel = document.createElement('b');
        adultInputLabel.innerHTML = 'Adult';
        adultInputLabel.id = 'adultInputLabel';
        adultLabelAndInput.appendChild(adultInputLabel);

        const adultInput = document.createElement('input') as HTMLInputElement;
        adultInput.title = 'Check if your barrio is not kids-friendly';
        adultInput.type = 'checkbox';
        adultInput.ariaLabelledBy = 'adultInputLabel';
        adultInput.checked = Boolean(entity.adult);
        adultInput.oninput = () => {
            //@ts-ignore
            entity.adult = adultInput.checked;
            refreshEntity(entity);
            updateOnScreenDisplay(entity);
        };
        adultLabelAndInput.appendChild(adultInput);

        content.appendChild(adultLabelAndInput);

        content.appendChild(document.createElement('p'));

        if (isEditMode) {
            const saveInfoButton = Buttons.simple('Ok!', async (e) => {
                e.stopPropagation();
                e.preventDefault();
                setMode('blur');
            });
            saveInfoButton.style.width = '200px';
            content.appendChild(saveInfoButton);

            const moreButton = Buttons.simple('More...', (e) => {
                e.stopPropagation();
                e.preventDefault();
                setPopup('more', entity);
            });
            moreButton.style.marginRight = '0';
            content.appendChild(moreButton);
        }

        content.onkeydown = (evt: Event) => {
            if ('key' in evt && evt.key === 'Enter' && 'ctrlKey' in evt && evt.ctrlKey == true) {
                setMode('blur');
            }
        };

        return content;
    }

    public CreateMoreInfoPopup(
        entity: MapEntity,
        setMode: (nextMode: string, nextEntity?: MapEntity) => void,
        setPopup: (display: string, entity?: MapEntity | null) => void,
        refreshEntity: (entity: MapEntity, checkRules?: boolean) => void,
        deleteAndRemoveEntity: (entity: MapEntity, deleteReason: string) => void,
    ): HTMLElement {
        const content = document.createElement('div');
        content.innerHTML = ``;

        content.appendChild(document.createElement('h2')).innerHTML = 'More stuff';

        let formattedDate = this._formatDate(entity.timeStamp);

        let entityInfo = content.appendChild(document.createElement('div'));
        entityInfo.innerHTML =
            `<b>Entity Id: </b> ${entity.id}` +
            `<br><b>Revisions: </b> ${entity.revision}` +
            `<br><b>Last edited:</b> ${formattedDate}`;
        content.appendChild(document.createElement('br'));

        //A link that when pressed will copy "entity.id" to the clipboard
        let copyLink = content.appendChild(document.createElement('a'));
        copyLink.innerHTML = 'Click here to copy a link to this entity';
        copyLink.href = '?id=' + entity.id;
        copyLink.onclick = (e) => {
            console.log('Copy to clipboard', copyLink.href);
            e.stopPropagation();
            e.preventDefault();
            navigator.clipboard.writeText(copyLink.href);
            return false;
        };

        content.appendChild(document.createElement('br'));
        content.appendChild(document.createElement('br'));
        content.appendChild(document.createElement('b')).innerHTML = 'Supress yellow warnings';
        const supressWarnings = document.createElement('input');
        supressWarnings.type = 'checkbox';
        supressWarnings.style.marginLeft = '10px';
        supressWarnings.checked = entity.supressWarnings;
        supressWarnings.onchange = () => {
            entity.supressWarnings = supressWarnings.checked;
            refreshEntity(entity);
        };
        content.appendChild(supressWarnings);

        content.appendChild(document.createElement('br'));
        content.appendChild(document.createElement('b')).innerHTML = 'Custom color ';
        const colorPicker = document.createElement('input');
        colorPicker.type = 'color';
        colorPicker.style.width = '66px';
        colorPicker.style.marginLeft = '146px';
        colorPicker.value = entity.color;
        colorPicker.onchange = () => {
            entity.color = colorPicker.value;
            refreshEntity(entity);
        };
        content.appendChild(colorPicker);

        content.appendChild(document.createElement('p'));

        const deleteButton = Buttons.simple('Delete', async (e) => {
            let deleteReason = prompt('Are you really sure you should delete this area? Answer why.', '');
            if (deleteReason == null || deleteReason == '') {
                console.log('Delete nope, deleteReason', deleteReason);
                return;
            }
            console.log('Delete yes, deleteReason', deleteReason);

            e.stopPropagation();
            e.preventDefault();
            deleteAndRemoveEntity(entity, deleteReason);
        });
        deleteButton.classList.add('delete-button');
        deleteButton.style.width = '100%';
        content.appendChild(deleteButton);

        const historyButton = Buttons.simple('History', async (e) => {
            e.stopPropagation();
            e.preventDefault();
            setPopup('history', entity);
        });
        historyButton.style.marginRight = '0';
        content.appendChild(historyButton);

        let deleteInfo = content.appendChild(document.createElement('div'));
        deleteInfo.innerHTML = `Use delete with caution! Only delete things you know is ok. Undelete can only be performed by using black magic.`;

        content.appendChild(document.createElement('br'));

        const backButton = Buttons.simple('Back', (e) => {
            e.stopPropagation();
            e.preventDefault();
            setMode('blur');
        });
        backButton.style.width = '200px';
        content.appendChild(backButton);

        return content;
    }

    public async CreateHistoryPopup(
        entity: MapEntity,
        repository: MapEntityRepository,
        ghostLayers: L.LayerGroup<any>,
        setMode: (nextMode: string, nextEntity?: MapEntity) => void,
        getEntityDifferences: (current: MapEntity, previous: MapEntity) => Array<EntityDifferences>,
        removeEntityNameTooltip: (entity: MapEntity) => void,
        removeEntityFromLayers: (entity: MapEntity) => void,
        addEntityToMap: (entity: MapEntity, checkRules?: boolean) => void,
    ): Promise<HTMLElement> {
        const content = document.createElement('div');
        content.innerHTML = ``;

        content.appendChild(document.createElement('h2')).innerHTML = 'Edit-History';

        let formattedDate = this._formatDate(entity.timeStamp);

        let entityInfo = content.appendChild(document.createElement('div'));
        entityInfo.innerHTML =
            `<b>Entity Id: </b> ${entity.id}<br>` +
            `<b>Name: </b> ${entity.name}<br>` +
            `<b>Revisions: </b> ${entity.revision}<br>` +
            `<b>Last edited:</b> ${formattedDate}`;
        content.appendChild(document.createElement('br'));

        // Prepare table for showing revisions
        const divtable = document.createElement('div');
        divtable.id = 'history-table';
        content.appendChild(divtable);

        const divdescription = document.createElement('div');
        divdescription.id = 'change-description';

        const divdescriptionheader = document.createElement('h3');
        divdescriptionheader.innerText = 'Description';

        const divdescriptionframe = document.createElement('div');
        divdescriptionframe.append(divdescriptionheader);
        divdescriptionframe.append(divdescription);
        content.appendChild(divdescriptionframe);

        const table: HTMLTableElement = document.createElement('table');
        divtable.appendChild(table);

        const thead = table.createTHead();
        const theadrow: HTMLTableRowElement = thead.insertRow();
        theadrow.insertCell().innerText = 'Revision';
        theadrow.insertCell().innerText = 'Timestamp';
        theadrow.insertCell().innerText = 'What Changed';
        const tbody = table.createTBody();

        // Get revisions and create tale rows for each revision
        await repository.getRevisionsForEntity(entity);
        // console.log('result from getRevisionsForEntity', entity.revisions);
        let rowsToAdd: Array<HTMLTableRowElement> = [];
        let entityCurrent = null;
        let entityPrevious = null;
        const GhostLayerStyle: L.PathOptions = {
            color: '#ff0000',
            fillColor: '#000000',
            fillOpacity: 0.5,
            weight: 5,
        };
        for (let revisionentity in entity.revisions) {
            // Prepare list with individual changes for revision
            let ulChanges = document.createElement('ul');
            const row: HTMLTableRowElement = document.createElement('tr');
            entityCurrent = entity.revisions[revisionentity];
            row.insertCell().innerText = entityCurrent.revision;
            row.insertCell().innerText = this._formatDate(entityCurrent.timeStamp, 'short', 'medium');
            row.insertCell().append(ulChanges);
            let diff = getEntityDifferences(entityCurrent, entityPrevious);
            // console.log('Differences', diff);
            for (let changeid in diff) {
                let change = diff[changeid];
                let li = document.createElement('li');
                li.innerText = change['changeShort'];
                let a = document.createElement('a');
                a.href = '#';
                a.innerText = ' Show';
                a.title = 'Show a detailed description about this change.';
                a.onclick = () => {
                    let entityRevSelected = entity.revisions[revisionentity];
                    divdescriptionheader.innerText = `Description of revision ${revisionentity}`;
                    divdescription.innerText = `${change['changeLong']}\n\n`;
                    // Restore buttons
                    let btnRestoreDetails = L.DomUtil.create('button', 'history-button');
                    btnRestoreDetails.title = `Restores detailes from revision ${revisionentity}.`;
                    btnRestoreDetails.textContent = '⚠ Restore Details';
                    btnRestoreDetails.onclick = () => {
                        console.log(`Restores detailes from revision ${revisionentity}.`);
                        entity.name = entity.revisions[revisionentity].name;
                        entity.contactInfo = entity.revisions[revisionentity].contactInfo;
                        entity.nrOfPeople = entity.revisions[revisionentity].nrOfPeople;
                        entity.sizeSqm = entity.revisions[revisionentity].sizeSqm;
                        entity.powerNeed = entity.revisions[revisionentity].powerNeed;
                        entity.adult = entity.revisions[revisionentity].adult;
                        entity.color = entity.revisions[revisionentity].color;
                        entity.supressWarnings = entity.revisions[revisionentity].supressWarnings;
                    };
                    divdescription.append(btnRestoreDetails);
                    let btnRestoreShape = L.DomUtil.create('button', 'history-button');
                    btnRestoreShape.title = `Restores shape from revision ${revisionentity}.`;
                    btnRestoreShape.textContent = '⚠ Restore Shape';
                    btnRestoreShape.onclick = () => {
                        console.log(`Restores shape from revision ${revisionentity}.`);
                        // First remove currently drawn shape to avoid duplicates
                        removeEntityNameTooltip(entity);
                        removeEntityFromLayers(entity);
                        entity.layer = entity.revisions[revisionentity].layer;
                        addEntityToMap(entity);
                    };
                    divdescription.append(btnRestoreShape);
                    // Draw ghosted shape of selected revision
                    ghostLayers.clearLayers();
                    entityRevSelected.layer.setStyle(GhostLayerStyle);
                    ghostLayers.addLayer(entityRevSelected.layer);
                };
                li.append(a);
                ulChanges.append(li);
            }
            rowsToAdd.push(row);
            entityPrevious = entityCurrent;
        }

        // Add all history-rows backwards
        rowsToAdd
            .slice()
            .reverse()
            .forEach(function (row) {
                tbody.append(row);
            });

        const backButton = Buttons.simple('Back', (e) => {
            e.stopPropagation();
            e.preventDefault();
            setMode('blur');
        });
        backButton.style.width = '200px';
        content.appendChild(backButton);

        return content;
    }
}
