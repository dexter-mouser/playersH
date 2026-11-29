import { canalSala } from '../../nucleo/canales.js';

// Cuenta atrás: empieza cuando todos los jugadores están conectados y listos, y se cancela si alguno deja de estarlo
function todosListos(registro, sala) {
  const jugadores = registro.listarJugadores(sala);
  return jugadores.length > 0 && jugadores.every((jugador) => jugador.conectado && jugador.listo);
}

export function revisarCuenta(contexto, sala) {
  if (sala.estado === 'jugando') return;
  const listos = todosListos(contexto.registro, sala);
  if (listos && sala.estado === 'espera') iniciarCuenta(contexto, sala);
  if (!listos && sala.estado === 'cuenta') cancelarCuenta(contexto, sala);
}

function iniciarCuenta({ io, config, eventos, registro }, sala) {
  const { segundosCuenta } = config.sala;
  sala.estado = 'cuenta';
  io.to(canalSala(sala.codigo)).emit('sala:cuenta', { segundos: segundosCuenta });

  sala.temporizadorCuenta = setTimeout(() => {
    sala.estado = 'jugando';
    sala.temporizadorCuenta = null;
    io.to(canalSala(sala.codigo)).emit('sala:empieza');
    eventos.emit('sala:empezada', { codigo: sala.codigo, jugadores: registro.listarJugadores(sala) });
  }, segundosCuenta * 1000);
}

// avisar = false cuando la sala se cierra y no hace falta notificar
export function cancelarCuenta({ io }, sala, avisar = true) {
  if (sala.estado !== 'cuenta') return;
  clearTimeout(sala.temporizadorCuenta);
  sala.temporizadorCuenta = null;
  sala.estado = 'espera';
  if (avisar) io.to(canalSala(sala.codigo)).emit('sala:cuenta-cancelada');
}
