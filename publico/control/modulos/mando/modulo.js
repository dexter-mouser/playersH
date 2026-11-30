import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearAnunciador } from '/nucleo/servicios/anunciador.js';
import { crearIconoGiro } from '/control/modulos/mando/iconos.js';
import { iniciarEnvio } from '/control/modulos/mando/envio.js';
import { iniciarListo } from '/control/modulos/mando/listo.js';

// Mando del celular: joystick a la izquierda; rombo de botones Y/X/A/B a la derecha
export default {
  nombre: 'mando',

  iniciar({ raiz, eventos, configuracion }) {
    eventos.escuchar('entrada:unido', ({ jugador, color, estado }) => {
      const vista = crearVista(configuracion.textos, jugador, color);
      raiz.replaceChildren(vista.elemento);
      vista.titulo.focus();
      document.body.classList.add('modo-mando');
      const modo = { enJuego: false };
      const temporizador = iniciarEnvio(vista, configuracion.mando, modo);
      const listo = iniciarListo(vista, configuracion.textos, estado, jugador.listo === true, (enJuego) => {
        modo.enJuego = enJuego;
      });

      // Tras una reconexión se sincroniza con el estado real de la sala
      const dejarDeEscucharReconexion = eventos.escuchar('entrada:reconectado', ({ estado: estadoSala, jugador: actual }) => {
        listo.aplicarEstado(estadoSala, actual?.listo);
      });

      // Al salir de la sala (cerrada o sesión perdida) se deja de enviar; la entrada vuelve a su formulario
      const dejarDeEscuchar = eventos.escuchar('entrada:salido', () => {
        clearInterval(temporizador);
        listo.limpiar();
        document.body.classList.remove('modo-mando');
        dejarDeEscucharReconexion();
        dejarDeEscuchar();
      });
    });
  },
};

function crearBoton(letra, etiqueta) {
  const boton = crearElemento('button', `mando__boton mando__boton--${letra.toLowerCase()}`, letra);
  boton.type = 'button';
  boton.setAttribute('aria-label', etiqueta);
  return boton;
}

function crearJoystickVista(textos) {
  const joystick = crearElemento('div', 'joystick');
  joystick.tabIndex = 0;
  joystick.setAttribute('role', 'application');
  joystick.setAttribute('aria-label', textos.joystick);
  const perilla = crearElemento('div', 'joystick__perilla');
  joystick.append(perilla);
  return { joystick, perilla };
}

function crearBotones(textos) {
  const contenedor = crearElemento('div', 'mando__botones');
  const botonA = crearBoton('A', textos.botonSaltar);
  const botonB = crearBoton('B', textos.botonEmpujar);
  const botonX = crearBoton('X', textos.botonMensajes);
  const botonY = crearBoton('Y', textos.botonListo);
  contenedor.append(botonY, botonX, botonA, botonB);
  return { contenedor, botonA, botonB, botonX, botonY };
}

function crearVista(textos, jugador, color) {
  const elemento = crearElemento('section', 'mando');
  elemento.setAttribute('aria-label', textos.mando);
  elemento.style.setProperty('--color-jugador', color?.hex);

  const titulo = crearElemento('h1', 'solo-lectores', textos.mando);
  titulo.tabIndex = -1; // Recibe el foco al aparecer el mando
  const aviso = crearElemento('div', 'mando__girar panel');
  aviso.setAttribute('role', 'status');
  aviso.append(crearIconoGiro(), crearElemento('p', 'mando__girar-texto', textos.girar));

  const cabecera = crearElemento('p', 'mando__jugador');
  cabecera.append(crearElemento('span', 'mando__aro'), jugador.nombre);

  const { joystick, perilla } = crearJoystickVista(textos);
  const estado = crearElemento('p', 'mando__estado panel');
  estado.setAttribute('aria-live', 'polite');
  const { contenedor, botonA, botonB, botonX, botonY } = crearBotones(textos);
  const { region, anunciar } = crearAnunciador(textos.anuncios);

  elemento.append(titulo, aviso, cabecera, estado, region, joystick, contenedor);
  return { elemento, titulo, joystick, perilla, botonA, botonB, botonX, botonY, estado, anunciar };
}
