import { canalSala as canal, canalJugador } from '../../nucleo/canales.js';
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
  jugador.ip = socket.handshake.address; // Para impedir que vuelva si lo expulsan
  socket.data.rol = 'jugador';
  socket.data.codigoSala = sala.codigo;
  socket.data.jugadorId = jugador.id;
  socket.join([canal(sala.codigo), canalJugador(sala.codigo, jugador.id)]);
}

// Única respuesta que lleva el token, solo para su dueño
export function respuestaJugador(sala, jugador, config) {
  return {
    ok: true,
    codigo: sala.codigo,
    jugador: datosPublicos(jugador),
    token: jugador.token,
    colores: config.colores,
    aspecto: config.aspecto, // Listas de colores del personaje: el mando lo dibuja con su aspecto
    estado: sala.estado,
  };
}

// Un jugador expulsado no puede volver a esa sala desde el mismo dispositivo (misma IP en la red local)
export function estaBloqueado(sala, socket) {
  return sala.bloqueadas.has(socket.handshake.address);
}

export function notificarCambios({ io, registro }, sala) {
  io.to(canal(sala.codigo)).emit('sala:actualizada', {
    estado: sala.estado,
    jugadores: registro.listarJugadores(sala),
    coloresLibres: registro.coloresLibres(sala),
  });
}
