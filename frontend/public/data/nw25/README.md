# Nowhere 2025 map layers

## CampingZones.geojson

The zones where users should be allowed to place their entities.

## freecamping.geojson

Areas reserved for free camping, which means entities can't be placed here.

## roads.geojson

Area covered by the roads, not to be obstructed.

## norg.geojson

Contains immovable areas that have a predefined purpose, such as the parking lot, the gate etc.

## poi/poi.geojson

Contains points of interests such as toilets, emerency exits, etc.
Their icon is mapped to their `type` property by `POI_ICON_TYPES` in `_addPOI.ts`.

> Note: comes from the 2024_POI.geojson file

## lightning-rods.geojson

Contains the placement of the rods (points).

## SoundZone.geojson

The sound zones.
Features should have the property `soundZone: "<color>"`.
Colors: blue, green, yellow, orange, red.

## PowerZone.geojson

The power zones.

Note: current file is just a placeholder

## KidsFriendlyZone.geojson

To not be warned in this zone, entities should be kids friendly.

## barriosData.json

Data extracted from the barrio registration form. Used to pre-populate values for barrios.

If you have access to the spreadsheet of responses, there is a menu on top:
Nowhere > Export barrios data for the placement map
that generates its content.

## barrios.geojson

The final position of barrios, used in the containers map.

## signs.geojson

The pictures for signage and flagging.
