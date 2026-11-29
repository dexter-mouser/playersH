import { leerHex } from '/nucleo/servicios/personaje/colores.js';

// Clasifica los píxeles de un fotograma (piel, pelo, camiseta, pantalón, zapatos) y los recolorea conservando el sombreado
// `oscuro` es una marca provisional mientras se decide si un gris oscuro es pelo, camiseta o pantalón
export const CLASE = { fondo: 0, otro: 1, piel: 2, pelo: 3, camisa: 4, pantalon: 5, zapatos: 6, oscuro: 7 };

// Clases que se recolorean y clave de su color en la paleta
const CLASES_COLOR = [
  [CLASE.piel, 'piel'],
  [CLASE.pelo, 'pelo'],
  [CLASE.camisa, 'camisa'],
  [CLASE.pantalon, 'pantalon'],
  [CLASE.zapatos, 'zapatos'],
];

// Umbrales de clasificación (colores de la hoja)
const NEUTRO_MAXIMO = 14; // diferencia máxima entre canales para contar como gris
const PIEL = { rojoMinimo: 140, rojoMenosAzul: 50 };
const OSCURO_MAXIMO = 110; // por debajo, un píxel no piel es pelo, camiseta o contorno
const ALTO_CABEZA = 50; // píxeles de la hoja desde lo alto del pelo hasta donde ya no hay pelo
const ZAPATOS_MINIMO = 226; // por encima, un gris es zapato
const ESPESOR_RELLENO = 3; // distancia al borde de la zona oscura para considerar relleno y no contorno
// soloZapatosDesde: en la franja inferior, cualquier gris (incluidas las sombras del zapato) es zapato
const ZONA = { pantalonDesde: 0.45, sombraPantalonDesde: 0.6, zapatosDesde: 0.6, soloZapatosDesde: 0.9 };

// Rango de luminancia de cada clase que se mapea a sombra, base y luz
const PERCENTIL = { sombra: 0.04, luz: 0.98 };
const CONTRASTE_SOMBRA = 0.9;
const FACTOR_MINIMO = 0.45;
const MUESTRAS_MINIMAS = 40; // píxeles de una clase en un fotograma para medir su propio rango
const CLARIDAD_OSCURO = 0.25; // cuánto se aclara el máximo en colores de referencia oscura
const CLARIDAD_CLARO = 0.5;
const REFERENCIA_OSCURA = 100;

const luminancia = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

// Distancia (en píxeles, en diagonal también) de cada píxel verdadero de `mascara` al más cercano que es falso
function distanciaAlBorde(mascara, ancho, alto) {
  const infinito = ancho + alto;
  const distancia = new Uint16Array(mascara.length);
  const leer = (x, y) => (x < 0 || y < 0 || x >= ancho || y >= alto ? 0 : distancia[y * ancho + x]);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const indice = y * ancho + x;
      distancia[indice] = mascara[indice] ? Math.min(infinito, 1 + Math.min(leer(x - 1, y), leer(x, y - 1), leer(x - 1, y - 1), leer(x + 1, y - 1))) : 0;
    }
  }
  for (let y = alto - 1; y >= 0; y--) {
    for (let x = ancho - 1; x >= 0; x--) {
      const indice = y * ancho + x;
      if (!mascara[indice]) continue;
      const vecinos = Math.min(leer(x + 1, y), leer(x, y + 1), leer(x + 1, y + 1), leer(x - 1, y + 1));
      distancia[indice] = Math.min(distancia[indice], 1 + vecinos);
    }
  }
  return distancia;
}

