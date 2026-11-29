// Dibujo isométrico en Canvas 2D: suelo, paredes, bloques y personajes como muñecos grises de bloques
import { poseGesto } from '/anfitrion/modulos/mundo/gestos.js';
import { MUNECO, ARO } from '/anfitrion/modulos/mundo/medidas.js';

const COLORES = {
  suelo: '#3a3a3a',
  bordeSuelo: '#555',
  paredIzquierda: '#262626',
  paredDerecha: '#303030',
  sombra: 'rgba(0, 0, 0, 0.45)',
  borde: '#4a4a4a',
  // Tonos del muñeco: cara de arriba, cara izquierda y cara derecha
  tonos: { arriba: '#d6d6d6', izquierda: '#a9a9a9', derecha: '#878787' },
  // Tonos de los bloques de la sala, más oscuros que el muñeco
  tonosBloque: { arriba: '#8c8c8c', izquierda: '#686868', derecha: '#505050' },
  desconectado: '#8a8a8a',
};

const OPACIDAD_DESCONECTADO = 0.35;

// Altura en píxeles de una unidad vertical, relativa al ancho de baldosa
const ESCALA_ALTURA = 0.75;

// Medidas para que la sala quepa centrada en el lienzo
export function calcularMedidas(ancho, alto, baldosas) {
  const anchoBaldosa = Math.min((ancho * 0.9) / baldosas, (alto * 0.8) / (baldosas / 2 + 1.6));
  const altoPared = anchoBaldosa * 1.6;
  const altoTotal = (baldosas * anchoBaldosa) / 2 + altoPared;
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
    x: origenX + ((x - y) * anchoBaldosa) / 2,
    y: origenY + ((x + y) * anchoBaldosa) / 4 - z * anchoBaldosa * ESCALA_ALTURA,
  };
}

