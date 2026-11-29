const ESPACIO_SVG = 'http://www.w3.org/2000/svg';

// Colores del dibujo de la baldosa (madera cálida en dos tonos y cantos)
const MADERA_CLARA = '#c98f56';
const MADERA_OSCURA = '#a8703e';
const CANTO_IZQUIERDO = '#7a4d27';
const CANTO_DERECHO = '#603a1c';
const CONTORNO = '#08090b';

// Medidas de la baldosa isométrica: mitad de ancho, mitad de alto, origen y grosor
const MEDIO_ANCHO = 32;
const MEDIO_ALTO = 16;
const ORIGEN_X = 80;
const ORIGEN_Y = 8;
const GROSOR = 12;
const CELDAS = 2;

function crearPoligono(puntos, relleno) {
  const poligono = document.createElementNS(ESPACIO_SVG, 'polygon');
  poligono.setAttribute('points', puntos.map(([x, y]) => `${x},${y}`).join(' '));
  poligono.setAttribute('fill', relleno);
  poligono.setAttribute('stroke', CONTORNO);
  poligono.setAttribute('stroke-width', '2');
  poligono.setAttribute('stroke-linejoin', 'miter');
  return poligono;
}

// Punto de pantalla de la esquina (i, j) de la rejilla
function esquina(i, j) {
  return [ORIGEN_X + MEDIO_ANCHO * (i - j), ORIGEN_Y + MEDIO_ALTO * (i + j)];
}

// Dibuja un parche de suelo de madera en isométrico, con tablas alternas
export function crearLogoBaldosa(descripcion) {
  const svg = document.createElementNS(ESPACIO_SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 160 96');
  svg.setAttribute('class', 'inicio__logo');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', descripcion);

  const [izqX, izqY] = esquina(0, CELDAS);
  const [abajoX, abajoY] = esquina(CELDAS, CELDAS);
  const [derX, derY] = esquina(CELDAS, 0);
  svg.append(
    crearPoligono([[izqX, izqY], [abajoX, abajoY], [abajoX, abajoY + GROSOR], [izqX, izqY + GROSOR]], CANTO_IZQUIERDO),
    crearPoligono([[abajoX, abajoY], [derX, derY], [derX, derY + GROSOR], [abajoX, abajoY + GROSOR]], CANTO_DERECHO),
  );
  for (let i = 0; i < CELDAS; i += 1) {
    for (let j = 0; j < CELDAS; j += 1) {
      const color = (i + j) % 2 === 0 ? MADERA_CLARA : MADERA_OSCURA;
      svg.append(crearPoligono([esquina(i, j), esquina(i + 1, j), esquina(i + 1, j + 1), esquina(i, j + 1)], color));
    }
  }
  return svg;
}
