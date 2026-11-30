import { socket, pedir } from '/nucleo/servicios/conexion.js';
import { leerSesion, guardarSesion } from '/control/modulos/entrada/sesion.js';

// Errores tras los que reintentar tiene sentido (el servidor aún no notó la caída o no hay red)
const ERRORES_REINTENTABLES = ['sesion-perdida', 'sin-conexion'];
// Errores que significan que el puesto ya no existe
const ERRORES_DEFINITIVOS = ['sesion-perdida', 'no-existe', 'expulsado'];

export function esErrorDefinitivo(error) {
  return ERRORES_DEFINITIVOS.includes(error);
}

// Mensaje a mostrar cuando se pierde el puesto
export function errorDePuestoPerdido(error) {
  if (error === 'no-existe') return 'sala-cerrada';
  return error === 'expulsado' ? 'expulsado' : 'sesion-perdida';
}

const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

// El servidor puede tardar en notar la caída del socket viejo o puede faltar la red: se reintenta unos segundos
export async function reconectarConReintentos(sesion, { reintentos, esperaMs }) {
  let respuesta = await pedir('sala:reconectar', sesion);
  for (let intento = 1; intento < reintentos && !respuesta.ok && ERRORES_REINTENTABLES.includes(respuesta.error); intento++) {
    await esperar(esperaMs);
    respuesta = await pedir('sala:reconectar', sesion);
  }
  return respuesta;
}

// Reconexión automática de Socket.IO: el socket tiene id nuevo y hay que reclamar el puesto.
// Con fallos de red no se pierde la sesión: se espera al siguiente "connect"
export function escucharReconexion({ eventos, configuracion }, { estaDentro, alPerder }) {
  const { longitudCodigo, reconexion } = configuracion;
  socket.on('connect', async () => {
    if (!estaDentro()) return;
    const actual = leerSesion(longitudCodigo);
    if (!actual) return alPerder('sesion-perdida');
    const respuesta = await reconectarConReintentos(actual, reconexion);
    if (respuesta.ok) {
      guardarSesion({ codigo: respuesta.codigo ?? actual.codigo, token: respuesta.token }, longitudCodigo);
      eventos.emitir('entrada:reconectado', { estado: respuesta.estado, jugador: respuesta.jugador });
    } else if (esErrorDefinitivo(respuesta.error)) {
      alPerder(errorDePuestoPerdido(respuesta.error));
    }
  });
}
