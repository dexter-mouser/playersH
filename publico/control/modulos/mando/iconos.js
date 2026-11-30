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
  mensajes: ['M4 5h16v11h-9l-4 4v-4H4z'],
  bailar: ['M9 18V5l10 -2v13', 'M9 18a2.5 2.5 0 1 1 -5 0a2.5 2.5 0 1 1 5 0', 'M19 16a2.5 2.5 0 1 1 -5 0a2.5 2.5 0 1 1 5 0'],
  listo: ['M5 12.5l4.5 4.5l9.5 -10'],
  correr: [
    'M16 4.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', // Cabeza
    'M16 8l-3 6', // Torso
    'M13 14l4 3l-1 4', // Pierna delantera
    'M13 14l-4 2l-3 4', // Pierna trasera
    'M15 9l-5 1l-2 3', // Brazo trasero
    'M16 8l4 2', // Brazo delantero
  ],
  empujar: ['M3 12h11', 'M10 7l5 5l-5 5', 'M20 5v14'],
  mano: [
    'M8 11V5.5a1.5 1.5 0 0 1 3 0V10',
    'M11 10V4.5a1.5 1.5 0 0 1 3 0V10',
    'M14 10V5.5a1.5 1.5 0 0 1 3 0V12',
    'M17 12v-1.5a1.5 1.5 0 0 1 3 0V15a7 7 0 0 1 -7 7h-1a6 6 0 0 1 -5 -3l-3 -5a1.5 1.5 0 0 1 2.5 -1.5L8 14z',
  ],
  engranaje: [
    'M10.9 4.3L10.5 1.6L13.5 1.6L13.1 4.3L16.7 5.8L18.3 3.6L20.4 5.7L18.2 7.3L19.7 10.9L22.4 10.5L22.4 13.5L19.7 13.1L18.2 16.7L20.4 18.3L18.3 20.4L16.7 18.2L13.1 19.7L13.5 22.4L10.5 22.4L10.9 19.7L7.3 18.2L5.7 20.4L3.6 18.3L5.8 16.7L4.3 13.1L1.6 13.5L1.6 10.5L4.3 10.9L5.8 7.3L3.6 5.7L5.7 3.6L7.3 5.8z',
    'M9.5 12a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0',
  ],
  cerrar: ['M6 6l12 12', 'M18 6l-12 12'],
  pantallaCompleta: ['M4 9V4h5', 'M15 4h5v5', 'M20 15v5h-5', 'M9 20H4v-5'],
};

export const crearIconoAccion = (accion, clase = 'icono mando__icono') => crearIcono(TRAZOS_ACCION[accion], { clase, grosor: 2.5 });

// Cambia el icono de un botón del mando (Y pasa de «listo» a «bailar» al empezar)
export function cambiarIcono(boton, accion) {
  boton.querySelector('.mando__icono')?.replaceWith(crearIconoAccion(accion));
}
