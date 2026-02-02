import {defineConfig} from 'vite'

export default defineConfig({
    build: {
        lib: {
            entry: 'src/index.ts',
            name: 'GeoJSONToKML',
            fileName: 'geojson-to-kml',
            formats: ['es']
        }
    }
})
