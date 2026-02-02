import type { GeoJSON } from 'geojson';
export interface ToKMLOptions {
    documentName?: string;
    documentDescription?: string;
    name?: string;
    description?: string;
    simplestyle?: boolean;
    timestamp?: string;
}
/**
 * 将 GeoJSON 转换为 KML
 * @param geojson GeoJSON 数据
 * @param options 配置选项
 */
export default function toKML(geojson: GeoJSON, options?: ToKMLOptions): string;