// Grupos conexos (4 vecinos) de píxeles con mascara verdadera: devuelve la lista de píxeles de cada grupo
function agrupar(mascara, ancho, alto) {
  const visitado = new Uint8Array(mascara.length);
  const grupos = [];
  for (let inicio = 0; inicio < mascara.length; inicio++) {
    if (!mascara[inicio] || visitado[inicio]) continue;
    const grupo = [inicio];
    visitado[inicio] = 1;
    for (let cursor = 0; cursor < grupo.length; cursor++) {
      const x = grupo[cursor] % ancho;
      const y = (grupo[cursor] - x) / ancho;
      [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(([vx, vy]) => {
        if (vx < 0 || vy < 0 || vx >= ancho || vy >= alto) return;
        const vecino = vy * ancho + vx;
        if (mascara[vecino] && !visitado[vecino]) {
          visitado[vecino] = 1;
          grupo.push(vecino);
        }
      });
    }
    grupos.push(grupo);
  }
  return grupos;
}

// Clase de color de un píxel opaco; fila es la posición vertical relativa (0 arriba, 1 abajo)
function clasificarPixel(r, g, b, fila) {
  const luz = luminancia(r, g, b);
  const esNeutro = Math.max(r, g, b) - Math.min(r, g, b) < NEUTRO_MAXIMO;
  if (r > PIEL.rojoMinimo && r - b > PIEL.rojoMenosAzul) return CLASE.piel;
  if (luz < OSCURO_MAXIMO) return CLASE.oscuro;
  if (!esNeutro) return CLASE.otro;
  if (fila >= ZONA.soloZapatosDesde) return CLASE.zapatos;
  if (luz >= ZAPATOS_MINIMO) return fila >= ZONA.zapatosDesde ? CLASE.zapatos : CLASE.otro;
  return fila >= ZONA.pantalonDesde ? CLASE.pantalon : CLASE.otro;
}

// Píxeles oscuros: solo el relleno grueso cuenta. Lo que cae en la altura de la cabeza (desde el punto más alto del
// relleno) es pelo. El resto es gris: el grupo más grande es la camiseta (con sus mangas, si están en la parte alta) y
// los demás, en la parte baja, el pantalón en sombra. Las líneas finas son contorno, ojos y detalles, y se conservan
// (también el recuadro oscuro del logo)
function resolverOscuros(clases, ancho, alto) {
  const esOscuro = clases.map((clase) => (clase === CLASE.oscuro ? 1 : 0));
  const grosor = distanciaAlBorde(esOscuro, ancho, alto);
  const esRelleno = (indice) => esOscuro[indice] && grosor[indice] >= ESPESOR_RELLENO;
  const cima = Math.min(alto, ...clases.map((_, indice) => (esRelleno(indice) ? Math.floor(indice / ancho) : alto)));
  const resto = new Uint8Array(clases.length);
  clases.forEach((clase, indice) => {
    if (clase !== CLASE.oscuro) return;
    clases[indice] = CLASE.otro;
    if (!esRelleno(indice)) return;
    if (Math.floor(indice / ancho) - cima < ALTO_CABEZA) clases[indice] = CLASE.pelo;
    else resto[indice] = 1;
  });
  const grupos = agrupar(resto, ancho, alto);
  const mayor = grupos.reduce((elegido, grupo) => (grupo.length > (elegido?.length ?? 0) ? grupo : elegido), null);
  grupos.forEach((grupo) => {
    const filaMedia = grupo.reduce((suma, indice) => suma + Math.floor(indice / ancho), 0) / grupo.length / alto;
    const clase = grupo === mayor || filaMedia < ZONA.sombraPantalonDesde ? CLASE.camisa : CLASE.pantalon;
    grupo.forEach((indice) => (clases[indice] = clase));
  });
}

// Limpieza de la clasificación: la hoja es un WebP con pérdida y deja píxeles sueltos mal clasificados,
// que al recolorear se ven como manchas
const LIMPIEZA = {
  pasadas: 2,
  vecinosParaCambiar: 5, // de los 8 vecinos, cuántos deben ser de otra clase para adoptarla
  contornoMaximo: 60, // los «otro» más oscuros que esto son contorno y no se tocan
  isloteMaximo: 14, // grupos de una clase con menos píxeles se funden con la clase que los rodea
};
const ES_COLOR = new Set(CLASES_COLOR.map(([clase]) => clase));

// Clase más repetida entre los 8 vecinos opacos (sin contar el fondo) y cuántas veces aparece
function claseVecina(clases, ancho, alto, x, y) {
  const cuenta = new Map();
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const vx = x + dx;
      const vy = y + dy;
      if ((dx === 0 && dy === 0) || vx < 0 || vy < 0 || vx >= ancho || vy >= alto) continue;
      const clase = clases[vy * ancho + vx];
      if (clase !== CLASE.fondo) cuenta.set(clase, (cuenta.get(clase) ?? 0) + 1);
    }
  }
  let mejor = null;
  let veces = 0;
  cuenta.forEach((total, clase) => {
    if (total > veces) [mejor, veces] = [clase, total];
  });
  return { clase: mejor, veces };
}

// Un píxel sale de su clase si casi todos sus vecinos son de una misma clase de color distinta
function filtrarPorVecinos(clases, luz, ancho, alto) {
  const copia = Uint8Array.from(clases);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const indice = y * ancho + x;
      const actual = copia[indice];
      if (actual === CLASE.fondo || (actual === CLASE.otro && luz[indice] < LIMPIEZA.contornoMaximo)) continue;
      const { clase, veces } = claseVecina(copia, ancho, alto, x, y);
      if (clase !== actual && ES_COLOR.has(clase) && veces >= LIMPIEZA.vecinosParaCambiar) clases[indice] = clase;
    }
  }
}

