/**
 * 将属性数组转换为 XML 属性字符串
 * @param _ 属性对数组，例如 [['name', 'value'], ['id', 1]]
 */
export function attr(_?: Array<[string, string | number | boolean]>): string {
    return _ && _.length
        ? " " +
        _.map(function (a) {
            return a[0] + '="' + a[1] + '"';
        }).join(" ")
        : "";
}

/**
 * 生成自闭合标签，例如 <link href="..."/>
 * @param el 标签名称
 * @param attributes 属性对数组
 */
export function tagClose(el: string, attributes?: Array<[string, string | number | boolean]>): string {
    return "<" + el + attr(attributes) + "/>";
}

/**
 * 生成包含内容的标签，例如 <name>My Place</name>
 * @param el 标签名称
 * @param contents 内部 XML/文本内容
 * @param attributes 属性对数组
 */
export function tag(
    el: string,
    contents: string | number | any = '',
    attributes?: Array<[string, string | number | boolean]>
): string {
    return "<" + el + attr(attributes) + ">" + contents + "</" + el + ">";
}

/**
 * 对 XML 特殊字符进行转义，防止破坏 XML 结构
 * @param _ 需要转义的字符串
 */
export function encode(_: string | number | null | undefined): string {
    return (_ === null || _ === undefined ? "" : _.toString())
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}