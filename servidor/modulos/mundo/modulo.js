import { canalAnfitrion } from '../../nucleo/canales.js';
import { avanzar, puntoDeAparicion } from './fisica.js';

// Mundo: posiciones autoritativas de los personajes en cada sala que ya empezó
export default {
  nombre: 'mundo',

  iniciar({ io, config, eventos }) {
    const ajustes = config.mundo;
    const mundos = new Map();

    function agregarJugador(codigo, { id }) {
      const mundo = mundos.get(codigo);
      if (!mundo) return;
      const posicion = puntoDeAparicion([...mundo.values()], ajustes);
      mundo.set(id, { id, ...posicion, entrada: { x: 0, y: 0, a: false, b: false } });
    }

    eventos.on('sala:empezada', ({ codigo, jugadores }) => {
      mundos.set(codigo, new Map());
      jugadores.forEach((jugador) => agregarJugador(codigo, jugador));
    });
    eventos.on('jugador:entra', ({ codigo, jugador }) => agregarJugador(codigo, jugador));
    eventos.on('jugador:sale', ({ codigo, id }) => mundos.get(codigo)?.delete(id));
    eventos.on('sala:cerrada', ({ codigo }) => mundos.delete(codigo));
    eventos.on('mando:entrada', ({ codigo, id, entrada }) => {
      const jugador = mundos.get(codigo)?.get(id);
      if (jugador) jugador.entrada = entrada;
    });

    // Bucle fijo; el estado se envía al anfitrión con menos frecuencia
    const segundosPorTick = 1 / ajustes.ticksPorSegundo;
    const ticksPorEnvio = Math.round(ajustes.ticksPorSegundo / ajustes.envioPorSegundo);
    let tick = 0;

    setInterval(() => {
      tick += 1;
      const toca = tick % ticksPorEnvio === 0;
      for (const [codigo, mundo] of mundos) {
        const jugadores = [...mundo.values()];
        avanzar(jugadores, segundosPorTick, ajustes);
        if (toca) enviarEstado(io, codigo, jugadores);
      }
    }, 1000 * segundosPorTick);
  },
};

const redondear = (valor) => Math.round(valor * 1000) / 1000;

function enviarEstado(io, codigo, jugadores) {
  io.to(canalAnfitrion(codigo)).volatile.emit('mundo:estado', {
    t: Date.now(),
    jugadores: jugadores.map(({ id, x, y, entrada }) => ({
      id,
      x: redondear(x),
      y: redondear(y),
      a: entrada.a,
      b: entrada.b,
    })),
  });
}