// Islotes pequeños de una clase de color: toman la clase que más aparece alrededor
function fundirIslotes(clases, ancho, alto) {
  ES_COLOR.forEach((claseIslote) => {
    const mascara = clases.map((clase) => (clase === claseIslote ? 1 : 0));
    agrupar(mascara, ancho, alto)
      .filter((grupo) => grupo.length < LIMPIEZA.isloteMaximo)
      .forEach((grupo) => {
        const alrededor = new Map();
        grupo.forEach((indice) => {
          const { clase } = claseVecina(clases, ancho, alto, indice % ancho, Math.floor(indice / ancho));
          if (clase !== null && clase !== claseIslote) alrededor.set(clase, (alrededor.get(clase) ?? 0) + 1);
        });
        const destino = [...alrededor.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
        if (destino !== undefined && ES_COLOR.has(destino)) grupo.forEach((indice) => (clases[indice] = destino));
      });
  });
}

// Devuelve { clases, luz } por píxel de un fotograma recortado (alfa 0 = fondo)
export function clasificar({ ancho, alto, datos }) {
  const clases = new Uint8Array(ancho * alto);
  const luz = new Uint8Array(ancho * alto);
  for (let indice = 0; indice < clases.length; indice++) {
    const [r, g, b, a] = [datos[indice * 4], datos[indice * 4 + 1], datos[indice * 4 + 2], datos[indice * 4 + 3]];
    luz[indice] = luminancia(r, g, b);
    if (a === 0) continue;
    clases[indice] = clasificarPixel(r, g, b, Math.floor(indice / ancho) / alto);
  }
  resolverOscuros(clases, ancho, alto);
  for (let pasada = 0; pasada < LIMPIEZA.pasadas; pasada++) filtrarPorVecinos(clases, luz, ancho, alto);
  fundirIslotes(clases, ancho, alto);
  return { clases, luz };
}

// Sombra, referencia (mediana) y luz de la luminancia de cada clase en los fotogramas dados; las clases con pocas
// muestras toman el rango de `respaldo`
export function medirRangos(fotogramas, respaldo) {
  const muestras = new Map(CLASES_COLOR.map(([clase]) => [clase, []]));
  fotogramas.forEach(({ clases, luz }) => {
    clases.forEach((clase, indice) => muestras.get(clase)?.push(luz[indice]));
  });
  const rangos = new Map();
  muestras.forEach((valores, clase) => {
    if (respaldo && valores.length < MUESTRAS_MINIMAS) {
      rangos.set(clase, respaldo.get(clase));
      return;
    }
    valores.sort((a, b) => a - b);
    const en = (fraccion) => valores[Math.min(valores.length - 1, Math.floor(valores.length * fraccion))] ?? 128;
    rangos.set(clase, { sombra: en(PERCENTIL.sombra), referencia: en(0.5), luz: en(PERCENTIL.luz) });
  });
  return rangos;
}

// Color de un píxel: por debajo de la referencia oscurece el color base; por encima lo aclara hacia el blanco
function sombrearCanal(canal, luz, { sombra, referencia, luz: maximo }) {
  if (luz <= referencia) {
    const profundidad = referencia > sombra ? (referencia - luz) / (referencia - sombra) : 0;
    return canal * (1 - Math.min(1, profundidad) * (1 - FACTOR_MINIMO) * CONTRASTE_SOMBRA);
  }
  const claridad = maximo > referencia ? Math.min(1, (luz - referencia) / (maximo - referencia)) : 0;
  return canal + (255 - canal) * claridad * (referencia < REFERENCIA_OSCURA ? CLARIDAD_OSCURO : CLARIDAD_CLARO);
}

// Imagen RGBA del fotograma con los colores de la paleta ({ piel, pelo, camisa, pantalon, zapatos } en hex)
export function recolorear(fotograma, paleta) {
  const { ancho, alto, datos, clases, luz, rangos } = fotograma;
  const salida = new ImageData(ancho, alto);
  const colores = new Map(CLASES_COLOR.map(([clase, clave]) => [clase, leerHex(paleta[clave])]));
  for (let indice = 0; indice < clases.length; indice++) {
    const origen = indice * 4;
    const base = colores.get(clases[indice]);
    salida.data[origen + 3] = datos[origen + 3];
    for (let canal = 0; canal < 3; canal++) {
      salida.data[origen + canal] = base ? sombrearCanal(base[canal], luz[indice], rangos.get(clases[indice])) : datos[origen + canal];
    }
  }
  return salida;
}
