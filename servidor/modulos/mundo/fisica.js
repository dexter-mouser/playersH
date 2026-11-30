// Física del mundo isométrico: lógica pura, distancias en baldosas
import { actualizarAcciones, asignarAccion, crearEntradaReposo, ejesDeMovimiento } from './acciones.js';
import { chocarConBloques, sueloEfectivo } from './bloques.js';
import { aplicarMovimientoDeImpulso, intentarEmpujar } from './empuje.js';

// El joystick indica una dirección en pantalla; se convierte a ejes del suelo isométrico
// (en pantalla: sx = x - y, sy = (x + y) / 2)
export function pantallaAMundo(jx, jy) {
  // Inclinación máxima 1: una diagonal (±1, ±1) no hace caminar más rápido
  const magnitud = Math.min(1, Math.hypot(jx, jy));
  if (magnitud === 0) return { x: 0, y: 0 };
  const x = jy + jx / 2;
  const y = jy - jx / 2;
  const largo = Math.hypot(x, y);
  return { x: (x / largo) * magnitud, y: (y / largo) * magnitud };
}

// Evita dividir entre cero cuando dos personajes coinciden exactamente
const DISTANCIA_MINIMA = 0.0001;

function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

function mantenerDentro(jugador, { baldosas, radioPersonaje }) {
  jugador.x = limitar(jugador.x, radioPersonaje, baldosas - radioPersonaje);
  jugador.y = limitar(jugador.y, radioPersonaje, baldosas - radioPersonaje);
}

// Separa a los personajes que se solapan, la mitad cada uno
function separar(jugadores, { radioPersonaje }) {
  const minimo = radioPersonaje * 2;
  for (let i = 0; i < jugadores.length; i++) {
    for (let j = i + 1; j < jugadores.length; j++) {
      const a = jugadores[i];
      const b = jugadores[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distancia = Math.hypot(dx, dy) || DISTANCIA_MINIMA;
      if (distancia >= minimo) continue;
      const empuje = (minimo - distancia) / 2;
      a.x -= (dx / distancia) * empuje;
      a.y -= (dy / distancia) * empuje;
      b.x += (dx / distancia) * empuje;
      b.y += (dy / distancia) * empuje;
    }
  }
}

// Salto y gravedad hacia el suelo efectivo
function avanzarVertical(jugador, segundos, config) {
  const suelo = sueloEfectivo(jugador, config.bloques);
  const estaApoyado = jugador.z <= suelo && jugador.vz <= 0;
  if (jugador.saltoPedido && estaApoyado) jugador.vz = config.velocidadSalto;
  jugador.vz -= config.gravedad * segundos;
  jugador.z += jugador.vz * segundos;
  if (jugador.z <= suelo && jugador.vz <= 0) {
    jugador.z = suelo;
    jugador.vz = 0;
  }
}

// Correr con la inclinación en el umbral o más; si no, la velocidad escala con la inclinación
function caminar(jugador, segundos, config) {
  const ejes = ejesDeMovimiento(jugador);
  const direccion = pantallaAMundo(ejes.x, ejes.y);
  const magnitud = Math.hypot(direccion.x, direccion.y);
  jugador.corriendo = magnitud > 0 && magnitud >= config.umbralCorrer;
  if (magnitud > 0) jugador.mira = { x: direccion.x / magnitud, y: direccion.y / magnitud };
  const velocidad = jugador.corriendo ? config.velocidadCorrer : config.velocidad * magnitud;
  const factor = magnitud > 0 ? (velocidad * segundos) / magnitud : 0;
  jugador.x += direccion.x * factor;
  jugador.y += direccion.y * factor;
  aplicarMovimientoDeImpulso(jugador, segundos, config);
  chocarConBloques(jugador, config);
  mantenerDentro(jugador, config);
}

export function avanzar(jugadores, segundos, config) {
  for (const jugador of jugadores) actualizarAcciones(jugador, segundos, config);
  for (const jugador of jugadores) intentarEmpujar(jugador, jugadores, config);
  for (const jugador of jugadores) {
    asignarAccion(jugador);
    caminar(jugador, segundos, config);
  }
  separar(jugadores, config);
  for (const jugador of jugadores) {
    chocarConBloques(jugador, config);
    mantenerDentro(jugador, config);
    avanzarVertical(jugador, segundos, config);
  }
}

// Personaje nuevo: en reposo, en el suelo y sin gestos
export function crearPersonaje(id, posicion) {
  return {
    id,
    ...posicion,
    z: 0,
    vz: 0,
    entrada: crearEntradaReposo(),
    botonesPrevios: { a: false, b: false, x: false, y: false },
    saltoPedido: false,
    empujePedido: false,
    accion: null,
    corriendo: false,
    mira: { x: 1, y: 0 },
    impulso: { x: 0, y: 0 },
    rueda: null,
    burbuja: null,
    segundosBurbuja: 0,
    segundosEmpujar: 0,
    segundosHerido: 0,
    segundosEnfriamientoEmpuje: 0,
    golpeado: false, // Empujado en este tick: se avisa a su celular
  };
}

// Punto de aparición libre cerca del centro
export function puntoDeAparicion(jugadores, { baldosas, radioPersonaje }) {
  const centro = baldosas / 2;
  const candidatos = [
    [centro - 1, centro - 1],
    [centro + 1, centro - 1],
    [centro - 1, centro + 1],
    [centro + 1, centro + 1],
    [centro, centro],
  ];
  const libre = candidatos.find(([x, y]) =>
    jugadores.every((otro) => Math.hypot(otro.x - x, otro.y - y) > radioPersonaje * 2),
  );
  const [x, y] = libre ?? [centro, centro];
  return { x, y };
}
