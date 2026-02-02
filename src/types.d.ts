declare module 'strxml' {
    interface StrXml {
        tag(tagName: string, content?: string | number | any, attributes?: Array<[string, string | number | boolean]>): string;

        encode(str: string): string;
    }

    const strxml: StrXml;
    export default strxml;
}