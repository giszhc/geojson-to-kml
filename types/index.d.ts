import type { Feature, FeatureCollection, GeoJSON, Geometry } from './types';
/**
 * 将 GeoJSON Geometry 转换为 WKT 字符串
 *
 * 设计原则：
 * - 不裁剪坐标维度（支持 XY / XYZ / XYM / XYZM）
 * - 输出数据库标准格式：TYPE (x y, ...)
 * - 不处理 SRID
 */
export declare const geometryToWKT: (geometry: Geometry) => string;
/**
 * 将 GeoJSON Feature 转换为 WKT
 *
 * 说明：
 * - Feature.properties 会被忽略
 * - 仅转换 Feature.geometry
 */
export declare const featureToWKT: (feature: Feature) => string;
/**
 * 将 GeoJSON FeatureCollection 转换为 WKT
 *
 * 输出类型固定为：GEOMETRYCOLLECTION
 */
export declare const featureCollectionToWKT: (collection: FeatureCollection) => string;
/**
 * 通用入口方法
 *
 * 自动识别以下输入类型：
 * - Geometry
 * - Feature
 * - FeatureCollection
 */
export declare const toWKT: (input: GeoJSON) => string;
