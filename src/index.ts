import strXML from 'strxml';
const { tag, encode } = strXML;
import type {GeoJSON, Geometry, Position, Feature, FeatureCollection} from 'geojson';

// 定义选项接口
export interface ToKMLOptions {
    documentName?: string;
    documentDescription?: string;
    name?: string;
    description?: string;
    simplestyle?: boolean;
    timestamp?: string;
}

// 默认选项
const defaultOptions: Required<ToKMLOptions> = {
    documentName: undefined as any, // 允许 undefined
    documentDescription: undefined as any,
    name: 'name',
    description: 'description',
    simplestyle: false,
    timestamp: 'timestamp'
};

/**
 * 将 GeoJSON 转换为 KML
 * @param geojson GeoJSON 数据
 * @param options 配置选项
 */
export default function toKML(geojson: GeoJSON, options?: ToKMLOptions): string {
    const opts = {...defaultOptions, ...options};

    return '<?xml version="1.0" encoding="UTF-8"?>' +
        tag('kml',
            tag('Document',
                documentName(opts) +
                documentDescription(opts) +
                root(geojson, opts)
            ), [['xmlns', 'http://www.opengis.net/kml/2.2']]);
}

function feature(options: Required<ToKMLOptions>, styleHashesArray: string[]) {
    return function (f: Feature | any): string {
        if (!f.properties || !GeometryUtils.valid(f.geometry)) return '';
        const geometryString = GeometryUtils.any(f.geometry);
        if (!geometryString) return '';

        let styleDefinition = '';
        let styleReference = '';

        if (options.simplestyle) {
            const styleHash = hashStyle(f.properties);
            if (styleHash) {
                if (GeometryUtils.isPoint(f.geometry) && hasMarkerStyle(f.properties)) {
                    if (styleHashesArray.indexOf(styleHash) === -1) {
                        styleDefinition = markerStyle(f.properties, styleHash);
                        styleHashesArray.push(styleHash);
                    }
                    styleReference = tag('styleUrl', '#' + styleHash);
                } else if ((GeometryUtils.isPolygon(f.geometry) || GeometryUtils.isLine(f.geometry)) &&
                    hasPolygonAndLineStyle(f.properties)) {
                    if (styleHashesArray.indexOf(styleHash) === -1) {
                        styleDefinition = polygonAndLineStyle(f.properties, styleHash);
                        styleHashesArray.push(styleHash);
                    }
                    styleReference = tag('styleUrl', '#' + styleHash);
                }
                // Note: GeometryCollection / MultiGeometry styling is not fully supported in simplestyle spec
            }
        }

        return styleDefinition + tag('Placemark',
            name(f.properties, options) +
            description(f.properties, options) +
            extendedData(f.properties) +
            timestamp(f.properties, options) +
            geometryString +
            styleReference);
    };
}

function root(data: GeoJSON, options: Required<ToKMLOptions>): string {
    if (!data.type) return '';
    const styleHashesArray: string[] = [];

    switch (data.type) {
        case 'FeatureCollection':
            if (!(data as FeatureCollection).features) return '';
            return (data as FeatureCollection).features.map(feature(options, styleHashesArray)).join('');
        case 'Feature':
            return feature(options, styleHashesArray)(data as Feature);
        default:
            // 处理单个 Geometry 的情况，将其包装为 Feature
            return feature(options, styleHashesArray)({
                type: 'Feature',
                geometry: data as Geometry,
                properties: {}
            });
    }
}

function documentName(options: ToKMLOptions): string {
    return (options.documentName !== undefined) ? tag('name', options.documentName) : '';
}

function documentDescription(options: ToKMLOptions): string {
    return (options.documentDescription !== undefined) ? tag('description', options.documentDescription) : '';
}

function name(properties: any, options: Required<ToKMLOptions>): string {
    return properties[options.name] ? tag('name', encode(properties[options.name])) : '';
}

function description(properties: any, options: Required<ToKMLOptions>): string {
    return properties[options.description] ? tag('description', encode(properties[options.description])) : '';
}

function timestamp(properties: any, options: Required<ToKMLOptions>): string {
    return properties[options.timestamp] ? tag('TimeStamp', tag('when', encode(properties[options.timestamp]))) : '';
}

