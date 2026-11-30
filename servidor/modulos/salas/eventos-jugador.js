import { datosPublicos } from './salas.js';
import { normalizarNombre, normalizarToken, esColorValido, normalizarAspecto } from './validacion.js';
import { revisarCuenta } from './cuenta.js';
import { responder, buscarSala, vincularJugador, respuestaJugador, notificarCambios, estaBloqueado } from './comunes.js';

// Control: consultar si una sala existe y qué colores quedan
export function consultarSala(socket, contexto, datos, ack) {
  const { registro, config } = contexto;
  const sala = buscarSala(datos, registro, config);
  if (!sala) return responder(ack, { ok: false, error: 'no-existe' });
  if (estaBloqueado(sala, socket)) return responder(ack, { ok: false, error: 'expulsado' });
  if (registro.estaLlena(sala)) return responder(ack, { ok: false, error: 'llena' });
  responder(ack, {
    ok: true,
    codigo: sala.codigo,
    colores: config.colores,
    coloresLibres: registro.coloresLibres(sala),
    aspecto: config.aspecto,
  });
}

// Control: entrar a la sala con nombre y color
export function unirseSala(socket, contexto, datos, ack) {
  const { registro, config, eventos } = contexto;
  // Si su sala anterior ya se cerró, puede entrar a otra
  if (registro.obtener(socket.data.codigoSala)) return responder(ack, { ok: false, error: 'ya-en-sala' });

  const sala = buscarSala(datos, registro, config);
  if (!sala) return responder(ack, { ok: false, error: 'no-existe' });
  if (estaBloqueado(sala, socket)) return responder(ack, { ok: false, error: 'expulsado' });

  const nombre = normalizarNombre(datos?.nombre, config);
  if (!nombre) return responder(ack, { ok: false, error: 'nombre-invalido' });
  if (!esColorValido(datos?.color, config)) return responder(ack, { ok: false, error: 'color-invalido' });

  const aspecto = normalizarAspecto(datos?.aspecto, config);
  const resultado = registro.unir(sala, { nombre, color: datos.color, aspecto });
  if (resultado.error) {
    return responder(ack, { ok: false, error: resultado.error, coloresLibres: registro.coloresLibres(sala) });
  }

  const { jugador } = resultado;
  vincularJugador(socket, sala, jugador);
  responder(ack, respuestaJugador(sala, jugador, config));

  // Si ya se está jugando, entra directo al mundo
  if (sala.estado === 'jugando') eventos.emit('jugador:entra', { codigo: sala.codigo, jugador: datosPublicos(jugador) });
  notificarCambios(contexto, sala);
  revisarCuenta(contexto, sala);
}

// Si el servidor aún no notó la caída del socket anterior (p. ej. al recargar), el nuevo lo sustituye
function sustituirSocketAnterior(socket, sala, jugador, contexto) {
  const { io, eventos } = contexto;
  const anterior = jugador.conectado && io.sockets.sockets.get(jugador.socketId);
  if (!anterior || anterior.id === socket.id) return;
  eventos.emit('jugador:desconectado', { codigo: sala.codigo, id: jugador.id });
  anterior.disconnect(true);
}

// Control: recuperar el puesto tras una desconexión (rota el token)
export function reconectarJugador(socket, contexto, datos, ack) {
  const { registro, config } = contexto;
  if (registro.obtener(socket.data.codigoSala)) return responder(ack, { ok: false, error: 'ya-en-sala' });

  const sala = buscarSala(datos, registro, config);
  const token = normalizarToken(datos?.token);
  const jugador = sala && token && registro.buscarPorToken(sala, token);
  if (!jugador) return responder(ack, { ok: false, error: sala && token && sala.tokensExpulsados.has(token) ? 'expulsado' : 'sesion-perdida' });

  sustituirSocketAnterior(socket, sala, jugador, contexto);
  clearTimeout(jugador.temporizadorSalida);
  jugador.temporizadorSalida = null;
  jugador.conectado = true;
  registro.rotarToken(jugador);
  vincularJugador(socket, sala, jugador);
  responder(ack, respuestaJugador(sala, jugador, config));
  notificarCambios(contexto, sala);
  revisarCuenta(contexto, sala);
}

// Control: marcar o quitar Listo (botón Y), solo antes de empezar
export function marcarListo(socket, contexto, datos, ack) {
  const sala = socket.data.rol === 'jugador' && contexto.registro.obtener(socket.data.codigoSala);
  const jugador = sala && sala.jugadores.get(socket.data.jugadorId);
  if (!jugador) return responder(ack, { ok: false, error: 'no-existe' });
  if (sala.estado === 'jugando') return responder(ack, { ok: false, error: 'ya-empezo' });
  if (typeof datos?.listo !== 'boolean') return responder(ack, { ok: false, error: 'interno' });

  jugador.listo = datos.listo;
  responder(ack, { ok: true, listo: jugador.listo });
  notificarCambios(contexto, sala);
  revisarCuenta(contexto, sala);
}
