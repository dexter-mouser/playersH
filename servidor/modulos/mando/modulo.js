import { canalAnfitrion } from '../../nucleo/canales.js';
import { normalizarEntrada } from './validacion.js';

const estaEnReposo = ({ x, y, botones }) => x === 0 && y === 0 && !Object.values(botones).some(Boolean);

// Mando: recibe la entrada del celular (joystick y botones), la pasa al mundo y la reenvía al anfitrión
export default {
  nombre: 'mando',

  iniciar({ io, config, eventos }) {
    io.on('connection', (socket) => {
      let ultimoEnvio = 0;
      let ultimoMensaje = 0;

      socket.on('control:entrada', (datos) => {
        const { rol, codigoSala, jugadorId } = socket.data;
        if (rol !== 'jugador' || !codigoSala || !jugadorId) return;

        const entrada = normalizarEntrada(datos);
        if (!entrada) return;

        // Descarta ráfagas por encima del límite, salvo el paquete en reposo (suelta botones y joystick)
        const ahora = Date.now();
        if (ahora - ultimoEnvio < config.mando.intervaloMinimoMs && !estaEnReposo(entrada)) return;
        ultimoEnvio = ahora;

        eventos.emit('mando:entrada', { codigo: codigoSala, id: jugadorId, entrada });
        socket.to(canalAnfitrion(codigoSala)).volatile.emit('jugador:entrada', { id: jugadorId, ...entrada });
      });

      // Mensaje prescrito: índice entero válido y un mensaje cada segundosEntreMensajes
      socket.on('control:mensaje', (datos) => {
        const { rol, codigoSala, jugadorId } = socket.data;
        if (rol !== 'jugador' || !codigoSala || !jugadorId) return;

        const indice = datos?.indice;
        if (!Number.isInteger(indice) || indice < 0 || indice >= config.mundo.totalMensajes) return;

        const ahora = Date.now();
        if (ahora - ultimoMensaje < config.mundo.segundosEntreMensajes * 1000) return;
        ultimoMensaje = ahora;

        eventos.emit('mando:mensaje', { codigo: codigoSala, id: jugadorId, indice });
      });
    });
  },
};
