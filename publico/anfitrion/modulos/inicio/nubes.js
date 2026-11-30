const ESPACIO_SVG = 'http://www.w3.org/2000/svg';

// Nubes de píxeles: X es nube clara, o su sombra; cada letra es un píxel
const NUBES = [
  ['....XXXX......', '..XXXXXXXXX...', 'XXXXXXXXXXXXXX', 'oooooooooooooo'],
  ['..XXX.....', 'XXXXXXX.XX', 'XXXXXXXXXX', 'oooooooooo'],
  ['...XXXXX....', '.XXXXXXXXXX.', 'XXXXXXXXXXXX', 'oooooooooooo'],
  ['..XXXX.....', 'XXXXXXXXX..', 'XXXXXXXXXXX', 'ooooooooooo'],
];

// Edificios lejanos: [x, ancho, alto] en una caja de 160 × 40 píxeles
const EDIFICIOS = [
  [0, 10, 18], [10, 8, 26], [18, 12, 14], [30, 9, 30], [39, 11, 20], [50, 8, 34], [58, 14, 22],
  [72, 9, 28], [81, 12, 16], [93, 8, 32], [101, 13, 24], [114, 9, 18], [123, 11, 30], [134, 8, 22], [142, 18, 26],
];
const ANTENAS = [[14, 4], [43, 3], [61, 3], [97, 5], [127, 4]];

function crearSvg(ancho, alto, clase) {
  const svg = document.createElementNS(ESPACIO_SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
  svg.setAttribute('class', clase);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('shape-rendering', 'crispEdges');
  return svg;
}

function crearRectangulo(x, y, ancho, alto, clase) {
  const rect = document.createElementNS(ESPACIO_SVG, 'rect');
  rect.setAttribute('x', String(x));
  rect.setAttribute('y', String(y));
  rect.setAttribute('width', String(ancho));
  rect.setAttribute('height', String(alto));
  rect.setAttribute('class', clase);
  return rect;
}

// Una nube: filas contiguas del mismo tipo se unen en un solo rectángulo
export function crearNube(indice, clase) {
  const filas = NUBES[indice % NUBES.length];
  const svg = crearSvg(filas[0].length, filas.length, clase);
  filas.forEach((fila, y) => {
    for (const tramo of fila.matchAll(/X+|o+/g)) {
      svg.append(crearRectangulo(tramo.index, y, tramo[0].length, 1, tramo[0][0] === 'X' ? 'nube__luz' : 'nube__sombra'));
    }
  });
  return svg;
}

// Silueta plana de edificios lejanos
// Lienzo SVG de la silueta (unidades del viewBox)
const SILUETA = { ancho: 160, alto: 40 };

export function crearEdificios(clase) {
  const { ancho: anchoSilueta, alto } = SILUETA;
  const svg = crearSvg(anchoSilueta, alto, clase);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  EDIFICIOS.forEach(([x, ancho, altura]) => svg.append(crearRectangulo(x, alto - altura, ancho, altura, 'edificio')));
  ANTENAS.forEach(([x, altura]) => {
    const base = EDIFICIOS.find(([inicio, ancho]) => x >= inicio && x < inicio + ancho);
    svg.append(crearRectangulo(x, alto - base[2] - altura, 1, altura, 'edificio'));
  });
  return svg;
}

export const CANTIDAD_NUBES = NUBES.length;