// ## Geometry Types 处理类
const GeometryUtils = {
    Point: (geom: Geometry): string => {
        const coords = (geom as any).coordinates;
        return tag('Point', tag('coordinates', coords.join(',')));
    },
    LineString: (geom: Geometry): string => {
        const coords = (geom as any).coordinates;
        return tag('LineString', tag('coordinates', linearRing(coords)));
    },
    Polygon: (geom: Geometry): string => {
        const coords = (geom as any).coordinates as Position[][];
        if (!coords.length) return '';
        const outer = coords[0];
        const inner = coords.slice(1);
        const outerRing = tag('outerBoundaryIs',
            tag('LinearRing', tag('coordinates', linearRing(outer))));
        const innerRings = inner.map((i) => {
            return tag('innerBoundaryIs',
                tag('LinearRing', tag('coordinates', linearRing(i))));
        }).join('');
        return tag('Polygon', outerRing + innerRings);
    },
    MultiPoint: (geom: Geometry): string => {
        const coords = (geom as any).coordinates as Position[];
        if (!coords.length) return '';
        return tag('MultiGeometry', coords.map((c) => {
            return GeometryUtils.Point({type: 'Point', coordinates: c} as any);
        }).join(''));
    },
    MultiPolygon: (geom: Geometry): string => {
        const coords = (geom as any).coordinates as Position[][][];
        if (!coords.length) return '';
        return tag('MultiGeometry', coords.map((c) => {
            return GeometryUtils.Polygon({type: 'Polygon', coordinates: c} as any);
        }).join(''));
    },
    MultiLineString: (geom: Geometry): string => {
        const coords = (geom as any).coordinates as Position[][];
        if (!coords.length) return '';
        return tag('MultiGeometry', coords.map((c) => {
            return GeometryUtils.LineString({type: 'LineString', coordinates: c} as any);
        }).join(''));
    },
    GeometryCollection: (geom: Geometry): string => {
        const geometries = (geom as any).geometries as Geometry[];
        return tag('MultiGeometry',
            geometries.map(GeometryUtils.any).join(''));
    },
    valid: (geom: Geometry | null | undefined): boolean => {
        return !!(geom && geom.type && ((geom as any).coordinates ||
            (geom.type === 'GeometryCollection' && (geom as any).geometries && (geom as any).geometries.every(GeometryUtils.valid))));
    },
    any: (geom: Geometry): string => {
        if ((GeometryUtils as any)[geom.type]) {
            return (GeometryUtils as any)[geom.type](geom);
        } else {
            return '';
        }
    },
    isPoint: (geom: Geometry): boolean => {
        return geom.type === 'Point' || geom.type === 'MultiPoint';
    },
    isPolygon: (geom: Geometry): boolean => {
        return geom.type === 'Polygon' || geom.type === 'MultiPolygon';
    },
    isLine: (geom: Geometry): boolean => {
        return geom.type === 'LineString' || geom.type === 'MultiLineString';
    }
};

function linearRing(coords: Position[]): string {
    return coords.map((cds) => cds.join(',')).join(' ');
}

// ## Data
function extendedData(properties: any): string {
    return tag('ExtendedData', pairs(properties).map(data).join(''));
}

function data(pair: [string, any]): string {
    return tag('Data', tag('value', encode(String(pair[1]))), [['name', encode(pair[0])]]);
}

// ## Marker style
function hasMarkerStyle(props: any): boolean {
    return !!(props['marker-size'] || props['marker-symbol'] || props['marker-color']);
}

function markerStyle(props: any, styleHash: string): string {
    return tag('Style',
        tag('IconStyle',
            tag('Icon',
                tag('href', iconUrl(props)))) +
        iconSize(), [['id', styleHash]]);
}

function iconUrl(props: any): string {
    const size = props['marker-size'] || 'medium';
    const symbol = props['marker-symbol'] ? '-' + props['marker-symbol'] : '';
    const color = (props['marker-color'] || '7e7e7e').replace('#', '');

    return 'https://api.tiles.mapbox.com/v3/marker/' + 'pin-' + size.charAt(0) +
        symbol + '+' + color + '.png';
}

function iconSize(): string {
    return tag('hotSpot', '', [
        ['xunits', 'fraction'],
        ['yunits', 'fraction'],
        ['x', 0.5],
        ['y', 0.5]
    ]);
}

// ## Polygon and Line style
function hasPolygonAndLineStyle(props: any): boolean {
    for (const key in props) {
        if (({
            "stroke": true,
            "stroke-opacity": true,
            "stroke-width": true,
            "fill": true,
            "fill-opacity": true
        } as any)[key]) return true;
    }
    return false;
}

function polygonAndLineStyle(props: any, styleHash: string): string {
    const lineStyle = tag('LineStyle', [
        tag('color', hexToKmlColor(props['stroke'], props['stroke-opacity']) || 'ff555555') +
        tag('width', props['stroke-width'] === undefined ? 2 : props['stroke-width'])
    ]);

    let polyStyle = '';

    if (props['fill'] || props['fill-opacity']) {
        polyStyle = tag('PolyStyle', [
            tag('color', hexToKmlColor(props['fill'], props['fill-opacity']) || '88555555')
        ]);
    }

    return tag('Style', lineStyle + polyStyle, [['id', styleHash]]);
}

// ## Style helpers
function hashStyle(props: any): string {
    let hash = '';

    if (props['marker-symbol']) hash = hash + 'ms' + props['marker-symbol'];
    if (props['marker-color']) hash = hash + 'mc' + props['marker-color'].replace('#', '');
    if (props['marker-size']) hash = hash + 'ms' + props['marker-size'];
    if (props['stroke']) hash = hash + 's' + props['stroke'].replace('#', '');
    if (props['stroke-width']) hash = hash + 'sw' + props['stroke-width'].toString().replace('.', '');
    if (props['stroke-opacity']) hash = hash + 'mo' + props['stroke-opacity'].toString().replace('.', '');
    if (props['fill']) hash = hash + 'f' + props['fill'].replace('#', '');
    if (props['fill-opacity']) hash = hash + 'fo' + props['fill-opacity'].toString().replace('.', '');

    return hash;
}

function hexToKmlColor(hexColor: string, opacity: number | string): string {
    if (typeof hexColor !== 'string') return '';

    let hex = hexColor.replace('#', '').toLowerCase();

    if (hex.length === 3) {
        hex = hex[0] + hex[0] +
            hex[1] + hex[1] +
            hex[2] + hex[2];
    } else if (hex.length !== 6) {
        return '';
    }

    const r = hex[0] + hex[1];
    const g = hex[2] + hex[3];
    const b = hex[4] + hex[5];

    let o = 'ff';
    if (typeof opacity === 'number' && opacity >= 0.0 && opacity <= 1.0) {
        o = Math.floor(opacity * 255).toString(16);
        if (o.length < 2) o = '0' + o;
    }

    // KML 颜色顺序是 aabbggrr
    return o + b + g + r;
}

// ## General helpers
function pairs(obj: any): Array<[string, any]> {
    return Object.keys(obj).map(key => [key, obj[key]]);
}