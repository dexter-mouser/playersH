// Gestos, rueda de mensajes y flancos de botones (lógica pura)

export function crearEntradaReposo() {
  return { x: 0, y: 0, botones: { a: false, b: false, x: false, y: false } };
}

// Sector de la rueda según la dirección en pantalla (y negativa = arriba): 0 arriba, 1 derecha, 2 abajo, 3 izquierda
export function sectorDeRueda(x, y, umbral) {
  if (Math.hypot(x, y) < umbral) return -1;
  if (Math.abs(y) >= Math.abs(x)) return y < 0 ? 0 : 2;
  return x > 0 ? 1 : 3;
}

function descontar(valor, segundos) {
  return Math.max(0, valor - segundos);
}

// Rueda: abierta mientras X está pulsada; al soltar con sector elegido sale la burbuja
function actualizarRueda(jugador, ajustes) {
  const { entrada } = jugador;
  if (entrada.botones.x) {
    jugador.rueda = sectorDeRueda(entrada.x, entrada.y, ajustes.umbralRueda);
    return;
  }
  if (jugador.rueda !== null && jugador.rueda >= 0) {
    jugador.burbuja = jugador.rueda;
    jugador.segundosBurbuja = ajustes.segundosBurbuja;
  }
  jugador.rueda = null;
}

function actualizarGestos(jugador, segundos, ajustes) {
  const { botones } = jugador.entrada;
  if (botones.b && !jugador.botonesPrevios.b) jugador.segundosSaludo = ajustes.segundosSaludo;
  jugador.segundosSaludo = descontar(jugador.segundosSaludo, segundos);
  jugador.segundosBurbuja = descontar(jugador.segundosBurbuja, segundos);
  if (jugador.segundosBurbuja === 0) jugador.burbuja = null;
  if (botones.y) jugador.accion = 'bailar';
  else jugador.accion = jugador.segundosSaludo > 0 ? 'saludar' : null;
}

// Actualiza rueda, gestos y petición de salto; guarda los botones para detectar flancos
export function actualizarAcciones(jugador, segundos, ajustes) {
  const { botones } = jugador.entrada;
  jugador.saltoPedido = botones.a && !jugador.botonesPrevios.a;
  actualizarRueda(jugador, ajustes);
  actualizarGestos(jugador, segundos, ajustes);
  jugador.botonesPrevios = { ...botones };
}

// Con la rueda abierta el personaje no camina
export function ejesDeMovimiento(jugador) {
  if (jugador.rueda !== null) return { x: 0, y: 0 };
  return { x: jugador.entrada.x, y: jugador.entrada.y };
}
