import QRCode from 'qrcode';
import { obtenerIpLocal } from '../../nucleo/red.js';
import { canalSala as canal, canalAnfitrion } from '../../nucleo/canales.js';
import { crearRegistroSalas } from './salas.js';
import { normalizarCodigo, normalizarNombre, esColorValido } from './validacion.js';
import { revisarCuenta, cancelarCuenta } from './cuenta.js';

// Salas: el anfitrión crea una sala, los celulares entran con código o QR y marcan Listo
export default {
  nombre: 'salas',

  iniciar({ io, config, eventos }) {
    const contexto = { io, config, eventos, registro: crearRegistroSalas(config) };
    io.on('connection', (socket) => registrarEventos(socket, contexto));
  },
};

function responder(ack, datos) {
  if (typeof ack === 'function') ack(datos);
}

function registrarEventos(socket, contexto) {
  const { registro, config } = contexto;

  // Anfitrión: crear sala
  socket.on('sala:crear', async (datos, ack) => {
    if (socket.data.codigoSala) return responder(ack, { ok: false, error: 'ya-en-sala' });

    const sala = registro.crear(socket.id);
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
      });
    } catch (error) {
      console.error('No se pudo generar el QR:', error);
      responder(ack, { ok: false, error: 'interno' });
    }
  });

  // Control: consultar si una sala existe y qué colores quedan
  socket.on('sala:consultar', (datos, ack) => {
    const sala = buscarSala(datos, registro, config);
    if (!sala) return responder(ack, { ok: false, error: 'no-existe' });
    if (registro.estaLlena(sala)) return responder(ack, { ok: false, error: 'llena' });
    responder(ack, {
      ok: true,
      codigo: sala.codigo,
      colores: config.colores,
      coloresLibres: registro.coloresLibres(sala),
    });
  });

  // Control: entrar a la sala con nombre y color
  socket.on('sala:unirse', (datos, ack) => {
    // Si su sala anterior ya se cerró, puede entrar a otra
    if (registro.obtener(socket.data.codigoSala)) return responder(ack, { ok: false, error: 'ya-en-sala' });

    const sala = buscarSala(datos, registro, config);
    if (!sala) return responder(ack, { ok: false, error: 'no-existe' });

    const nombre = normalizarNombre(datos?.nombre, config);
    if (!nombre) return responder(ack, { ok: false, error: 'nombre-invalido' });
    if (!esColorValido(datos?.color, config)) return responder(ack, { ok: false, error: 'color-invalido' });

    const resultado = registro.unir(sala, socket.id, { nombre, color: datos.color });
    if (resultado.error) {
      return responder(ack, { ok: false, error: resultado.error, coloresLibres: registro.coloresLibres(sala) });
    }

    socket.data.rol = 'jugador';
    socket.data.codigoSala = sala.codigo;
    socket.join(canal(sala.codigo));
    responder(ack, {
      ok: true,
      codigo: sala.codigo,
      jugador: resultado.jugador,
      colores: config.colores,
      estado: sala.estado,
    });

    // Si ya se está jugando, entra directo al mundo
    if (sala.estado === 'jugando') contexto.eventos.emit('jugador:entra', { codigo: sala.codigo, jugador: resultado.jugador });
    notificarCambios(contexto, sala);
    revisarCuenta(contexto, sala);
  });

  // Control: marcar o quitar Listo (botón Y), solo antes de empezar
  socket.on('jugador:listo', (datos, ack) => {
    const sala = socket.data.rol === 'jugador' && registro.obtener(socket.data.codigoSala);
    const jugador = sala && sala.jugadores.get(socket.id);
    if (!jugador) return responder(ack, { ok: false, error: 'no-existe' });
    if (sala.estado === 'jugando') return responder(ack, { ok: false, error: 'ya-empezo' });
    if (typeof datos?.listo !== 'boolean') return responder(ack, { ok: false, error: 'interno' });

    jugador.listo = datos.listo;
    responder(ack, { ok: true, listo: jugador.listo });
    notificarCambios(contexto, sala);
    revisarCuenta(contexto, sala);
  });

  socket.on('disconnect', () => salir(socket, contexto));
}

function buscarSala(datos, registro, config) {
  const codigo = normalizarCodigo(datos?.codigo, config);
  return codigo ? registro.obtener(codigo) : undefined;
}

// Al desconectarse: si es el anfitrión se cierra la sala; si es jugador, sale de ella
function salir(socket, contexto) {
  const { io, registro, eventos } = contexto;
  const { rol, codigoSala } = socket.data;
  const sala = codigoSala && registro.obtener(codigoSala);
  if (!sala) return;

  if (rol === 'anfitrion') {
    cancelarCuenta(contexto, sala, false);
    io.to(canal(sala.codigo)).emit('sala:cerrada');
    io.in(canal(sala.codigo)).socketsLeave(canal(sala.codigo));
    registro.cerrar(sala.codigo);
    eventos.emit('sala:cerrada', { codigo: sala.codigo });
    return;
  }

  registro.quitar(sala, socket.id);
  eventos.emit('jugador:sale', { codigo: sala.codigo, id: socket.id });
  notificarCambios(contexto, sala);
  revisarCuenta(contexto, sala);
}

function notificarCambios({ io, registro }, sala) {
  io.to(canal(sala.codigo)).emit('sala:actualizada', {
    estado: sala.estado,
    jugadores: registro.listarJugadores(sala),
    coloresLibres: registro.coloresLibres(sala),
  });
}
