import { canalSala as canal } from '../../nucleo/canales.js';
import { datosPublicos } from './salas.js';
import { normalizarCodigo } from './validacion.js';

// Utilidades compartidas por los manejadores de eventos de salas
export function responder(ack, datos) {
  if (typeof ack === 'function') ack(datos);
}

export function buscarSala(datos, registro, config) {
  const codigo = normalizarCodigo(datos?.codigo, config);
  return codigo ? registro.obtener(codigo) : undefined;
}

// Asocia el socket al jugador (nuevo o recuperado) y lo mete en el canal de la sala
export function vincularJugador(socket, sala, jugador) {
  jugador.socketId = socket.id;
  socket.data.rol = 'jugador';
  socket.data.codigoSala = sala.codigo;
  socket.data.jugadorId = jugador.id;
  socket.join(canal(sala.codigo));
}

// Única respuesta que lleva el token, solo para su dueño
export function respuestaJugador(sala, jugador, config) {
  return {
    ok: true,
    codigo: sala.codigo,
    jugador: datosPublicos(jugador),
    token: jugador.token,
    colores: config.colores,
    estado: sala.estado,
  };
}

export function notificarCambios({ io, registro }, sala) {
  io.to(canal(sala.codigo)).emit('sala:actualizada', {
    estado: sala.estado,
    jugadores: registro.listarJugadores(sala),
    coloresLibres: registro.coloresLibres(sala),
  });
}
