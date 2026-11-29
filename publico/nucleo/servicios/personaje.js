// Personajes con la hoja de sprites: se recortan los fotogramas, se recolorean según el aspecto y se dibujan nítidos
import { cargarHoja } from '/nucleo/servicios/personaje/sprites.js';
import { clasificar, medirRangos, recolorear } from '/nucleo/servicios/personaje/recoloreo.js';

export { sombrear } from '/nucleo/servicios/personaje/colores.js';

// Altura del personaje relativa al ancho de baldosa; la escala la fija el alto (en píxeles reales) del primer fotograma quieto
export const ALTURA_RELATIVA = 1.5;
const MAXIMO_FOTOGRAMAS_EN_CACHE = 900;

// Fotogramas por segundo de cada animación; las que no se repiten se quedan en el último fotograma
const FPS = { quieto: 5, andar: 12, correr: 14, empujar: 12, saltar: 10, herido: 8, bailar: 5 };
const SE_REPITE = { quieto: true, andar: true, correr: true, bailar: true };
const ANIMACION_POR_DEFECTO = 'quieto';

// Bailar alterna dos fotogramas de saltar (brazos arriba)
const BAILAR = { animacion: 'saltar', fotogramas: [3, 4] };

// Fotograma fijo con movimiento reducido (el más representativo de cada animación)
const FOTOGRAMA_FIJO = { quieto: 0, andar: 2, correr: 3, empujar: 3, saltar: 3, herido: 2, bailar: 0 };

// Colores originales de la hoja, por si el aspecto o sus opciones faltan
const PALETA_ORIGINAL = { piel: '#f0b47c', pelo: '#3a2622', camisa: '#1c1c1e', pantalon: '#c8c8c8', zapatos: '#f4f4f4' };

// Clave de la paleta, clave de las opciones del servidor y clave del aspecto de cada parte
const PARTES = [
  ['piel', 'tonosPiel', 'piel'],
  ['pelo', 'coloresPelo', 'colorPelo'],
  ['camisa', 'coloresCamisa', 'colorCamisa'],
  ['pantalon', 'coloresPantalon', 'colorPantalon'],
  ['zapatos', 'coloresZapatos', 'colorZapatos'],
];

let sprites = null;
let promesaSprites = null;
const cacheFotogramas = new Map();

// Carga la hoja una sola vez y deja listos los fotogramas clasificados
export function cargarSprites() {
  promesaSprites ??= cargarHoja().then((hoja) => {
    const fotogramas = Object.values(hoja.animaciones).flatMap((animacion) => animacion.fotogramas);
    fotogramas.forEach((fotograma) => Object.assign(fotograma, clasificar(fotograma)));
    // Cada fotograma se normaliza con su propia luminancia: la hoja no tiene el mismo brillo en todos
    const globales = medirRangos(fotogramas);
    fotogramas.forEach((fotograma) => (fotograma.rangos = medirRangos([fotograma], globales)));
    sprites = { animaciones: hoja.animaciones, altoReferencia: hoja.animaciones.quieto.fotogramas[0].alto };
    return sprites;
  });
  promesaSprites.catch(() => {
    promesaSprites = null;
  });
  return promesaSprites;
}

// Si la carga falla, se avisa en consola y el personaje no se dibuja
cargarSprites().catch((error) => console.error('No se pudieron cargar los sprites del personaje', error));

// Píxeles desde los pies hasta lo alto de la cabeza, para colocar nombre y globos
export function alturaPersonaje(escala) {
  return ALTURA_RELATIVA * escala;
}

// Colores hex de cada parte según los índices del aspecto; el índice 0 si falta o es inválido
function resolverPaleta(aspecto, opciones) {
  const paleta = { ...PALETA_ORIGINAL };
  PARTES.forEach(([clave, listaOpciones, claveAspecto]) => {
    const lista = opciones?.[listaOpciones];
    const indice = aspecto?.[claveAspecto];
    if (!Array.isArray(lista) || lista.length === 0) return;
    paleta[clave] = lista[Number.isInteger(indice) && indice >= 0 && indice < lista.length ? indice : 0];
  });
  return paleta;
}

