// Dibujo isométrico en Canvas 2D: suelo, paredes, bloques y jugadores
import { dibujarPersonaje } from '/nucleo/servicios/personaje.js';
import { ARO, ESCALA_ALTURA, GROSOR_LINEA, MARCO, NOMBRE, OPACIDAD_DESCONECTADO, PROYECCION, SALA, VETAS, alturaNombre } from '/anfitrion/modulos/mundo/medidas.js';
import { COLORES, FUENTE_PIXEL } from '/anfitrion/modulos/mundo/paleta.js';

// Medidas para que la sala quepa centrada en el lienzo
export function calcularMedidas(ancho, alto, baldosas) {
  const anchoBaldosa = Math.min((ancho * MARCO.ancho) / baldosas, (alto * MARCO.alto) / (baldosas * PROYECCION.y * 2 + SALA.alturaPared));
  const altoPared = anchoBaldosa * SALA.alturaPared;
  const altoTotal = baldosas * anchoBaldosa * PROYECCION.y * 2 + altoPared;
  return {
    baldosas,
    anchoBaldosa,
    altoPared,
    origenX: ancho / 2,
    origenY: (alto - altoTotal) / 2 + altoPared,
  };
}

// Mundo (baldosas) a pantalla (píxeles); z es la altura en unidades de baldosa
export function proyectar(x, y, { anchoBaldosa, origenX, origenY }, z = 0) {
  return {
    x: origenX + (x - y) * anchoBaldosa * PROYECCION.x,
    y: origenY + (x + y) * anchoBaldosa * PROYECCION.y - z * anchoBaldosa * ESCALA_ALTURA,
  };
}

