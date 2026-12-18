const roads = {
  source: 'neighborhood',
  type: 'line',
  filter: ['==', ['geometry-type'], 'LineString'],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
};
const width = ['interpolate', ['linear'], ['zoom'], 13, 0.55, 16, 1.1, 18, 2.3];

export const emptyRoute = { type: 'FeatureCollection', features: [] };

const walkingRoute = {
  type: 'line',
  source: 'walking-route',
  layout: { 'line-cap': 'round', 'line-join': 'round' },
};

export const mapStyle = {
  version: 8,
  sources: {
    'walking-route': { type: 'geojson', data: emptyRoute },
    imagery: {
      type: 'raster',
      tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
      tileSize: 256,
      maxzoom: 19,
      attribution: '<a href="https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c">Imagery © Esri, Vantor, Earthstar Geographics, and the GIS User Community</a>',
    },
    neighborhood: {
      type: 'geojson',
      data: `${import.meta.env.BASE_URL}jbnu-neighborhood.geojson`,
      attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#172321' } },
    {
      id: 'satellite',
      type: 'raster',
      source: 'imagery',
      paint: {
        'raster-saturation': -0.14,
        'raster-contrast': 0.07,
        'raster-brightness-max': 0.87,
        'raster-fade-duration': 180,
      },
    },
    {
      ...roads,
      id: 'road-outline',
      paint: {
        'line-color': '#16201f',
        'line-opacity': 0.78,
        'line-width': ['interpolate', ['linear'], ['zoom'], 13, 2.15, 16, 2.7, 18, 3.9],
      },
    },
    {
      ...roads,
      id: 'roads',
      paint: {
        'line-color': ['case', ['get', 'major'], '#f0dbb5', '#cdd3c9'],
        'line-opacity': ['case', ['get', 'major'], 0.75, 0.43],
        'line-width': width,
      },
    },
    {
      id: 'buildings',
      type: 'fill-extrusion',
      source: 'neighborhood',
      filter: ['==', ['geometry-type'], 'Polygon'],
      layout: { visibility: 'none' },
      paint: {
        'fill-extrusion-color': '#bcbba5',
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-opacity': 0.78,
      },
    },
    { ...walkingRoute, id: 'walking-route-halo', paint: { 'line-color': '#fff4ed', 'line-width': 9 } },
    { ...walkingRoute, id: 'walking-route-line', paint: { 'line-color': '#e22532', 'line-width': 5 } },
  ],
};
