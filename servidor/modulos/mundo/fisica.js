// Física del mundo isométrico: lógica pura, distancias en baldosas
import { actualizarAcciones, crearEntradaReposo, ejesDeMovimiento } from './acciones.js';
import { chocarConBloques, sueloEfectivo } from './bloques.js';

// El joystick indica una dirección en pantalla; se convierte a ejes del suelo isométrico
// (en pantalla: sx = x - y, sy = (x + y) / 2)
export function pantallaAMundo(jx, jy) {
  const magnitud = Math.hypot(jx, jy);
  if (magnitud === 0) return { x: 0, y: 0 };
  const x = jy + jx / 2;
  const y = jy - jx / 2;
  const largo = Math.hypot(x, y);
  return { x: (x / largo) * magnitud, y: (y / largo) * magnitud };
}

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
      const distancia = Math.hypot(dx, dy) || 0.0001;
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

function caminar(jugador, segundos, config) {
  const ejes = ejesDeMovimiento(jugador);
  const direccion = pantallaAMundo(ejes.x, ejes.y);
  jugador.x += direccion.x * config.velocidad * segundos;
  jugador.y += direccion.y * config.velocidad * segundos;
  chocarConBloques(jugador, config);
  mantenerDentro(jugador, config);
}

export function avanzar(jugadores, segundos, config) {
  for (const jugador of jugadores) {
    actualizarAcciones(jugador, segundos, config);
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
    accion: null,
    rueda: null,
    burbuja: null,
    segundosSaludo: 0,
    segundosBurbuja: 0,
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