function trazar(ctx, puntos) {
  ctx.beginPath();
  puntos.forEach(({ x, y }, indice) => (indice === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
}

function poligono(ctx, puntos, relleno, borde) {
  trazar(ctx, puntos);
  ctx.closePath();
  ctx.fillStyle = relleno;
  ctx.fill();
  if (borde) {
    ctx.strokeStyle = borde;
    ctx.stroke();
  }
}

function linea(ctx, desde, hasta, color, grosor) {
  trazar(ctx, [desde, hasta]);
  ctx.lineWidth = grosor;
  ctx.strokeStyle = color;
  ctx.stroke();
}

// Pared con zócalo en la base y una línea de luz en el borde superior; (inicio, fin) son los extremos en el suelo
function dibujarPared(ctx, inicio, fin, color, medidas) {
  const { altoPared, anchoBaldosa } = medidas;
  const subir = (punto, alto) => ({ x: punto.x, y: punto.y - alto });
  const altoZocalo = anchoBaldosa * SALA.alturaZocalo;
  poligono(ctx, [inicio, fin, subir(fin, altoPared), subir(inicio, altoPared)], color);
  poligono(ctx, [inicio, fin, subir(fin, altoZocalo), subir(inicio, altoZocalo)], COLORES.zocalo);
  linea(ctx, subir(inicio, altoPared), subir(fin, altoPared), COLORES.luzPared, Math.max(SALA.grosorLuzMinimo, anchoBaldosa * SALA.grosorLuz));
}

// Vetas de una baldosa: líneas finas a lo largo de la baldosa con posición y largo que dependen de sus coordenadas
function dibujarVetas(ctx, x, y, medidas) {
  const { semilla: pesos, desvioTransversal } = VETAS;
  ctx.lineWidth = GROSOR_LINEA;
  ctx.strokeStyle = COLORES.vetas;
  for (let veta = 0; veta < SALA.vetasPorBaldosa; veta++) {
    const semilla = (x * pesos.x + y * pesos.y + veta * pesos.veta) % pesos.modulo;
    const desvio = (semilla % desvioTransversal.modulo) / desvioTransversal.divisor;
    const transversal = VETAS.margenTransversal + (veta + desvio) * (VETAS.anchoTransversal / SALA.vetasPorBaldosa);
    const inicio = VETAS.margenInicio + (semilla % VETAS.moduloInicio) / pesos.modulo;
    const fin = VETAS.limiteFin - (semilla % VETAS.moduloFin) / pesos.modulo;
    trazar(ctx, [proyectar(x + inicio, y + transversal, medidas), proyectar(x + fin, y + transversal, medidas)]);
    ctx.stroke();
  }
}

export function dibujarSala(ctx, medidas) {
  const { baldosas } = medidas;
  const punto = (x, y) => proyectar(x, y, medidas);

  dibujarPared(ctx, punto(0, baldosas), punto(0, 0), COLORES.paredIzquierda, medidas);
  dibujarPared(ctx, punto(0, 0), punto(baldosas, 0), COLORES.paredDerecha, medidas);

  // Baldosas de madera alternas con vetas
  ctx.lineWidth = GROSOR_LINEA;
  for (let x = 0; x < baldosas; x++) {
    for (let y = 0; y < baldosas; y++) {
      const color = (x + y) % 2 === 0 ? COLORES.maderaClara : COLORES.maderaOscura;
      poligono(ctx, [punto(x, y), punto(x + 1, y), punto(x + 1, y + 1), punto(x, y + 1)], color, COLORES.juntas);
      dibujarVetas(ctx, x, y, medidas);
    }
  }
}

// Caja isométrica: centro (x, y) en el suelo, base a altura z; solo se ven arriba y las dos caras frontales
function dibujarCaja(ctx, { x, y, z, ancho, fondo, alto }, medidas, tonos) {
  const mitadAncho = ancho / 2;
  const mitadFondo = fondo / 2;
  const punto = (px, py, pz) => proyectar(px, py, medidas, pz);
  const arriba = z + alto;

  ctx.lineWidth = GROSOR_LINEA;
  poligono(ctx, [punto(x - mitadAncho, y + mitadFondo, z), punto(x + mitadAncho, y + mitadFondo, z), punto(x + mitadAncho, y + mitadFondo, arriba), punto(x - mitadAncho, y + mitadFondo, arriba)], tonos.base, COLORES.contornoBloque);
  poligono(ctx, [punto(x + mitadAncho, y - mitadFondo, z), punto(x + mitadAncho, y + mitadFondo, z), punto(x + mitadAncho, y + mitadFondo, arriba), punto(x + mitadAncho, y - mitadFondo, arriba)], tonos.sombra, COLORES.contornoBloque);
  poligono(ctx, [punto(x - mitadAncho, y - mitadFondo, arriba), punto(x + mitadAncho, y - mitadFondo, arriba), punto(x + mitadAncho, y + mitadFondo, arriba), punto(x - mitadAncho, y + mitadFondo, arriba)], tonos.luz, COLORES.contornoBloque);
}

// bloque: { x, y (esquina), ancho, fondo, alto }
export function dibujarBloque(ctx, bloque, medidas) {
  const caja = { x: bloque.x + bloque.ancho / 2, y: bloque.y + bloque.fondo / 2, z: 0, ancho: bloque.ancho, fondo: bloque.fondo, alto: bloque.alto };
  dibujarCaja(ctx, caja, medidas, COLORES.tonosBloque);
}

// Sombra y aro de color en el suelo bajo el personaje; más pequeña cuanto más alto está
function dibujarAro(ctx, personaje, medidas) {
  const { anchoBaldosa } = medidas;
  const suelo = proyectar(personaje.x, personaje.y, medidas, personaje.suelo);
  const encogida = Math.max(ARO.escalaMinima, 1 - Math.max(0, personaje.z - personaje.suelo) * ARO.encogimientoPorAltura);
  const color = personaje.conectado === false ? COLORES.desconectado : personaje.color;

  ctx.beginPath();
  ctx.ellipse(suelo.x, suelo.y, anchoBaldosa * ARO.radioX * encogida, anchoBaldosa * ARO.radioY * encogida, 0, 0, Math.PI * 2);
  ctx.fillStyle = COLORES.sombra;
  ctx.fill();
  ctx.lineWidth = anchoBaldosa * ARO.grosor * encogida;
  ctx.strokeStyle = color;
  ctx.stroke();
}

// Nombre sobre la cabeza, en la fuente de píxeles y con el color del jugador
function dibujarNombre(ctx, personaje, medidas) {
  const { anchoBaldosa } = medidas;
  const pies = proyectar(personaje.x, personaje.y, medidas, personaje.z);
  const yTexto = pies.y - alturaNombre(anchoBaldosa);
  ctx.font = `700 ${Math.max(NOMBRE.fuenteMinima, anchoBaldosa * NOMBRE.fuenteRelativa)}px ${FUENTE_PIXEL}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(NOMBRE.contornoMinimo, anchoBaldosa * NOMBRE.contornoRelativo);
  ctx.strokeStyle = COLORES.contornoTexto;
  ctx.strokeText(personaje.nombre, pies.x, yTexto);
  ctx.fillStyle = personaje.conectado === false ? COLORES.desconectado : personaje.color;
  ctx.fillText(personaje.nombre, pies.x, yTexto);
}

// jugador: { x, y, z, suelo, nombre, color, conectado, aspecto, opciones, mirarIzquierda, deEspaldas, animacion, tiempo, movimientoReducido }
export function dibujarJugador(ctx, jugador, medidas) {
  const pies = proyectar(jugador.x, jugador.y, medidas, jugador.z);

  ctx.save();
  if (jugador.conectado === false) ctx.globalAlpha = OPACIDAD_DESCONECTADO;
  dibujarAro(ctx, jugador, medidas);
  dibujarPersonaje(ctx, {
    x: pies.x,
    y: pies.y,
    escala: medidas.anchoBaldosa,
    aspecto: jugador.aspecto,
    opciones: jugador.opciones,
    mirarIzquierda: jugador.mirarIzquierda,
    deEspaldas: jugador.deEspaldas,
    animacion: jugador.animacion,
    movimientoReducido: jugador.movimientoReducido,
    tiempo: jugador.tiempo,
  });
  dibujarNombre(ctx, jugador, medidas);
  ctx.restore();
}
