// Burbuja del mensaje elegido en el celular, sobre la cabeza del personaje
import { proyectar } from '/anfitrion/modulos/mundo/dibujo.js';
import { GLOBOS, alturaNombre } from '/anfitrion/modulos/mundo/medidas.js';
import { COLORES, FUENTE_PIXEL } from '/anfitrion/modulos/mundo/paleta.js';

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
  if (personaje.burbuja !== null && personaje.burbuja !== undefined) dibujarBurbuja(ctx, personaje, medidas, mensajes);
}
