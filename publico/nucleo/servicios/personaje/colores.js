// Colores del personaje: lectura de hex y sombreado a mano de tres tonos (luz, base, sombra)
const COLOR_RESPALDO = [128, 128, 128];
const LUZ_CALIDA = [255, 240, 208];
const SOMBRA_FRIA = [26, 14, 46];
const MEZCLA_LUZ = 0.28;
const MEZCLA_SOMBRA = 0.38;

export function leerHex(hex) {
  if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return COLOR_RESPALDO;
  return [1, 3, 5].map((inicio) => parseInt(hex.slice(inicio, inicio + 2), 16));
}

function mezclarRgb(color, destino, cantidad) {
  return color.map((canal, i) => Math.round(canal + (destino[i] - canal) * cantidad));
}

const aTexto = (rgb) => `rgb(${rgb.join(',')})`;

// Tres tonos desde un color base: la luz cae desde arriba a la izquierda
export function sombrear(hex) {
  const base = leerHex(hex);
  return {
    luz: aTexto(mezclarRgb(base, LUZ_CALIDA, MEZCLA_LUZ)),
    base: aTexto(base),
    sombra: aTexto(mezclarRgb(base, SOMBRA_FRIA, MEZCLA_SOMBRA)),
  };
}
