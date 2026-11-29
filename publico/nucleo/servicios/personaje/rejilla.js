// Reducción a la rejilla de píxel real: la hoja es una ilustración reescalada (con bordes suaves y ruido del WebP),
// así que cada celda de lado × lado píxeles se convierte en un único píxel lógico con el color más repetido

const NIVELES = 16; // cuantización por canal para agrupar colores casi iguales
const PASO = 256 / NIVELES;
const OPACIDAD_MINIMA = 0.5; // fracción de píxeles opacos en la celda para que el píxel lógico sea opaco

const claveColor = (r, g, b) => (Math.floor(r / PASO) * NIVELES + Math.floor(g / PASO)) * NIVELES + Math.floor(b / PASO);

// Color dominante de una celda: el grupo de color más numeroso y la media de sus píxeles
function colorDominante(datos, indices) {
  const grupos = new Map();
  for (const indice of indices) {
    const origen = indice * 4;
    const clave = claveColor(datos[origen], datos[origen + 1], datos[origen + 2]);
    const grupo = grupos.get(clave) ?? { total: 0, r: 0, g: 0, b: 0 };
    grupo.total += 1;
    grupo.r += datos[origen];
    grupo.g += datos[origen + 1];
    grupo.b += datos[origen + 2];
    grupos.set(clave, grupo);
  }
  let mayor = null;
  grupos.forEach((grupo) => {
    if (!mayor || grupo.total > mayor.total) mayor = grupo;
  });
  return [mayor.r / mayor.total, mayor.g / mayor.total, mayor.b / mayor.total];
}

// Índices de los píxeles opacos de la celda (cx, cy)
function pixelesOpacos({ ancho, alto, datos }, cx, cy, lado) {
  const indices = [];
  let total = 0;
  for (let y = cy * lado; y < Math.min(alto, (cy + 1) * lado); y++) {
    for (let x = cx * lado; x < Math.min(ancho, (cx + 1) * lado); x++) {
      total += 1;
      const indice = y * ancho + x;
      if (datos[indice * 4 + 3] > 0) indices.push(indice);
    }
  }
  return { indices, total };
}

// Devuelve el fotograma reducido { ancho, alto, datos } (alfa 0 o 255)
export function reducirARejilla(fotograma, lado) {
  const ancho = Math.ceil(fotograma.ancho / lado);
  const alto = Math.ceil(fotograma.alto / lado);
  const datos = new Uint8ClampedArray(ancho * alto * 4);
  for (let cy = 0; cy < alto; cy++) {
    for (let cx = 0; cx < ancho; cx++) {
      const { indices, total } = pixelesOpacos(fotograma, cx, cy, lado);
      if (indices.length < total * OPACIDAD_MINIMA) continue;
      const destino = (cy * ancho + cx) * 4;
      const [r, g, b] = colorDominante(fotograma.datos, indices);
      datos.set([r, g, b, 255], destino);
    }
  }
  return { ancho, alto, datos };
}

// Fila justo debajo del píxel opaco más bajo: los pies se apoyan ahí en todos los fotogramas
export function filaDeLosPies({ ancho, alto, datos }) {
  for (let y = alto - 1; y >= 0; y--) {
    for (let x = 0; x < ancho; x++) if (datos[(y * ancho + x) * 4 + 3] > 0) return y + 1;
  }
  return alto;
}

// Centro horizontal estable del cuerpo: mediana de las columnas opacas en la franja del torso
const FRANJA_TORSO = { desde: 0.28, hasta: 0.55 };

export function centroDelTorso({ ancho, alto, datos }) {
  const columnas = [];
  const desde = Math.floor(alto * FRANJA_TORSO.desde);
  const hasta = Math.ceil(alto * FRANJA_TORSO.hasta);
  for (let y = desde; y < hasta; y++) {
    for (let x = 0; x < ancho; x++) if (datos[(y * ancho + x) * 4 + 3] > 0) columnas.push(x);
  }
  if (columnas.length === 0) return ancho / 2;
  columnas.sort((a, b) => a - b);
  return columnas[Math.floor(columnas.length / 2)] + 0.5;
}