function poligono(ctx, puntos, relleno, borde) {
  ctx.beginPath();
  puntos.forEach(({ x, y }, indice) => (indice === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = relleno;
  ctx.fill();
  if (borde) {
    ctx.strokeStyle = borde;
    ctx.stroke();
  }
}

export function dibujarSala(ctx, medidas) {
  const { baldosas, altoPared } = medidas;
  const p = (x, y) => proyectar(x, y, medidas);
  const subir = ({ x, y }) => ({ x, y: y - altoPared });

  // Paredes del fondo
  poligono(ctx, [p(0, baldosas), p(0, 0), subir(p(0, 0)), subir(p(0, baldosas))], COLORES.paredIzquierda);
  poligono(ctx, [p(0, 0), p(baldosas, 0), subir(p(baldosas, 0)), subir(p(0, 0))], COLORES.paredDerecha);

  // Baldosas
  ctx.lineWidth = 1;
  for (let x = 0; x < baldosas; x++) {
    for (let y = 0; y < baldosas; y++) {
      poligono(ctx, [p(x, y), p(x + 1, y), p(x + 1, y + 1), p(x, y + 1)], COLORES.suelo, COLORES.bordeSuelo);
    }
  }
}

// Caja isométrica: centro (x, y) en el suelo, base a altura z; solo se ven arriba y las dos caras frontales
function dibujarCaja(ctx, { x, y, z, ancho, fondo, alto }, medidas, tonos = COLORES.tonos) {
  const a = ancho / 2;
  const f = fondo / 2;
  const p = (px, py, pz) => proyectar(px, py, medidas, pz);
  const arriba = z + alto;

  ctx.lineWidth = 1;
  poligono(ctx, [p(x - a, y + f, z), p(x + a, y + f, z), p(x + a, y + f, arriba), p(x - a, y + f, arriba)], tonos.izquierda, COLORES.borde);
  poligono(ctx, [p(x + a, y - f, z), p(x + a, y + f, z), p(x + a, y + f, arriba), p(x + a, y - f, arriba)], tonos.derecha, COLORES.borde);
  poligono(ctx, [p(x - a, y - f, arriba), p(x + a, y - f, arriba), p(x + a, y + f, arriba), p(x - a, y + f, arriba)], tonos.arriba, COLORES.borde);
}

// bloque: { x, y (esquina), ancho, fondo, alto }
export function dibujarBloque(ctx, bloque, medidas) {
  const caja = { x: bloque.x + bloque.ancho / 2, y: bloque.y + bloque.fondo / 2, z: 0, ancho: bloque.ancho, fondo: bloque.fondo, alto: bloque.alto };
  dibujarCaja(ctx, caja, medidas, COLORES.tonosBloque);
}

// Caja de una parte del muñeco centrada en (x, y)
const parte = (medida, x, y, z) => ({ x, y, z, ancho: medida.lado, fondo: medida.lado, alto: medida.alto });

// Piezas del muñeco relativas a sus pies; el balanceo mueve piernas y brazos al caminar y la pose, los gestos
function piezasMuneco(x, y, balanceo, pose) {
  const { separacionPiernas: lado, separacionBrazos: brazo, piernas, brazos, torso, cabeza } = MUNECO;
  const [izquierdo, derecho] = pose.brazos;
  return [
    parte(piernas, x - lado + balanceo, y + lado + balanceo, piernas.z),
    parte(piernas, x + lado - balanceo, y - lado - balanceo, piernas.z),
    parte(brazos, x - brazo - balanceo - izquierdo.lateral, y + brazo - balanceo + izquierdo.lateral, brazos.z + izquierdo.dz),
    parte(brazos, x + brazo + balanceo + derecho.lateral, y - brazo + balanceo - derecho.lateral, brazos.z + derecho.dz),
    parte(torso, x, y, torso.z),
    parte(cabeza, x, y, cabeza.z),
  ];
}

// Sombra y aro de color en el suelo bajo el personaje; más pequeña cuanto más alto está
function dibujarAro(ctx, personaje, medidas) {
  const s = medidas.anchoBaldosa;
  const suelo = proyectar(personaje.x, personaje.y, medidas, personaje.suelo);
  const escala = Math.max(ARO.escalaMinima, 1 - Math.max(0, personaje.z - personaje.suelo) * ARO.encogimientoPorAltura);
  const color = personaje.conectado === false ? COLORES.desconectado : personaje.color;

  ctx.beginPath();
  ctx.ellipse(suelo.x, suelo.y, s * ARO.radioX * escala, s * ARO.radioY * escala, 0, 0, Math.PI * 2);
  ctx.fillStyle = COLORES.sombra;
  ctx.fill();
  ctx.lineWidth = s * ARO.grosor * escala;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function dibujarNombre(ctx, personaje, medidas) {
  const s = medidas.anchoBaldosa;
  const encima = proyectar(personaje.x, personaje.y, medidas, personaje.z + MUNECO.alturaNombre);
  ctx.font = `700 ${Math.max(12, s * 0.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = Math.max(3, s * 0.05);
  ctx.strokeStyle = '#000';
  ctx.strokeText(personaje.nombre, encima.x, encima.y);
  ctx.fillStyle = personaje.conectado === false ? COLORES.desconectado : personaje.color;
  ctx.fillText(personaje.nombre, encima.x, encima.y);
}

// personaje: { x, y, z, suelo, a, b, nombre, color, conectado, accion, fase, tiempo }
export function dibujarPersonaje(ctx, personaje, medidas) {
  const pose = poseGesto(personaje.accion, personaje.tiempo ?? 0, personaje.movimientoReducido);
  const balanceo = Math.sin(personaje.fase) * MUNECO.balanceoMaximo;
  const elevacion = personaje.z + pose.rebote;

  ctx.save();
  if (personaje.conectado === false) ctx.globalAlpha = OPACIDAD_DESCONECTADO;
  dibujarAro(ctx, personaje, medidas);

  // Cuerpo: de atrás hacia delante y de abajo arriba
  piezasMuneco(personaje.x, personaje.y, balanceo, pose)
    .map((pieza) => ({ ...pieza, z: pieza.z + elevacion }))
    .sort((p1, p2) => p1.x + p1.y - (p2.x + p2.y) || p1.z - p2.z)
    .forEach((pieza) => dibujarCaja(ctx, pieza, medidas));

  dibujarNombre(ctx, personaje, medidas);
  ctx.restore();
}
