// Hoja de sprites del personaje: carga la imagen y el JSON, recorta cada fotograma, quita el fondo y lo reduce a píxel real
import { reducirARejilla, centroDelTorso, filaDeLosPies } from '/nucleo/servicios/personaje/rejilla.js';

// Una hoja por vista: de frente y de espalda (ambas en tres cuartos, mirando a la derecha)
const RUTAS_JSON = { frente: '/nucleo/sprites/avatar-frente.json', espalda: '/nucleo/sprites/avatar-espalda.json' };

let promesaHoja = null;

function cargarImagen(ruta) {
  const imagen = new Image();
  imagen.src = ruta;
  return imagen.decode().then(() => imagen);
}

// Distancia euclídea de un píxel al color de fondo
function distanciaAlFondo(datos, indice, fondo) {
  const dr = datos[indice] - fondo[0];
  const dg = datos[indice + 1] - fondo[1];
  const db = datos[indice + 2] - fondo[2];
  return Math.hypot(dr, dg, db);
}

// Vecinos de un píxel (8 direcciones) dentro del recorte
function vecinos(indice, ancho, alto) {
  const x = indice % ancho;
  const y = (indice - x) / ancho;
  const lista = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const vx = x + dx;
      const vy = y + dy;
      if ((dx !== 0 || dy !== 0) && vx >= 0 && vy >= 0 && vx < ancho && vy < alto) lista.push(vy * ancho + vx);
    }
  }
  return lista;
}

// Deja el alfa a 0 en el fondo: zonas parecidas al color de fondo conectadas con el borde del recorte. Se recorre solo
// el interior de esas zonas (píxeles con todos sus vecinos de fondo) para no colarse por huecos finos del contorno,
// y luego se recupera el borde de un píxel
function quitarFondo(datos, ancho, alto, { fondo, toleranciaFondo }) {
  const total = ancho * alto;
  const parecido = new Uint8Array(total);
  for (let indice = 0; indice < total; indice++) parecido[indice] = distanciaAlFondo(datos, indice * 4, fondo) < toleranciaFondo ? 1 : 0;
  const interior = parecido.map((valor, indice) => (valor && vecinos(indice, ancho, alto).every((vecino) => parecido[vecino]) ? 1 : 0));

  const alcanzado = new Uint8Array(total);
  const pila = [];
  const sembrar = (indice) => {
    if (alcanzado[indice] || !interior[indice]) return;
    alcanzado[indice] = 1;
    pila.push(indice);
  };
  for (let x = 0; x < ancho; x++) sembrar(x), sembrar((alto - 1) * ancho + x);
  for (let y = 0; y < alto; y++) sembrar(y * ancho), sembrar(y * ancho + ancho - 1);
  while (pila.length > 0) {
    const indice = pila.pop();
    vecinos(indice, ancho, alto).forEach(sembrar);
  }
  alcanzado.forEach((valor, indice) => {
    if (valor) datos[indice * 4 + 3] = 0;
    else if (parecido[indice] && vecinos(indice, ancho, alto).some((vecino) => alcanzado[vecino])) datos[indice * 4 + 3] = 0;
  });
}

const PIXEL_LOGICO_POR_DEFECTO = 3; // píxeles de la hoja por píxel real del dibujo

// Recorta un rectángulo de la hoja, quita el fondo y, si pixelLogico > 1, lo reduce a su rejilla de píxel real
// (con pixelLogico 1 el arte se conserva tal cual).
// anclaY: fila de los pies (el píxel más bajo), así todos los fotogramas apoyan en la misma línea;
// anclaX: centro estable del torso, para que no tiemble al animar
export function recortarFotograma(hoja, [x, y, ancho, alto], configuracion) {
  const lienzo = new OffscreenCanvas(ancho, alto);
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(hoja, x, y, ancho, alto, 0, 0, ancho, alto);
  const { data } = ctx.getImageData(0, 0, ancho, alto);
  quitarFondo(data, ancho, alto, configuracion);
  const lado = configuracion.pixelLogico ?? PIXEL_LOGICO_POR_DEFECTO;
  const reducido = lado > 1 ? reducirARejilla({ ancho, alto, datos: data }, lado) : { ancho, alto, datos: data };
  return { ...reducido, anclaX: centroDelTorso(reducido), anclaY: filaDeLosPies(reducido) };
}

// Carga una hoja: { imagen, config, rectangulos: { nombre: [[x, y, ancho, alto], …] } }
async function cargarUnaHoja(rutaJson) {
  const config = await fetch(rutaJson).then((respuesta) => respuesta.json());
  const imagen = await cargarImagen(config.imagen);
  const rectangulos = Object.fromEntries(Object.entries(config.animaciones).map(([nombre, { fotogramas }]) => [nombre, fotogramas]));
  return { imagen, config, rectangulos };
}

// Devuelve { frente, espalda } (cada una con su hoja) sin procesar ningún fotograma:
// el recorte se hace después, fotograma a fotograma, con recortarFotograma
export function cargarHoja() {
  promesaHoja ??= Promise.all(Object.entries(RUTAS_JSON).map(async ([vista, ruta]) => [vista, await cargarUnaHoja(ruta)])).then(Object.fromEntries);
  // Si falla, se permite reintentar en la siguiente llamada
  promesaHoja.catch(() => {
    promesaHoja = null;
  });
  return promesaHoja;
}
