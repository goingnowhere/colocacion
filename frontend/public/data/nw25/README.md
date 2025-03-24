# Nowhere 2025 map layers

## permimeter.geojson

The global permiter of the event. Nothing should be outside this line.
Features should have the property `type: "perimeter"`.

> Note: current file is just a placeholder

## placement-areas.geojson

The zones where users should be allowed to place their entities.
Features should have the property `type: "area"`.

> Note: current file is just a placeholder

## roads.geojson

Contains the paths that should not be blocked by structures.
Features can either have `type: "fireroad"` or `type: "minorroad"`.
Fire roads are displayed in red, while minorroads are displayed in black.

> Note: current file contains roads for 2024 (comes from roads2024-bufferedsingleparts.geojson)

## norg.geojson

Contains immovable areas that have a predefined purpose, such as the parking lot, the gate etc.
Features should either have `type: "norg"` or `type: "parking"`.

> Note: comes from the NorgStructures2024.geojson file

## poi/poi.json

Contains points of interests such as toilets, emerency exits, etc.
Their icon is mapped to their `type` property by `POI_ICON_TYPES` in `_addPOI.ts`.

> Note: comes from the 2024_POI.geojson file

## lightning-rods.geojson

Contains the placement of the rods (points).

## soundguide.json

The sound zones.
Features should have the property `type: "<color>soundzone"`.
Colors: blue, green, yellow, orange, red.

> Note: current file is just a placeholder
