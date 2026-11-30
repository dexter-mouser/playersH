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

// Cuenta atrás de burbuja, empujar, herido y enfriamiento del empuje
function actualizarTemporizadores(jugador, segundos) {
  jugador.segundosBurbuja = descontar(jugador.segundosBurbuja, segundos);
  if (jugador.segundosBurbuja === 0) jugador.burbuja = null;
  jugador.segundosEmpujar = descontar(jugador.segundosEmpujar, segundos);
  jugador.segundosHerido = descontar(jugador.segundosHerido, segundos);
  jugador.segundosEnfriamientoEmpuje = descontar(jugador.segundosEnfriamientoEmpuje, segundos);
}

// Prioridad: herido > empujar > bailar (Y mantenido) > nada
export function asignarAccion(jugador) {
  if (jugador.segundosHerido > 0) jugador.accion = 'herido';
  else if (jugador.segundosEmpujar > 0) jugador.accion = 'empujar';
  else if (jugador.entrada.botones.y) jugador.accion = 'bailar';
  else jugador.accion = null;
}

// Actualiza rueda, temporizadores y peticiones de salto y empuje (flancos de A y B)
export function actualizarAcciones(jugador, segundos, ajustes) {
  const { botones } = jugador.entrada;
  jugador.saltoPedido = botones.a && !jugador.botonesPrevios.a;
  jugador.empujePedido = botones.b && !jugador.botonesPrevios.b;
  actualizarRueda(jugador, ajustes);
  actualizarTemporizadores(jugador, segundos);
  jugador.botonesPrevios = { ...botones };
}

// Sin movimiento propio con la rueda abierta ni mientras está herido por un empujón (solo lo mueve el impulso)
export function ejesDeMovimiento(jugador) {
  if (jugador.rueda !== null || jugador.segundosHerido > 0) return { x: 0, y: 0 };
  return { x: jugador.entrada.x, y: jugador.entrada.y };
}
