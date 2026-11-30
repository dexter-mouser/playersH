// Personajes con la hoja de sprites: se recortan los fotogramas, se recolorean según el aspecto y se dibujan nítidos
import { cargarHoja, recortarFotograma } from '/nucleo/servicios/personaje/sprites.js';
import { clasificar, medirRangos, recolorear } from '/nucleo/servicios/personaje/recoloreo.js';

export { sombrear } from '/nucleo/servicios/personaje/colores.js';

// Altura del personaje relativa al ancho de baldosa; la escala la fija el alto (en píxeles reales) del primer fotograma quieto de frente
export const ALTURA_RELATIVA = 1.5;
const MAXIMO_FOTOGRAMAS_EN_CACHE = 900;

// Fotogramas por segundo de cada animación; las que no se repiten se quedan en el último fotograma.
// Quieto va a 0: siempre el primer fotograma, porque los de la hoja no coinciden entre sí y el personaje se deformaba
const FPS = { quieto: 0, andar: 12, correr: 15, empujar: 11, saltar: 13, herido: 11, bailar: 5 };
const SE_REPITE = { andar: true, correr: true, bailar: true };
const ANIMACION_POR_DEFECTO = 'quieto';

// Bailar alterna dos fotogramas de saltar (brazos arriba)
const BAILAR = { animacion: 'saltar', fotogramas: [3, 4] };

// Fotograma fijo con movimiento reducido (el más representativo de cada animación)
const FOTOGRAMA_FIJO = { quieto: 0, andar: 2, correr: 3, empujar: 3, saltar: 3, herido: 2, bailar: 0 };

// Colores originales de la hoja, por si el aspecto o sus opciones faltan
const PALETA_ORIGINAL = { piel: '#f0b47c', pelo: '#3a2622', camisa: '#1c1c1e', pantalon: '#c8c8c8', zapatos: '#f4f4f4' };

// Clave de la paleta, clave de las opciones del servidor y clave del aspecto de cada parte
const VISTAS = ['frente', 'espalda'];
const PARTES = [
  ['piel', 'tonosPiel', 'piel'],
  ['pelo', 'coloresPelo', 'colorPelo'],
  ['camisa', 'coloresCamisa', 'colorCamisa'],
  ['pantalon', 'coloresPantalon', 'colorPantalon'],
  ['zapatos', 'coloresZapatos', 'colorZapatos'],
];

// sprites: { frente, espalda, altoReferencia }; cada vista: { hoja, fotogramas: { nombre: [fotograma preparado | undefined] }, rangosGlobales }
let sprites = null;
let promesaSprites = null;
const cacheFotogramas = new Map();

// Recorta, limpia y clasifica un fotograma la primera vez que hace falta (es lo costoso de la carga)
function prepararFotograma(vista, nombre, indice) {
  const { hoja, fotogramas, rangosGlobales } = sprites[vista];
  const preparados = fotogramas[nombre];
  if (!preparados[indice]) {
    const fotograma = recortarFotograma(hoja.imagen, hoja.rectangulos[nombre][indice], hoja.config);
    Object.assign(fotograma, clasificar(fotograma));
    // Cada fotograma se normaliza con su propia luminancia: la hoja no tiene el mismo brillo en todos
    fotograma.rangos = medirRangos([fotograma], rangosGlobales);
    preparados[indice] = fotograma;
  }
  return preparados[indice];
}

// Segundo plano: un fotograma por hueco libre del navegador, sin robar tiempo a la animación
const SEGUNDO_PLANO = { tiempoMinimoMs: 8, esperaMaximaMs: 500, esperaSinIdleMs: 50 };
let haySegundoPlano = false;
const REINTENTOS_MAXIMOS = 3; // reintentos de carga si falla (p. ej. red)
let reintentos = 0;

// Prepara, cuando el navegador está libre, los fotogramas que aún faltan de las dos vistas (solo donde se usan todas las animaciones)
function prepararEnSegundoPlano() {
  if (haySegundoPlano) return;
  haySegundoPlano = true;
  const pendientes = VISTAS.flatMap((vista) => Object.entries(sprites[vista].hoja.rectangulos).flatMap(([nombre, lista]) => lista.map((_, indice) => [vista, nombre, indice])));
  const esperar = window.requestIdleCallback
    ? (funcion) => window.requestIdleCallback(funcion, { timeout: SEGUNDO_PLANO.esperaMaximaMs })
    : (funcion) => setTimeout(funcion, SEGUNDO_PLANO.esperaSinIdleMs);
  const siguiente = (plazo) => {
    const hayTiempo = !plazo?.timeRemaining || plazo.didTimeout || plazo.timeRemaining() >= SEGUNDO_PLANO.tiempoMinimoMs;
    if (hayTiempo) {
      const tarea = pendientes.shift();
      if (!tarea) return;
      prepararFotograma(...tarea);
    }
    esperar(siguiente);
  };
  esperar(siguiente);
}

