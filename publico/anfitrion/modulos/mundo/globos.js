// Rueda de mensajes y burbuja de mensaje sobre la cabeza del personaje
import { proyectar } from '/anfitrion/modulos/mundo/dibujo.js';
import { GLOBOS } from '/anfitrion/modulos/mundo/medidas.js';

// Desplazamiento de cada etiqueta de la rueda: arriba, derecha, abajo, izquierda
const DIRECCIONES = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

function rectanguloRedondeado(ctx, x, y, ancho, alto, radio) {
  ctx.beginPath();
  ctx.roundRect(x, y, ancho, alto, radio);
}

function tamanoFuente(medidas) {
  return Math.max(GLOBOS.fuenteMinima, medidas.anchoBaldosa * GLOBOS.fuenteRelativa);
}

// Etiqueta centrada en (x, y) sobre fondo oscuro; resaltada con el color del jugador si está elegida
function dibujarEtiqueta(ctx, texto, x, y, fuente, resaltada, color) {
  ctx.font = `600 ${fuente}px system-ui, sans-serif`;
  const ancho = ctx.measureText(texto).width + fuente;
  const alto = fuente * 1.6;
  rectanguloRedondeado(ctx, x - ancho / 2, y - alto / 2, ancho, alto, alto / 2);
  ctx.fillStyle = resaltada ? color : 'rgba(0, 0, 0, 0.7)';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = resaltada ? '#111' : '#fff';
  ctx.fillText(texto, x, y + fuente * 0.05);
  return ancho;
}

// rueda: -1 ninguna elegida, 0..3 elegida
export function dibujarRueda(ctx, personaje, medidas, mensajes) {
  const centro = proyectar(personaje.x, personaje.y, medidas, personaje.z + GLOBOS.alturaCabeza * GLOBOS.alturaRueda);
  const fuente = tamanoFuente(medidas);
  const radio = medidas.anchoBaldosa * GLOBOS.radioRueda;
  DIRECCIONES.forEach((direccion, indice) => {
    const texto = mensajes[indice];
    if (texto === undefined) return;
    // En horizontal se separa más para que no se pisen las etiquetas anchas
    const x = centro.x + direccion.x * radio * GLOBOS.separacionHorizontal;
    const y = centro.y + direccion.y * radio;
    dibujarEtiqueta(ctx, texto, x, y, fuente, personaje.rueda === indice, personaje.color);
  });
}

// Bocadillo blanco sobre el nombre, con el pico hacia la cabeza
export function dibujarBurbuja(ctx, personaje, medidas, mensajes) {
  const texto = mensajes[personaje.burbuja];
  if (texto === undefined) return;
  const nombre = proyectar(personaje.x, personaje.y, medidas, personaje.z + GLOBOS.alturaNombre);
  const fuente = tamanoFuente(medidas);
  const pico = fuente * 0.6;
  const alto = fuente * 1.8;

  ctx.font = `600 ${fuente}px system-ui, sans-serif`;
  const ancho = ctx.measureText(texto).width + fuente * 1.4;
  const base = nombre.y - fuente * 1.4 - pico;
  const izquierda = nombre.x - ancho / 2;

  rectanguloRedondeado(ctx, izquierda, base - alto, ancho, alto, fuente * 0.7);
  ctx.moveTo(nombre.x - pico * 0.7, base);
  ctx.lineTo(nombre.x + pico * 0.7, base);
  ctx.lineTo(nombre.x, base + pico);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1a1a1a';
  ctx.fillText(texto, nombre.x, base - alto / 2 + fuente * 0.05);
}

export function dibujarGlobos(ctx, personaje, medidas, mensajes) {
  if (personaje.rueda !== null && personaje.rueda !== undefined) dibujarRueda(ctx, personaje, medidas, mensajes);
  if (personaje.burbuja !== null && personaje.burbuja !== undefined) dibujarBurbuja(ctx, personaje, medidas, mensajes);
}
