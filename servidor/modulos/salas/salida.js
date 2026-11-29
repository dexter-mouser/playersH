import { canalSala as canal } from '../../nucleo/canales.js';
import { revisarCuenta, cancelarCuenta } from './cuenta.js';
import { notificarCambios } from './comunes.js';

// Anfitrión desconectado: se cierra la sala y se avisa a todos
function cerrarSala(contexto, sala) {
  const { io, registro, eventos } = contexto;
  cancelarCuenta(contexto, sala, false);
  io.to(canal(sala.codigo)).emit('sala:cerrada');
  io.in(canal(sala.codigo)).socketsLeave(canal(sala.codigo));
  registro.cerrar(sala.codigo);
  eventos.emit('sala:cerrada', { codigo: sala.codigo });
}

// Jugador desconectado: conserva su puesto unos segundos por si vuelve
function programarSalida(contexto, sala, jugador) {
  const { registro, eventos, config } = contexto;
  jugador.temporizadorSalida = setTimeout(() => {
    jugador.temporizadorSalida = null;
    registro.quitar(sala, jugador.id);
    eventos.emit('jugador:sale', { codigo: sala.codigo, id: jugador.id });
    notificarCambios(contexto, sala);
    revisarCuenta(contexto, sala);
  }, config.sala.segundosReconexion * 1000);
}

// Al desconectarse: si es el anfitrión se cierra la sala; si es jugador, queda desconectado y sale si no vuelve a tiempo
export function salir(socket, contexto) {
  const { registro, eventos } = contexto;
  const { rol, codigoSala } = socket.data;
  const sala = codigoSala && registro.obtener(codigoSala);
  if (!sala) return;

  if (rol === 'anfitrion') return cerrarSala(contexto, sala);

  // Un socket antiguo no debe desconectar a quien ya volvió con otro
  const jugador = sala.jugadores.get(socket.data.jugadorId);
  if (!jugador || jugador.socketId !== socket.id) return;
  jugador.conectado = false;
  eventos.emit('jugador:desconectado', { codigo: sala.codigo, id: jugador.id });
  notificarCambios(contexto, sala);
  revisarCuenta(contexto, sala);
  programarSalida(contexto, sala, jugador);
}
