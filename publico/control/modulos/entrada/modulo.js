import { socket } from '/nucleo/servicios/conexion.js';
import { crearPantallaDentro } from '/control/modulos/entrada/vista.js';
import { mostrarFormulario, limpiarCodigo } from '/control/modulos/entrada/formulario.js';
import { leerSesion, guardarSesion, borrarSesion } from '/control/modulos/entrada/sesion.js';
import {
  reconectarConReintentos,
  escucharReconexion,
  esErrorDefinitivo,
  errorDePuestoPerdido,
} from '/control/modulos/entrada/reconexion.js';

// Entrada a la sala desde el celular: código, nombre y color
export default {
  nombre: 'entrada',

  async iniciar(contexto) {
    const estado = { estaDentro: false };
    const acciones = crearAcciones(contexto, estado);

    await arrancar(contexto, acciones);

    escucharReconexion(contexto, {
      estaDentro: () => estado.estaDentro,
      alPerder: (error) => acciones.volverAlFormulario('', error),
    });
    socket.on('sala:cerrada', () => acciones.volverAlFormulario('', 'sala-cerrada'));
    socket.on('sala:expulsado', () => acciones.volverAlFormulario('', 'expulsado'));
  },
};

// Acciones de entrar a la sala y volver al formulario
function crearAcciones(contexto, estado) {
  const { eventos, configuracion } = contexto;
  const { longitudCodigo } = configuracion;

  function entrar(respuesta) {
    guardarSesion({ codigo: respuesta.codigo, token: respuesta.token }, longitudCodigo);
    estado.estaDentro = true;
    mostrarDentro(contexto, respuesta);
  }

  // Formulario con un aviso opcional; no toca la sesión guardada
  function mostrarFormularioConAviso(codigo, error) {
    document.body.classList.remove('modo-mando');
    mostrarFormulario(contexto, codigo, entrar, error);
  }

  // Se pierde el puesto: se borra la sesión
  function volverAlFormulario(codigo, error) {
    if (estado.estaDentro) eventos.emitir('entrada:salido');
    estado.estaDentro = false;
    borrarSesion();
    mostrarFormularioConAviso(codigo, error);
  }

  return { entrar, mostrarFormularioConAviso, volverAlFormulario };
}

// Arranque: si hay sesión guardada de esta sala, se recupera el puesto sin pasar por el formulario
async function arrancar(contexto, acciones) {
  const { longitudCodigo, reconexion } = contexto.configuracion;
  const codigoUrl = leerCodigoDeUrl(longitudCodigo);
  const sesion = leerSesion(longitudCodigo);
  if (!sesion || (codigoUrl && codigoUrl !== sesion.codigo)) {
    acciones.mostrarFormularioConAviso(codigoUrl, null);
    return;
  }

  const respuesta = await reconectarConReintentos(sesion, reconexion);
  if (respuesta.ok) {
    acciones.entrar(respuesta);
  } else if (esErrorDefinitivo(respuesta.error)) {
    acciones.volverAlFormulario(codigoUrl, codigoUrl ? errorDePuestoPerdido(respuesta.error) : null);
  } else {
    // Sin red: se conserva la sesión para un intento posterior
    acciones.mostrarFormularioConAviso(codigoUrl, respuesta.error);
  }
}

function leerCodigoDeUrl(longitud) {
  const codigo = new URLSearchParams(location.search).get('sala') ?? '';
  return limpiarCodigo(codigo, longitud);
}

function mostrarDentro({ raiz, eventos, configuracion }, { codigo, jugador, colores, estado }) {
  const color = colores.find((opcion) => opcion.id === jugador.color);
  const { seccion, titulo } = crearPantallaDentro(configuracion, jugador, color?.hex);
  raiz.replaceChildren(seccion);
  titulo.focus();
  eventos.emitir('entrada:unido', { codigo, jugador, color, estado });
}
