// Joystick entre -1 y 1 con 2 decimales; botones como booleanos. Devuelve null si no es válido
function normalizarEje(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) return null;
  return Math.round(Math.max(-1, Math.min(1, valor)) * 100) / 100;
}

export function normalizarEntrada(datos) {
  if (!datos || typeof datos !== 'object') return null;
  const x = normalizarEje(datos.x);
  const y = normalizarEje(datos.y);
  if (x === null || y === null) return null;
  const origen = datos.botones && typeof datos.botones === 'object' ? datos.botones : {};
  const botones = { a: origen.a === true, b: origen.b === true, x: origen.x === true, y: origen.y === true };
  return { x, y, botones };
}
