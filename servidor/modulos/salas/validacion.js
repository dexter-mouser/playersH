// Validación de lo que llega desde los celulares; devuelve el valor limpio o null
export function normalizarCodigo(valor, config) {
  if (typeof valor !== 'string') return null;
  const { letrasCodigo, longitudCodigo } = config.sala;
  const codigo = valor.trim().toUpperCase();
  const patron = new RegExp(`^[${letrasCodigo}]{${longitudCodigo}}$`);
  return patron.test(codigo) ? codigo : null;
}

export function normalizarNombre(valor, config) {
  if (typeof valor !== 'string') return null;
  // Quita caracteres de control e invisibles y espacios repetidos
  const nombre = valor.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim();
  const longitud = [...nombre].length;
  return longitud >= 1 && longitud <= config.sala.longitudMaxNombre ? nombre : null;
}

export function esColorValido(valor, config) {
  return typeof valor === 'string' && config.colores.some((color) => color.id === valor);
}

// El token lo genera el servidor (UUID); aquí solo se comprueba que sea un texto corto
export function normalizarToken(valor) {
  return typeof valor === 'string' && valor.length >= 8 && valor.length <= 64 ? valor : null;
}

// Cada parte del aspecto es un índice de su lista en config.aspecto; lo inválido toma la primera opción
const PARTES_ASPECTO = {
  piel: 'tonosPiel',
  colorPelo: 'coloresPelo',
  colorCamisa: 'coloresCamisa',
  colorPantalon: 'coloresPantalon',
  colorZapatos: 'coloresZapatos',
};

export function normalizarAspecto(valor, config) {
  const datos = valor && typeof valor === 'object' ? valor : {};
  return Object.fromEntries(
    Object.entries(PARTES_ASPECTO).map(([parte, lista]) => {
      const indice = datos[parte];
      const esValido = Number.isInteger(indice) && indice >= 0 && indice < config.aspecto[lista].length;
      return [parte, esValido ? indice : 0];
    }),
  );
}
