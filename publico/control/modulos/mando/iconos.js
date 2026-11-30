import { crearIcono } from '/nucleo/servicios/iconos.js';

// Icono de girar el celular
const TRAZOS_GIRO = [
  'M8 3h8v18H8z', // Celular en vertical
  'M11 18h2', // Botón de inicio
  'M20 9a8 8 0 0 1 0 6', // Flecha de giro
  'M20 15l-2.5 -0.5',
  'M20 15l0.5 -2.5',
];

export const crearIconoGiro = () => crearIcono(TRAZOS_GIRO, { clase: 'icono mando__icono-giro', grosor: 2 });