// Prepara una vista con los fotogramas de «quieto» (lo primero que se ve)
function prepararVista(hoja) {
  const fotogramas = Object.fromEntries(Object.keys(hoja.rectangulos).map((nombre) => [nombre, []]));
  // Rangos de respaldo (partes con pocos píxeles en un fotograma): se miden con los fotogramas de «quieto»
  const quietos = hoja.rectangulos.quieto.map((rect) => {
    const fotograma = recortarFotograma(hoja.imagen, rect, hoja.config);
    return Object.assign(fotograma, clasificar(fotograma));
  });
  const rangosGlobales = medirRangos(quietos);
  quietos.forEach((fotograma, indice) => {
    fotograma.rangos = medirRangos([fotograma], rangosGlobales);
    fotogramas.quieto[indice] = fotograma;
  });
  return { hoja, fotogramas, rangosGlobales, altoReferencia: quietos[0].alto };
}

// Prepara las dos vistas; `sprites` solo se asigna si todo salió bien. La escala sale de la vista de frente,
// así el personaje no cambia de tamaño al girar
function prepararHojas(hojas) {
  const [frente, espalda] = VISTAS.map((vista) => prepararVista(hojas[vista]));
  return { frente, espalda, altoReferencia: frente.altoReferencia, esArte: (frente.hoja.config.pixelLogico ?? 1) <= 1 };
}

// Carga las dos hojas una sola vez. El resto de fotogramas se prepara cuando se pide; con { enSegundoPlano: true }
// (la sala del PC, que usa todas las animaciones) también se adelanta en los huecos libres
export function cargarSprites({ enSegundoPlano = false } = {}) {
  promesaSprites ??= cargarHoja().then((hoja) => {
    sprites = prepararHojas(hoja);
    return sprites;
  });
  promesaSprites.catch(() => {
    promesaSprites = null;
  });
  if (enSegundoPlano) promesaSprites.then(prepararEnSegundoPlano).catch(() => {});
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

const esPaletaOriginal = (paleta) => Object.entries(PALETA_ORIGINAL).every(([parte, hex]) => paleta[parte]?.toLowerCase() === hex);

// Fotograma recoloreado en un canvas fuera de pantalla, con caché limitada
function obtenerFotograma(paleta, vista, animacion, indice) {
  const clave = `${Object.values(paleta).join('')}|${vista}|${animacion}|${indice}`;
  let lienzo = cacheFotogramas.get(clave);
  if (!lienzo) {
    const fotograma = prepararFotograma(vista, animacion, indice);
    lienzo = new OffscreenCanvas(fotograma.ancho, fotograma.alto);
    // Con los colores originales se dibuja el arte de la hoja tal cual, sin recolorear
    const imagen = esPaletaOriginal(paleta) ? new ImageData(fotograma.datos, fotograma.ancho, fotograma.alto) : recolorear(fotograma, paleta);
    lienzo.getContext('2d').putImageData(imagen, 0, 0);
    if (cacheFotogramas.size >= MAXIMO_FOTOGRAMAS_EN_CACHE) cacheFotogramas.delete(cacheFotogramas.keys().next().value);
    cacheFotogramas.set(clave, lienzo);
  }
  return lienzo;
}

// Hoja y fotograma que toca: las animaciones que se repiten giran con el tiempo y las demás avanzan hasta el último
function elegirFotograma(vista, animacion, tiempo, movimientoReducido) {
  const nombre = animacion in FPS ? animacion : ANIMACION_POR_DEFECTO;
  const hoja = nombre === 'bailar' ? BAILAR.animacion : nombre;
  const total = nombre === 'bailar' ? BAILAR.fotogramas.length : sprites[vista].hoja.rectangulos[hoja].length;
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
  deEspaldas = false,
  animacion = ANIMACION_POR_DEFECTO,
  tiempo = performance.now() / 1000,
  movimientoReducido = false,
  opacidad = 1,
}) {
  if (!sprites) {
    // Si la carga falló, se reintenta (la siguiente llamada dibuja cuando termine)
    if (!promesaSprites && reintentos < REINTENTOS_MAXIMOS) {
      reintentos += 1;
      cargarSprites().catch(() => {});
    }
    return;
  }
  const vista = deEspaldas ? 'espalda' : 'frente';
  const { hoja, indice } = elegirFotograma(vista, animacion, tiempo, movimientoReducido);
  const lienzo = obtenerFotograma(resolverPaleta(aspecto, opciones), vista, hoja, indice);
  const fotograma = prepararFotograma(vista, hoja, indice);

  // Arte reducido a píxel real: escalado entero y nítido. Arte conservado tal cual (pixelLogico 1): escala exacta y suavizada
  const transformacion = ctx.getTransform();
  const densidad = Math.hypot(transformacion.a, transformacion.b) || 1;
  const exacto = alturaPersonaje(escala) / sprites.altoReferencia;
  const factor = sprites.esArte ? exacto : Math.max(1, Math.round(exacto * densidad)) / densidad;
  const alinear = (valor) => Math.round(valor * densidad) / densidad;

  ctx.save();
  ctx.globalAlpha *= opacidad;
  ctx.imageSmoothingEnabled = sprites.esArte;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(alinear(x), alinear(y));
  if (mirarIzquierda) ctx.scale(-1, 1);
  // Anclado por el centro del torso y los pies: el personaje no tiembla al cambiar de fotograma
  ctx.drawImage(lienzo, alinear(-fotograma.anclaX * factor), -fotograma.anclaY * factor, fotograma.ancho * factor, fotograma.alto * factor);
  ctx.restore();
}
