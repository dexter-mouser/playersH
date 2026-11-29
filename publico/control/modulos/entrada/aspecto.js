// Aspecto del personaje: valor inicial, validación y último aspecto guardado en este celular
const CLAVE = 'playersh:aspecto';

// Aspecto con todo en la primera opción
export function aspectoPorDefecto(partes) {
  return Object.fromEntries(partes.map(({ clave }) => [clave, 0]));
}

// Valida forma y rangos con las listas de opciones del servidor
export function esAspectoValido(aspecto, partes, opciones) {
  if (aspecto === null || typeof aspecto !== 'object') return false;
  return partes.every(({ clave, lista }) => {
    const indice = aspecto[clave];
    return Number.isInteger(indice) && indice >= 0 && indice < (opciones?.[lista]?.length ?? 0);
  });
}

// Aspecto guardado si es válido para estas opciones; si no, el de por defecto
export function aspectoInicial(partes, opciones) {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    // Un aspecto con partes antiguas (cuerpo, peinado…) se descarta entero
    const claves = new Set(partes.map(({ clave }) => clave));
    const esActual = guardado !== null && typeof guardado === 'object' && Object.keys(guardado).every((c) => claves.has(c));
    if (esActual && esAspectoValido(guardado, partes, opciones)) {
      return Object.fromEntries(partes.map(({ clave }) => [clave, guardado[clave]]));
    }
  } catch {
    // Sin almacenamiento o datos corruptos: se usa el de por defecto
  }
  return aspectoPorDefecto(partes);
}

export function guardarAspecto(aspecto, partes) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries(partes.map(({ clave }) => [clave, aspecto[clave]]))));
  } catch {
    // Sin almacenamiento: solo se pierde el valor inicial de la próxima vez
  }
}

// Siguiente o anterior índice de una lista, dando la vuelta en los extremos
export function desplazarIndice(indice, paso, longitud) {
  return (indice + paso + longitud) % longitud;
}
