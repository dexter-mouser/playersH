import QRCode from 'qrcode';
import { obtenerIpLocal } from '../../nucleo/red.js';
import { canalSala as canal, canalAnfitrion } from '../../nucleo/canales.js';
import { responder } from './comunes.js';

// Anfitrión: crear sala
export async function crearSala(socket, contexto, ack) {
  const { registro, config } = contexto;
  if (socket.data.codigoSala) return responder(ack, { ok: false, error: 'ya-en-sala' });

  const sala = registro.crear(socket.id);
  if (!sala) return responder(ack, { ok: false, error: 'interno' });
  socket.data.rol = 'anfitrion';
  socket.data.codigoSala = sala.codigo;
  socket.join([canal(sala.codigo), canalAnfitrion(sala.codigo)]);

  const urlControl = `http://${obtenerIpLocal()}:${config.puerto}${config.rutas.control}/?sala=${sala.codigo}`;
  try {
    const qr = await QRCode.toDataURL(urlControl, { margin: 1, width: 320 });
    responder(ack, {
      ok: true,
      codigo: sala.codigo,
      urlControl,
      qr,
      maxJugadores: config.sala.maxJugadores,
      colores: config.colores,
      baldosas: config.mundo.baldosas,
      bloques: config.mundo.bloques,
      aspecto: config.aspecto,
    });
  } catch (error) {
    console.error('No se pudo generar el QR:', error);
    responder(ack, { ok: false, error: 'interno' });
  }
}
