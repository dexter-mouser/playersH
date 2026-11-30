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

// Iconos de las acciones de los botones y de la cabecera (caja de 24 × 24)
const TRAZOS_ACCION = {
  saltar: ['M12 18V5', 'M6 11l6 -6l6 6', 'M5 21h14'],
  empujar: ['M3 12h11', 'M10 7l5 5l-5 5', 'M20 5v14'],
  mensajes: ['M4 5h16v11h-9l-4 4v-4H4z'],
  bailar: ['M9 18V5l10 -2v13', 'M9 18a2.5 2.5 0 1 1 -5 0a2.5 2.5 0 1 1 5 0', 'M19 16a2.5 2.5 0 1 1 -5 0a2.5 2.5 0 1 1 5 0'],
  listo: ['M5 12.5l4.5 4.5l9.5 -10'],
  pantallaCompleta: ['M4 9V4h5', 'M15 4h5v5', 'M20 15v5h-5', 'M9 20H4v-5'],
};

export const crearIconoAccion = (accion, clase = 'icono mando__icono') => crearIcono(TRAZOS_ACCION[accion], { clase, grosor: 2.5 });

// Cambia el icono de un botón del mando (Y pasa de «listo» a «bailar» al empezar)
export function cambiarIcono(boton, accion) {
  boton.querySelector('.mando__icono')?.replaceWith(crearIconoAccion(accion));
}
