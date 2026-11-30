import { socket, pedir } from '/nucleo/servicios/conexion.js';
import { crearPantallaDentro, crearPantallaReconectando } from '/control/modulos/entrada/vista.js';
import { mostrarFormulario, limpiarCodigo } from '/control/modulos/entrada/formulario.js';
import { mostrarPersonaje } from '/control/modulos/entrada/personaje.js';
import { leerSesion, guardarSesion, borrarSesion } from '/control/modulos/entrada/sesion.js';
import {
  reconectarConReintentos,
  escucharReconexion,
  esErrorDefinitivo,
  errorDePuestoPerdido,
} from '/control/modulos/entrada/reconexion.js';

// Entrada a la sala desde el celular: código, nombre, color y aspecto del personaje
export default {
  nombre: 'entrada',

  async iniciar(contexto) {
    const estado = { estaDentro: false, saliendo: false };
    const acciones = crearAcciones(contexto, estado);

    // Los listeners van antes de arrancar para no perder eventos mientras se recupera el puesto
    escucharReconexion(contexto, {
      // Mientras se sale a propósito no se reclama el puesto al reconectar
      estaDentro: () => estado.estaDentro && !estado.saliendo,
      alPerder: (error) => acciones.volverAlFormulario('', error),
    });
    socket.on('sala:cerrada', () => acciones.volverAlFormulario('', 'sala-cerrada'));
    socket.on('sala:expulsado', () => acciones.volverAlFormulario('', 'expulsado'));
    // «Salir de la sala» desde los ajustes del mando
    contexto.eventos.escuchar('mando:salir', async () => {
      if (estado.saliendo) return;
      estado.saliendo = true;
      await pedir('sala:salir', {});
      acciones.volverAlFormulario('', null);
      estado.saliendo = false;
    });

    await arrancar(contexto, acciones);
  },
};

// Entra en la sala: primero se muestra la pantalla y solo después se guarda la sesión
function entrarEnSala(contexto, estado, respuesta) {
  const { longitudCodigo } = contexto.configuracion;
  mostrarDentro(contexto, respuesta);
  guardarSesion({ codigo: respuesta.codigo, token: respuesta.token }, longitudCodigo);
  estado.estaDentro = true;
}

// Se pierde el puesto: se borra la sesión
function salirDeSala(contexto, estado, acciones, codigo, error) {
  if (estado.estaDentro) contexto.eventos.emitir('entrada:salido');
  estado.estaDentro = false;
  borrarSesion();
  acciones.mostrarFormularioConAviso(codigo, error);
}

// Acciones de entrar a la sala y volver al formulario
function crearAcciones(contexto, estado) {
  const acciones = {
    entrar: (respuesta) => entrarEnSala(contexto, estado, respuesta),
    volverAlFormulario: (codigo, error) => salirDeSala(contexto, estado, acciones, codigo, error),

    // Formulario con un aviso opcional; no toca la sesión guardada
    mostrarFormularioConAviso(codigo, error, valores) {
      document.body.classList.remove('modo-mando');
      mostrarFormulario(contexto, codigo, continuar, error, valores);
    },
  };

  // Nombre y color válidos: se pasa a elegir el personaje; «entrar» une a la sala
  function continuar(datos) {
    const valores = { nombre: datos.nombre, color: datos.color };
    mostrarPersonaje(contexto, datos, {
      alVolver: () => acciones.mostrarFormularioConAviso(datos.codigo, null, valores),
      alFallar: (error) => acciones.mostrarFormularioConAviso(datos.codigo, error, valores),
      alEntrar: acciones.entrar,
    });
  }

  return acciones;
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

  contexto.raiz.replaceChildren(crearPantallaReconectando(contexto.configuracion));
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

function mostrarDentro({ raiz, eventos, configuracion }, { codigo, jugador, colores, aspecto, estado }) {
  const color = (colores ?? []).find((opcion) => opcion.id === jugador.color);
  const { seccion, titulo } = crearPantallaDentro(configuracion, jugador, color?.hex);
  raiz.replaceChildren(seccion);
  titulo.focus();
  eventos.emitir('entrada:unido', { codigo, jugador, color, opciones: aspecto, estado });
}
