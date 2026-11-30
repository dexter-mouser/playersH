import { canalAnfitrion, canalJugador } from '../../nucleo/canales.js';
import { crearEntradaReposo } from './acciones.js';
import { avanzar, crearPersonaje, puntoDeAparicion } from './fisica.js';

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
      mundo.set(id, crearPersonaje(id, posicion));
    }

    // Entrada recibida del mando (ya validada por el módulo mando)
    function guardarEntrada(codigo, id, entrada) {
      const jugador = mundos.get(codigo)?.get(id);
      if (!jugador) return;
      const { x, y, botones } = entrada;
      jugador.entrada = { x, y, botones: { a: !!botones?.a, b: !!botones?.b, x: !!botones?.x, y: !!botones?.y } };
    }

    // Desconectado: entrada en reposo, sigue en el mundo
    function ponerEnReposo(codigo, id) {
      const jugador = mundos.get(codigo)?.get(id);
      if (!jugador) return;
      jugador.entrada = crearEntradaReposo();
    }

    eventos.on('sala:empezada', ({ codigo, jugadores }) => {
      mundos.set(codigo, new Map());
      jugadores.forEach((jugador) => agregarJugador(codigo, jugador));
    });
    eventos.on('jugador:entra', ({ codigo, jugador }) => agregarJugador(codigo, jugador));
    eventos.on('jugador:sale', ({ codigo, id }) => mundos.get(codigo)?.delete(id));
    eventos.on('sala:cerrada', ({ codigo }) => mundos.delete(codigo));
    eventos.on('jugador:desconectado', ({ codigo, id }) => ponerEnReposo(codigo, id));
    // Mensaje prescrito del mando (índice ya validado)
    eventos.on('mando:mensaje', ({ codigo, id, indice }) => {
      const jugador = mundos.get(codigo)?.get(id);
      if (!jugador) return;
      jugador.burbuja = indice;
      jugador.segundosBurbuja = ajustes.segundosBurbuja;
    });
    eventos.on('mando:entrada', ({ codigo, id, entrada }) => guardarEntrada(codigo, id, entrada));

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
        avisarGolpes(io, codigo, jugadores);
        if (toca) enviarEstado(io, codigo, jugadores);
      }
    }, 1000 * segundosPorTick);
  },
};

// Al celular de cada jugador empujado en este tick: vibra al recibir el golpe
function avisarGolpes(io, codigo, jugadores) {
  for (const jugador of jugadores) {
    if (!jugador.golpeado) continue;
    jugador.golpeado = false;
    io.to(canalJugador(codigo, jugador.id)).emit('mundo:golpe');
  }
}

const redondear = (valor) => Math.round(valor * 1000) / 1000;

function enviarEstado(io, codigo, jugadores) {
  io.to(canalAnfitrion(codigo)).volatile.emit('mundo:estado', {
    t: Date.now(),
    jugadores: jugadores.map(({ id, x, y, z, accion, corriendo, burbuja }) => ({
      id,
      x: redondear(x),
      y: redondear(y),
      z: redondear(z),
      accion,
      corriendo,
      burbuja,
    })),
  });
}
