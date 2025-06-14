import type { StyleFunction } from "leaflet";

/** Returns a a function that takes a gives back a style definition based on the given name of a geojson feature */
export function getStyleFunction(name): StyleFunction {
    return function () {
        const baseStyle = {
            opacity: 1,
            fillOpacity: 0,
            weight: 1.5,
            dashArray: '5',
        };

        const containerStyle = {
          opacity: 1,
          fillOpacity: 1,
          weight: 1,
          fillColor: '#999999',
          color: 'black',
        };

        switch (name) {
            case 'grid':
                return {
                  opacity: 0.25,
                  weight: 1,
                  color: 'black',
                }
            case 'container':
                return {
                    ...containerStyle,
                };
            case 'container:selected':
                return {
                  ...containerStyle,
                  weight: 1.5,
                };
            case 'container:other':
                return {
                  ...containerStyle,
                  dashArray: '5',
                };
            case 'naturereserve':
                return {
                    ...baseStyle,
                    color: '#00b521',
                    weight: 3,
                };
            case 'parking':
                return {
                    ...baseStyle,
                    color: 'lightblue',
                    fillOpacity: 0.25,
                };
            case 'norg':
                return {
                    ...baseStyle,
                    color: '#0002',
                    fillColor: '#e1d6c3',
                    fillOpacity: 1,
                    dashArray: null,
                };
            case 'barrio':
                return {
                    ...baseStyle,
                    color: 'lightblue',
                    fillOpacity: 0.5,
                };
            case 'barrio:selected':
                return {
                    ...baseStyle,
                    color: 'gold',
                    fillOpacity: 0.5,
                };
            case 'friends':
                return {
                    ...baseStyle,
                    color: 'turquoise',
                };
            case 'forbidden':
                return {
                    ...baseStyle,
                    color: 'red',
                    fillOpacity: 0.5,
                };
            case 'toilet':
                return {
                    ...baseStyle,
                    color: 'skyblue',
                    fillOpacity: 1,
                    dashArray: '0',
                };
            case 'bridge':
                return {
                    ...baseStyle,
                    color: 'brown',
                    fillOpacity: 1,
                };
            case 'oktocamp':
            case 'publicplease':
                return {
                    ...baseStyle,
                    color: 'lightblue',
                    fillOpacity: 0,
                };
            case 'slope':
                return {
                    ...baseStyle,
                    fillOpacity: 0,
                    opacity: 0,
                };
            case 'road':
            case 'roads':
                return {
                    ...baseStyle,
                    dashArray: false,
                    color: '#f05039',
                };
            case 'plaza':
                return {
                    ...baseStyle,
                    weight: 2,
                    dashArray: '4',
                    color: 'white',
                    opacity: 0.5,
                    fillOpacity: 0,
                };
            case 'quarter':
                return {
                    ...baseStyle,
                    weight: 5,
                    dashArray: '10',
                    color: 'white',
                    opacity: 0.5,
                    fillOpacity: 0,
                };
            case 'neighbourhood':
                return {
                    ...baseStyle,
                    weight: 5,
                    dashArray: '10',
                    color: 'white',
                    opacity: 0.5,
                    fillOpacity: 0,
                };
            case 'minorroad':
                return {
                    ...baseStyle,
                    weight: 1,
                    dashArray: '20',
                    color: 'black',
                    opacity: 0.5,
                    fillOpacity: 0,
                };
            case 'area':
                return {
                    dashArray: '5',
                    color: 'black',
                    fillOpacity: 0,
                    weight: 2,
                };
            case 'freecamping':
                return {
                    ...baseStyle,
                    color: 'gray',
                    fillOpacity: 0.5,
                };
            case 'hiddenforbidden':
                return {
                    color: 'black',
                    fillOpacity: 1,
                    weight: 0,
                };
            case 'redsoundzone':
                return {
                    ...baseStyle,
                    color: '#F18289',
                    fillOpacity: 0.75,
                    weight: 0,
                };
            case 'orangesoundzone':
                return {
                    ...baseStyle,
                    color: '#FBC98E',
                    fillOpacity: 0.75,
                    weight: 0,
                };
            case 'yellowsoundzone':
                return {
                    ...baseStyle,
                    color: '#FFEE7F',
                    fillOpacity: 0.75,
                    weight: 0,
                };
            case 'greensoundzone':
                return {
                    ...baseStyle,
                    color: '#CAE08F',
                    fillOpacity: 0.75,
                    weight: 0,
                };
            case 'bluesoundzone':
                return {
                    ...baseStyle,
                    color: '#8EB8DB',
                    fillOpacity: 0.75,
                    weight: 0,
                };
            case 'powergrid':
                return {
                    ...baseStyle,
                    color: 'yellow',
                    fillOpacity: 0.5,
                    weight: 0,
                };
            case 'kidsfriendly':
                return {
                    ...baseStyle,
                    color: 'aquamarine',
                    fillOpacity: 0.5,
                    weight: 0,
                };

            default:
                return {
                    ...baseStyle,
                    color: 'black',
                };
        }
    };
}
