// Rueda de mensajes y burbuja de mensaje sobre la cabeza del personaje
import { alturaPersonaje } from '/nucleo/servicios/personaje.js';
import { proyectar } from '/anfitrion/modulos/mundo/dibujo.js';
import { GLOBOS, alturaNombre } from '/anfitrion/modulos/mundo/medidas.js';
import { COLORES, FUENTE_PIXEL } from '/anfitrion/modulos/mundo/paleta.js';

// Desplazamiento de cada etiqueta de la rueda: arriba, derecha, abajo, izquierda
const DIRECCIONES = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

// Rectángulo de esquinas de píxel con contorno oscuro
function rectanguloRedondeado(ctx, x, y, ancho, alto) {
  ctx.beginPath();
  ctx.roundRect(x, y, ancho, alto, GLOBOS.radioEsquina);
}

function contornear(ctx) {
  ctx.lineWidth = GLOBOS.grosorContorno;
  ctx.strokeStyle = COLORES.globoContorno;
  ctx.stroke();
}

function tamanoFuente(medidas) {
  return Math.max(GLOBOS.fuenteMinima, medidas.anchoBaldosa * GLOBOS.fuenteRelativa);
}

// Etiqueta centrada en (x, y) sobre fondo oscuro; resaltada con el color del jugador si está elegida
function dibujarEtiqueta(ctx, texto, { x, y }, fuente, resaltada, color) {
  ctx.font = `600 ${fuente}px ${FUENTE_PIXEL}`;
  const ancho = ctx.measureText(texto).width + fuente;
  const alto = fuente * GLOBOS.altoEtiqueta;
  rectanguloRedondeado(ctx, x - ancho / 2, y - alto / 2, ancho, alto);
  ctx.fillStyle = resaltada ? color : COLORES.etiquetaFondo;
  ctx.fill();
  contornear(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = resaltada ? COLORES.etiquetaElegidaTexto : COLORES.etiquetaTexto;
  ctx.fillText(texto, x, y + fuente * GLOBOS.correccionVertical);
}

// rueda: -1 ninguna elegida, 0..3 elegida; centrada a una fracción de la altura del personaje
export function dibujarRueda(ctx, personaje, medidas, mensajes) {
  const { anchoBaldosa } = medidas;
  const pies = proyectar(personaje.x, personaje.y, medidas, personaje.z);
  const centro = { x: pies.x, y: pies.y - alturaPersonaje(anchoBaldosa) * GLOBOS.fraccionAlturaRueda };
  const fuente = tamanoFuente(medidas);
  const radio = anchoBaldosa * GLOBOS.radioRueda;
  DIRECCIONES.forEach((direccion, indice) => {
    const texto = mensajes[indice];
    if (texto === undefined) return;
    // En horizontal se separa más para que no se pisen las etiquetas anchas
    const posicion = { x: centro.x + direccion.x * radio * GLOBOS.separacionHorizontal, y: centro.y + direccion.y * radio };
    dibujarEtiqueta(ctx, texto, posicion, fuente, personaje.rueda === indice, personaje.color);
  });
}

// Bocadillo blanco sobre el nombre, con el pico hacia la cabeza
export function dibujarBurbuja(ctx, personaje, medidas, mensajes) {
  const texto = mensajes[personaje.burbuja];
  if (texto === undefined) return;
  const pies = proyectar(personaje.x, personaje.y, medidas, personaje.z);
  const nombreY = pies.y - alturaNombre(medidas.anchoBaldosa);
  const fuente = tamanoFuente(medidas);
  const pico = fuente * GLOBOS.picoRelativo;
  const alto = fuente * GLOBOS.altoBurbuja;

  ctx.font = `600 ${fuente}px ${FUENTE_PIXEL}`;
  const ancho = ctx.measureText(texto).width + fuente * GLOBOS.margenBurbuja;
  const base = nombreY - fuente * GLOBOS.margenSobreNombre - pico;

  rectanguloRedondeado(ctx, pies.x - ancho / 2, base - alto, ancho, alto);
  ctx.moveTo(pies.x - pico * GLOBOS.mitadBasePico, base);
  ctx.lineTo(pies.x + pico * GLOBOS.mitadBasePico, base);
  ctx.lineTo(pies.x, base + pico);
  ctx.closePath();
  ctx.fillStyle = COLORES.globoFondo;
  ctx.fill();
  contornear(ctx);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORES.globoTexto;
  ctx.fillText(texto, pies.x, base - alto / 2 + fuente * GLOBOS.correccionVertical);
}

export function dibujarGlobos(ctx, personaje, medidas, mensajes) {
  if (personaje.rueda !== null && personaje.rueda !== undefined) dibujarRueda(ctx, personaje, medidas, mensajes);
  if (personaje.burbuja !== null && personaje.burbuja !== undefined) dibujarBurbuja(ctx, personaje, medidas, mensajes);
}