// Fotograma recoloreado en un canvas fuera de pantalla, con caché limitada
function obtenerFotograma(paleta, animacion, indice) {
  const clave = `${Object.values(paleta).join('')}|${animacion}|${indice}`;
  let lienzo = cacheFotogramas.get(clave);
  if (!lienzo) {
    const fotograma = sprites.animaciones[animacion].fotogramas[indice];
    lienzo = new OffscreenCanvas(fotograma.ancho, fotograma.alto);
    lienzo.getContext('2d').putImageData(recolorear(fotograma, paleta), 0, 0);
    if (cacheFotogramas.size >= MAXIMO_FOTOGRAMAS_EN_CACHE) cacheFotogramas.delete(cacheFotogramas.keys().next().value);
    cacheFotogramas.set(clave, lienzo);
  }
  return lienzo;
}

// Hoja y fotograma que toca: las animaciones que se repiten giran con el tiempo y las demás avanzan hasta el último
function elegirFotograma(animacion, tiempo, movimientoReducido) {
  const nombre = animacion in FPS ? animacion : ANIMACION_POR_DEFECTO;
  const hoja = nombre === 'bailar' ? BAILAR.animacion : nombre;
  const total = nombre === 'bailar' ? BAILAR.fotogramas.length : sprites.animaciones[hoja].fotogramas.length;
  const paso = Math.max(0, Math.floor(tiempo * FPS[nombre]));
  let indice = SE_REPITE[nombre] ? paso % total : Math.min(paso, total - 1);
  if (movimientoReducido) indice = nombre === 'quieto' || nombre === 'bailar' ? 0 : Math.min(FOTOGRAMA_FIJO[nombre], total - 1);
  return { hoja, indice: nombre === 'bailar' ? BAILAR.fotogramas[indice] : indice };
}

// (x, y) son los pies en pantalla; escala es el ancho de baldosa; tiempo en segundos (en las animaciones que no se repiten,
// desde que empezaron); sin sprites cargados no dibuja nada
export function dibujarPersonaje(ctx, {
  x,
  y,
  escala,
  aspecto,
  opciones,
  mirarIzquierda = false,
  animacion = ANIMACION_POR_DEFECTO,
  tiempo = performance.now() / 1000,
  movimientoReducido = false,
  opacidad = 1,
}) {
  if (!sprites) return;
  const { hoja, indice } = elegirFotograma(animacion, tiempo, movimientoReducido);
  const lienzo = obtenerFotograma(resolverPaleta(aspecto, opciones), hoja, indice);
  const fotograma = sprites.animaciones[hoja].fotogramas[indice];

  // Escalado entero: cada píxel real del dibujo ocupa un número entero de píxeles del dispositivo, así queda nítido
  const transformacion = ctx.getTransform();
  const densidad = Math.hypot(transformacion.a, transformacion.b) || 1;
  const pixelesPorPunto = Math.max(1, Math.round((alturaPersonaje(escala) / sprites.altoReferencia) * densidad));
  const factor = pixelesPorPunto / densidad;
  const alinear = (valor) => Math.round(valor * densidad) / densidad;

  ctx.save();
  ctx.globalAlpha *= opacidad;
  ctx.imageSmoothingEnabled = false;
  ctx.translate(alinear(x), alinear(y));
  if (mirarIzquierda) ctx.scale(-1, 1);
  // Anclado por el centro del torso y los pies: el personaje no tiembla al cambiar de fotograma
  ctx.drawImage(lienzo, alinear(-fotograma.anclaX * factor), -fotograma.anclaY * factor, fotograma.ancho * factor, fotograma.alto * factor);
  ctx.restore();
}
