// Colores y fuente del dibujo en Canvas (no pueden ser variables CSS)
import { sombrear } from '/nucleo/servicios/personaje.js';

export const FUENTE_PIXEL = "'Pixelify Sans', system-ui, sans-serif";

const PIEDRA = '#8a8a86';

export const COLORES = {
  // Suelo de madera cálida en dos tonos alternos
  maderaClara: '#b9803f',
  maderaOscura: '#a56e34',
  vetas: 'rgba(60, 32, 12, 0.22)',
  juntas: 'rgba(40, 20, 8, 0.45)',
  // Paredes lisas, zócalo y línea de luz del borde superior
  paredIzquierda: '#2a2c33',
  paredDerecha: '#33353d',
  zocalo: '#1c1d22',
  luzPared: '#5d616d',
  // Bloques y escalera en gris piedra
  contornoBloque: '#2b2b29',
  tonosBloque: sombrear(PIEDRA),
  // Personaje en el mundo
  sombra: 'rgba(0, 0, 0, 0.4)',
  desconectado: '#8a8a8a',
  contornoTexto: '#14110e',
  // Globos de mensaje
  globoFondo: '#f4efe6',
  globoTexto: '#1d1a17',
  globoContorno: '#14110e',
  etiquetaFondo: 'rgba(20, 17, 14, 0.85)',
  etiquetaTexto: '#f4efe6',
  etiquetaElegidaTexto: '#14110e',
};
