// Medidas del mundo, del personaje y de los globos, relativas al ancho de baldosa salvo que se indique otra cosa
import { alturaPersonaje } from '/nucleo/servicios/personaje.js';

// Proyección isométrica 2:1: cuánto avanza la pantalla por cada unidad de mundo, relativo al ancho de baldosa
export const PROYECCION = { x: 0.5, y: 0.25 };

// Altura en píxeles de una unidad vertical, relativa al ancho de baldosa
export const ESCALA_ALTURA = 0.75;

// Cuánto de la ventana ocupa la sala (ancho y alto) antes de centrarla
export const MARCO = { ancho: 0.9, alto: 0.8 };

export const GROSOR_LINEA = 1;

// Nombre sobre la cabeza: margen sobre lo alto del personaje, fuente y contorno
export const NOMBRE = {
  margen: 0.08,
  fuenteMinima: 12,
  fuenteRelativa: 0.2,
  contornoMinimo: 3,
  contornoRelativo: 0.05,
};

// Píxeles desde los pies hasta la línea base del nombre
export const alturaNombre = (anchoBaldosa) => alturaPersonaje(anchoBaldosa) + anchoBaldosa * NOMBRE.margen;

// Aro y sombra bajo el personaje
export const ARO = {
  radioX: 0.32,
  radioY: 0.16,
  grosor: 0.045,
  escalaMinima: 0.4,
  encogimientoPorAltura: 0.35,
};

export const OPACIDAD_DESCONECTADO = 0.35;

// Sala: zócalo, línea de luz del borde superior y vetas de la madera
export const SALA = {
  alturaPared: 1.6,
  alturaZocalo: 0.14,
  grosorLuz: 0.025,
  grosorLuzMinimo: 2,
  vetasPorBaldosa: 3,
};

// Vetas: la posición y el largo salen de una semilla que depende de la baldosa
export const VETAS = {
  semilla: { x: 37, y: 91, veta: 53, modulo: 100 },
  desvioTransversal: { modulo: 7, divisor: 14 },
  margenTransversal: 0.15,
  anchoTransversal: 0.7,
  margenInicio: 0.06,
  moduloInicio: 23,
  limiteFin: 0.94,
  moduloFin: 31,
};

// Movimiento: cuánto pesa el cuadro nuevo al suavizar la velocidad horizontal y qué fracción del movimiento mínimo
// hace falta (en pantalla) para cambiar de lado
export const MOVIMIENTO = { suavizadoDireccion: 0.35, fraccionLado: 0.5 };

// Globos: rueda de mensajes y burbuja
export const GLOBOS = {
  fraccionAlturaRueda: 0.6,
  radioRueda: 0.6,
  separacionHorizontal: 1.5,
  fuenteMinima: 12,
  fuenteRelativa: 0.2,
  radioEsquina: 4,
  grosorContorno: 2,
  margenSobreNombre: 1.4,
  picoRelativo: 0.6,
  mitadBasePico: 0.7,
  altoBurbuja: 1.8,
  margenBurbuja: 1.4,
  altoEtiqueta: 1.6,
  correccionVertical: 0.05,
};
