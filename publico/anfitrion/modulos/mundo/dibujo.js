// Dibujo isométrico en Canvas 2D: suelo, paredes y personajes como muñecos grises de bloques (boceto)
const COLORES = {
  suelo: '#3a3a3a',
  bordeSuelo: '#555',
  paredIzquierda: '#262626',
  paredDerecha: '#303030',
  sombra: 'rgba(0, 0, 0, 0.45)',
  borde: '#4a4a4a',
  // Tonos del muñeco: cara de arriba, cara izquierda y cara derecha
  tonos: { arriba: '#d6d6d6', izquierda: '#a9a9a9', derecha: '#878787' },
};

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
function dibujarCaja(ctx, { x, y, z, ancho, fondo, alto }, medidas) {
  const a = ancho / 2;
  const f = fondo / 2;
  const p = (px, py, pz) => proyectar(px, py, medidas, pz);
  const arriba = z + alto;
  const { tonos } = COLORES;

  ctx.lineWidth = 1;
  poligono(ctx, [p(x - a, y + f, z), p(x + a, y + f, z), p(x + a, y + f, arriba), p(x - a, y + f, arriba)], tonos.izquierda, COLORES.borde);
  poligono(ctx, [p(x + a, y - f, z), p(x + a, y + f, z), p(x + a, y + f, arriba), p(x + a, y - f, arriba)], tonos.derecha, COLORES.borde);
  poligono(ctx, [p(x - a, y - f, arriba), p(x + a, y - f, arriba), p(x + a, y + f, arriba), p(x - a, y + f, arriba)], tonos.arriba, COLORES.borde);
}

// Piezas del muñeco relativas a sus pies; el balanceo mueve piernas y brazos al caminar
function piezasMuneco(x, y, balanceo) {
  const lado = 0.075; // separación lateral (eje x - y)
  return [
    { x: x - lado + balanceo, y: y + lado + balanceo, z: 0, ancho: 0.09, fondo: 0.09, alto: 0.34 },
    { x: x + lado - balanceo, y: y - lado - balanceo, z: 0, ancho: 0.09, fondo: 0.09, alto: 0.34 },
    { x: x - 0.17 - balanceo, y: y + 0.17 - balanceo, z: 0.36, ancho: 0.07, fondo: 0.07, alto: 0.3 },
    { x: x + 0.17 + balanceo, y: y - 0.17 + balanceo, z: 0.36, ancho: 0.07, fondo: 0.07, alto: 0.3 },
    { x, y, z: 0.34, ancho: 0.22, fondo: 0.22, alto: 0.36 },
    { x, y, z: 0.7, ancho: 0.3, fondo: 0.3, alto: 0.3 },
  ];
}

// personaje: { x, y, a, b, nombre, color, fase }
export function dibujarPersonaje(ctx, personaje, medidas) {
  const pies = proyectar(personaje.x, personaje.y, medidas);
  const s = medidas.anchoBaldosa;
  const pulsando = personaje.a || personaje.b;

  // Sombra y aro de color en el suelo
  ctx.beginPath();
  ctx.ellipse(pies.x, pies.y, s * 0.3, s * 0.15, 0, 0, Math.PI * 2);
  ctx.fillStyle = pulsando ? personaje.color : COLORES.sombra;
  ctx.globalAlpha = pulsando ? 0.45 : 1;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = s * 0.05;
  ctx.strokeStyle = personaje.color;
  ctx.stroke();

  // Cuerpo: de atrás hacia delante y de abajo arriba
  const balanceo = Math.sin(personaje.fase) * 0.05;
  piezasMuneco(personaje.x, personaje.y, balanceo)
    .sort((p1, p2) => p1.x + p1.y - (p2.x + p2.y) || p1.z - p2.z)
    .forEach((pieza) => dibujarCaja(ctx, pieza, medidas));

  // Nombre sobre la cabeza
  const encima = proyectar(personaje.x, personaje.y, medidas, 1.12);
  ctx.font = `700 ${Math.max(12, s * 0.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = Math.max(3, s * 0.05);
  ctx.strokeStyle = '#000';
  ctx.strokeText(personaje.nombre, encima.x, encima.y);
  ctx.fillStyle = personaje.color;
  ctx.fillText(personaje.nombre, encima.x, encima.y);
}
