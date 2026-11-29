import { canalAnfitrion } from '../../nucleo/canales.js';
import { normalizarEntrada } from './validacion.js';

// Mando: recibe la entrada del celular (joystick y botones) y la reenvía al anfitrión de su sala
export default {
  nombre: 'mando',

  iniciar({ io, config }) {
    io.on('connection', (socket) => {
      let ultimoEnvio = 0;

      socket.on('control:entrada', (datos) => {
        const { rol, codigoSala } = socket.data;
        if (rol !== 'jugador' || !codigoSala) return;

        // Descarta ráfagas por encima del límite
        const ahora = Date.now();
        if (ahora - ultimoEnvio < config.mando.intervaloMinimoMs) return;
        ultimoEnvio = ahora;

        const entrada = normalizarEntrada(datos);
        if (!entrada) return;
        socket.to(canalAnfitrion(codigoSala)).volatile.emit('jugador:entrada', { id: socket.id, ...entrada });
      });
    });
  },
};
