import { crearRegistroSalas } from './salas.js';
import { crearSala } from './eventos-anfitrion.js';
import { consultarSala, unirseSala, reconectarJugador, marcarListo } from './eventos-jugador.js';
import { salir, salirVoluntariamente } from './salida.js';
import { expulsarJugador } from './expulsion.js';

// Salas: el anfitrión crea una sala, los celulares entran con código o QR y marcan Listo
export default {
  nombre: 'salas',

  iniciar({ io, config, eventos }) {
    const contexto = { io, config, eventos, registro: crearRegistroSalas(config) };
    io.on('connection', (socket) => registrarEventos(socket, contexto));
  },
};

// Un manejador por evento
function registrarEventos(socket, contexto) {
  socket.on('sala:crear', (datos, ack) => crearSala(socket, contexto, ack));
  socket.on('sala:consultar', (datos, ack) => consultarSala(socket, contexto, datos, ack));
  socket.on('sala:unirse', (datos, ack) => unirseSala(socket, contexto, datos, ack));
  socket.on('sala:reconectar', (datos, ack) => reconectarJugador(socket, contexto, datos, ack));
  socket.on('jugador:listo', (datos, ack) => marcarListo(socket, contexto, datos, ack));
  socket.on('sala:expulsar', (datos, ack) => expulsarJugador(socket, contexto, datos, ack));
  socket.on('sala:salir', (datos, ack) => salirVoluntariamente(socket, contexto, ack));
  socket.on('disconnect', () => salir(socket, contexto));
}
