import { canalSala as canal } from '../../nucleo/canales.js';
import { revisarCuenta } from './cuenta.js';
import { responder, notificarCambios } from './comunes.js';

// Anfitrión: expulsar a un jugador antes de empezar; no podrá volver a esta sala
export function expulsarJugador(socket, contexto, datos, ack) {
  const { io, registro, eventos } = contexto;
  const sala = socket.data.rol === 'anfitrion' && registro.obtener(socket.data.codigoSala);
  if (!sala || sala.idAnfitrion !== socket.id) return responder(ack, { ok: false, error: 'no-existe' });
  if (sala.estado === 'jugando') return responder(ack, { ok: false, error: 'ya-empezo' });

  const jugador = typeof datos?.id === 'string' && sala.jugadores.get(datos.id);
  if (!jugador) return responder(ack, { ok: false, error: 'no-existe' });

  clearTimeout(jugador.temporizadorSalida);
  registro.quitar(sala, jugador.id);
  if (jugador.ip) sala.bloqueadas.add(jugador.ip);
  sala.tokensExpulsados.add(jugador.token); // Si estaba desconectado, al volver sabrá que lo expulsaron
  desvincularSocket(io.sockets.sockets.get(jugador.socketId), sala);

  eventos.emit('jugador:sale', { codigo: sala.codigo, id: jugador.id });
  responder(ack, { ok: true });
  notificarCambios(contexto, sala);
  revisarCuenta(contexto, sala);
}

// Avisa al celular expulsado y lo saca del canal; queda conectado pero sin sala
function desvincularSocket(socketJugador, sala) {
  if (!socketJugador) return;
  socketJugador.emit('sala:expulsado');
  socketJugador.leave(canal(sala.codigo));
  delete socketJugador.data.rol;
  delete socketJugador.data.codigoSala;
  delete socketJugador.data.jugadorId;
}
