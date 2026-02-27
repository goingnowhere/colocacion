import L from 'leaflet';
import { NOPYWER_URL } from '../../SETTINGS';

const NODE_GEOJSON_PATH = './data/nw25/power-nodes.geojson';
const NODE_SIZE = 15;

let optimizedCablesLayer: L.LayerGroup | null = null;
let powerNodesData: any = null;
let staticCableLayers: L.Layer[] = [];

export async function addPowerToMap(layerGroup: L.LayerGroup) {
    const nodesJson = await (await fetch(NODE_GEOJSON_PATH)).json();
    powerNodesData = nodesJson;
    addNodesToMap(nodesJson.features, layerGroup);
    addOptimizeControl(layerGroup);
}

function isGenerator(feature: any): boolean {
    const name = (feature.properties?.name || '').toLowerCase();
    return name.includes('generator');
}

function addNodesToMap(features: any[], layerGroup: L.LayerGroup) {
    for (const feature of features) {
        const coordinates = feature.geometry.coordinates[0]?.toReversed();
        if (!coordinates) {
            continue;
        }

        const gen = isGenerator(feature);
        const size = gen ? NODE_SIZE * 1.6 : NODE_SIZE;
        const icon = L.divIcon({
            className: gen ? 'power-node-generator' : 'power-node',
            html: '<div></div>',
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
        });

        const name = feature.properties?.name || '';
        const power = feature.properties?.power ?? '';
        const label = gen ? `<b>⚡ ${name}</b>` : `<b>${name}</b> — ${power} kW`;

        L.marker(coordinates, { icon })
            .bindTooltip(label, {
                className: 'name-tooltip',
                permanent: gen,
                direction: 'top',
            })
            .addTo(layerGroup);
    }
}

function addOptimizeControl(layerGroup: L.LayerGroup) {
    const map = (layerGroup as any)._map;
    if (!map) {
        setTimeout(() => addOptimizeControl(layerGroup), 200);
        return;
    }

    const OptimizeControl = L.Control.extend({
        options: { position: 'topleft' as L.ControlPosition },
        onAdd: () => {
            const container = L.DomUtil.create('div', 'leaflet-bar optimize-power-control');
            const btn = L.DomUtil.create('button', 'leaflet-bar optimize-power-btn', container);
            btn.title = 'Optimize power cable layout (nopywer)';
            btn.textContent = '⚡';
            btn.style.cssText =
                'width:34px;height:34px;font-size:18px;cursor:pointer;background:#fff;border:none;display:flex;align-items:center;justify-content:center;';
            L.DomEvent.disableClickPropagation(btn);

            btn.onclick = () => runOptimization(layerGroup, btn);
            return container;
        },
    });

    const control = new OptimizeControl();
    map.addControl(control);

    const controlEl = control.getContainer();
    const updateVisibility = () => {
        if (controlEl) {
            controlEl.style.display = map.hasLayer(layerGroup) ? '' : 'none';
        }
    };
    map.on('overlayadd overlayremove', updateVisibility);
    updateVisibility();
}

async function runOptimization(layerGroup: L.LayerGroup, btn: HTMLButtonElement) {
    if (!powerNodesData) return;

    const originalText = btn.textContent;
    btn.textContent = '⏳';
    btn.disabled = true;

    try {
        const nodesGeojson = buildNodesGeojson(layerGroup);

        const response = await fetch(`${NOPYWER_URL}/api/v1/optimize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nodes_geojson: nodesGeojson,
                extra_cable_m: 10,
            }),
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.detail || 'Optimization failed');
        }

        const result = await response.json();
        renderOptimizedCables(result.cables_geojson, layerGroup);

        const msg = `Optimized: ${result.num_cables} cables, ${Math.round(result.total_cable_length_m)}m total`;
        console.log('[nopywer]', msg);
        alert(msg);
    } catch (err: any) {
        console.error('[nopywer]', err);
        alert(`Power optimization failed: ${err.message}\n\nMake sure nopywer server is running at ${NOPYWER_URL}`);
    } finally {
        btn.textContent = originalText!;
        btn.disabled = false;
    }
}

function buildNodesGeojson(layerGroup: L.LayerGroup): any {
    const features: any[] = [];

    if (powerNodesData) {
        for (const feature of powerNodesData.features) {
            const coords = feature.geometry?.coordinates?.[0];
            if (!coords || coords.length < 2) continue;
            const name = feature.properties?.name;
            if (!name) continue;

            features.push({
                type: 'Feature',
                geometry: { type: 'Point', coordinates: [coords[0], coords[1]] },
                properties: {
                    name: name,
                    power: (feature.properties.power || 0) * 1000,
                    type: name.toLowerCase().includes('generator') ? 'generator' : 'load',
                },
            });
        }
    }

    return { type: 'FeatureCollection', features };
}

function hideStaticCables(layerGroup: L.LayerGroup) {
    if (staticCableLayers.length > 0) return;

    layerGroup.eachLayer((layer: any) => {
        if (layer.feature?.properties?.type === 'power' && layer.feature?.geometry?.type?.includes('Line')) {
            staticCableLayers.push(layer);
        }
        if (layer.eachLayer) {
            layer.eachLayer((sub: any) => {
                if (sub.feature?.properties?.type === 'power' && sub.feature?.geometry?.type?.includes('Line')) {
                    staticCableLayers.push(sub);
                }
            });
        }
    });

    for (const l of staticCableLayers) {
        (l as any).setStyle?.({ opacity: 0, fillOpacity: 0 });
    }
}

function renderOptimizedCables(geojson: any, layerGroup: L.LayerGroup) {
    hideStaticCables(layerGroup);

    if (optimizedCablesLayer) {
        layerGroup.removeLayer(optimizedCablesLayer);
    }

    optimizedCablesLayer = new L.LayerGroup();

    for (const feature of geojson.features) {
        if (feature.geometry.type !== 'LineString') continue;

        const coords = feature.geometry.coordinates.map((c: number[]) => [c[1], c[0]]);
        const props = feature.properties;

        const plugs = props.plugs_and_sockets_a || 16;
        const weight = plugs >= 63 ? 5 : plugs >= 32 ? 4 : 2;
        const color = plugs >= 63 ? '#cc0000' : plugs >= 32 ? '#ff6600' : '#ffaa00';

        const line = L.polyline(coords, {
            color,
            weight,
            opacity: 0.85,
            dashArray: '8, 4',
        });

        const tipParts = [
            `<b>${props.from} → ${props.to}</b>`,
            `Cable: ${props.cable_type || '?'}`,
            `Length: ${props.length_m}m`,
            `Power through: ${props.cum_power_kw ?? '?'} kW`,
            `Current: ${props.current_a ?? '?'} A`,
        ];
        line.bindTooltip(tipParts.join('<br>'), { sticky: true, className: 'name-tooltip' });

        line.addTo(optimizedCablesLayer);
    }

    optimizedCablesLayer.addTo(layerGroup);
}
