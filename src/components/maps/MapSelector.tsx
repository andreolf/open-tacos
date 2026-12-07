import type { StyleSpecification } from 'maplibre-gl'
import darkMatterStyle from '@/components/maps/styles/dark-matter.json'

const satelliteStyle: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      ],
      tileSize: 256,
      attribution: 'Tiles &copy; <a href="https://www.esri.com/">Esri</a> &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    }
  },
  layers: [{
    id: 'satellite',
    type: 'raster',
    source: 'satellite'
  }]
}

export const MAP_STYLES = {
  outdoor: {
    style: 'https://tiles.openfreemap.org/styles/liberty',
    imgUrl: '/images/map-thumbnails/outdoor.webp'
  },
  light: {
    style: 'https://tiles.openfreemap.org/styles/positron',
    imgUrl: '/images/map-thumbnails/light.webp'
  },
  dark: {
    style: darkMatterStyle as StyleSpecification,
    imgUrl: '/images/map-thumbnails/dark.webp'
  },
  satellite: {
    style: satelliteStyle,
    imgUrl: '/images/map-thumbnails/satellite.webp'
  }
}

export type MapStyles = typeof MAP_STYLES
