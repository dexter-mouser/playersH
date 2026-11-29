// Colores del dibujo de la escena de inicio (el Canvas no lee variables CSS)
export const COLORES = {
  contorno: '#10243a',
  maderaClara: '#d79a5b',
  maderaOscura: '#b97a42',
  cantoIzquierdo: '#8a5a2e',
  cantoDerecho: '#6b4423',
  piedra: { arriba: '#c3c8d0', izquierda: '#9aa1ac', derecha: '#7d8490' },
  banco: { arriba: '#e6b36d', izquierda: '#a9733a', derecha: '#865829' },
  maceta: { arriba: '#4a2f1a', izquierda: '#c8643c', derecha: '#a14d2c' },
  hojas: { arriba: '#5dc46a', izquierda: '#3e9a4c', derecha: '#2f7a3c' },
  sombra: 'rgba(16, 36, 58, 0.28)',
};

// Opciones de aspecto locales (mismos colores que ofrece el servidor): el inicio aún no tiene sala
export const OPCIONES_ASPECTO = {
  tonosPiel: ['#f0b47c', '#d99a6c', '#a86b45', '#6e4529'],
  coloresPelo: ['#3a2622', '#1c1716', '#7a4a2c', '#c98d3e', '#e3d9c9', '#7d3c98'],
  coloresCamisa: ['#1c1c1e', '#ececec', '#c0392b', '#2e6bd1', '#2f9e44', '#e8b923', '#8e44ad', '#e67e22'],
  coloresPantalon: ['#c8c8c8', '#2c3e50', '#1d1f24', '#7b4b2a', '#3949ab', '#c9b99a'],
  coloresZapatos: ['#f4f4f4', '#1a1a1a', '#7b4b2a', '#c0392b', '#2e6bd1', '#9e9e9e'],
};

// Aspectos de los personajes de la escena (índices) y el del saludo
export const ASPECTOS_ESCENA = [
  { piel: 0, colorPelo: 2, colorCamisa: 2, colorPantalon: 1, colorZapatos: 0 },
  { piel: 2, colorPelo: 1, colorCamisa: 3, colorPantalon: 5, colorZapatos: 1 },
  { piel: 1, colorPelo: 3, colorCamisa: 5, colorPantalon: 4, colorZapatos: 2 },
  { piel: 3, colorPelo: 5, colorCamisa: 4, colorPantalon: 0, colorZapatos: 3 },
];
export const ASPECTO_SALUDO = { piel: 1, colorPelo: 0, colorCamisa: 7, colorPantalon: 1, colorZapatos: 1 };
