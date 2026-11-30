// Gestos y flancos de botones (lógica pura)

export function crearEntradaReposo() {
  return { x: 0, y: 0, botones: { a: false, b: false, x: false, y: false } };
}

function descontar(valor, segundos) {
  return Math.max(0, valor - segundos);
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

// Actualiza temporizadores y peticiones de salto y empuje (flancos de A y B)
export function actualizarAcciones(jugador, segundos, ajustes) {
  const { botones } = jugador.entrada;
  jugador.saltoPedido = botones.a && !jugador.botonesPrevios.a;
  jugador.empujePedido = botones.b && !jugador.botonesPrevios.b;
  actualizarTemporizadores(jugador, segundos);
  jugador.botonesPrevios = { ...botones };
}

// Sin movimiento propio mientras está herido por un empujón (solo lo mueve el impulso)
export function ejesDeMovimiento(jugador) {
  if (jugador.segundosHerido > 0) return { x: 0, y: 0 };
  return { x: jugador.entrada.x, y: jugador.entrada.y };
}
