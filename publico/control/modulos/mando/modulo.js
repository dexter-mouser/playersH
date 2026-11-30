import { socket } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearAnunciador } from '/nucleo/servicios/anunciador.js';
import { crearIconoGiro, crearIconoAccion } from '/control/modulos/mando/iconos.js';
import { crearBotonPantallaCompleta } from '/control/modulos/mando/pantalla.js';
import { iniciarEnvio } from '/control/modulos/mando/envio.js';
import { iniciarListo } from '/control/modulos/mando/listo.js';

const CLASE_GOLPE = 'mando--golpe';

// Mando del celular: joystick abajo a la izquierda; rombo de botones Y/X/A/B abajo a la derecha
export default {
  nombre: 'mando',

  iniciar({ raiz, eventos, configuracion }) {
    eventos.escuchar('entrada:unido', ({ jugador, color, estado }) => {
      const vista = crearVista(configuracion, jugador, color);
      raiz.replaceChildren(vista.elemento);
      vista.titulo.focus();
      document.body.classList.add('modo-mando');
      const modo = { enJuego: false };
      const temporizador = iniciarEnvio(vista, configuracion.mando, modo);
      const listo = iniciarListo(vista, configuracion.textos, estado, jugador.listo === true, (enJuego) => {
        modo.enJuego = enJuego;
      });
      const dejarDeAvisarGolpes = avisarGolpes(vista.elemento, configuracion.mando);

      // Tras una reconexión se sincroniza con el estado real de la sala
      const dejarDeEscucharReconexion = eventos.escuchar('entrada:reconectado', ({ estado: estadoSala, jugador: actual }) => {
        listo.aplicarEstado(estadoSala, actual?.listo);
      });

      // Al salir de la sala (cerrada o sesión perdida) se deja de enviar; la entrada vuelve a su formulario
      const dejarDeEscuchar = eventos.escuchar('entrada:salido', () => {
        clearInterval(temporizador);
        listo.limpiar();
        dejarDeAvisarGolpes();
        vista.pantalla?.limpiar();
        document.body.classList.remove('modo-mando');
        dejarDeEscucharReconexion();
        dejarDeEscuchar();
      });
    });
  },
};

// Empujón recibido: vibración con su propio patrón y un destello del borde
function avisarGolpes(elemento, { vibracionGolpe }) {
  const alGolpe = () => {
    navigator.vibrate?.(vibracionGolpe);
    elemento.classList.remove(CLASE_GOLPE);
    void elemento.offsetWidth; // Reinicia la animación si llegan dos golpes seguidos
    elemento.classList.add(CLASE_GOLPE);
  };
  elemento.addEventListener('animationend', () => elemento.classList.remove(CLASE_GOLPE));
  socket.on('mundo:golpe', alGolpe);
  return () => socket.off('mundo:golpe', alGolpe);
}

// Botón con icono de su acción y su letra; la letra va oculta a lectores (el nombre accesible ya la incluye)
function crearBoton(letra, etiqueta, accion) {
  const boton = crearElemento('button', `mando__boton mando__boton--${letra.toLowerCase()}`);
  boton.type = 'button';
  boton.setAttribute('aria-label', etiqueta);
  const letraVisible = crearElemento('span', 'mando__letra', letra);
  letraVisible.setAttribute('aria-hidden', 'true');
  boton.append(crearIconoAccion(accion), letraVisible);
  return boton;
}

function crearJoystickVista(textos, umbralCorrer) {
  const joystick = crearElemento('div', 'joystick');
  joystick.tabIndex = 0;
  joystick.setAttribute('role', 'application');
  joystick.setAttribute('aria-label', textos.joystick);
  joystick.style.setProperty('--umbral-correr', String(umbralCorrer));
  const anillo = crearElemento('div', 'joystick__correr');
  const perilla = crearElemento('div', 'joystick__perilla');
  joystick.append(anillo, perilla);
  return { joystick, perilla };
}

function crearBotones(textos) {
  const contenedor = crearElemento('div', 'mando__botones');
  const botonA = crearBoton('A', textos.botonSaltar, 'saltar');
  const botonB = crearBoton('B', textos.botonEmpujar, 'empujar');
  const botonX = crearBoton('X', textos.botonMensajes, 'mensajes');
  const botonY = crearBoton('Y', textos.botonListo, 'listo');
  contenedor.append(botonY, botonX, botonA, botonB);
  return { contenedor, botonA, botonB, botonX, botonY };
}

function crearCabecera(textos, jugador) {
  const cabecera = crearElemento('div', 'mando__cabecera');
  const nombre = crearElemento('p', 'mando__jugador');
  nombre.append(crearElemento('span', 'mando__aro'), jugador.nombre);
  const pantalla = crearBotonPantallaCompleta(textos.pantallaCompleta);
  cabecera.append(nombre);
  if (pantalla) cabecera.append(pantalla.boton);
  return { cabecera, pantalla };
}

function crearVista({ textos, mando }, jugador, color) {
  const elemento = crearElemento('section', 'mando');
  elemento.setAttribute('aria-label', textos.mando);
  elemento.style.setProperty('--color-jugador', color?.hex);

  const titulo = crearElemento('h1', 'solo-lectores', textos.mando);
  titulo.tabIndex = -1; // Recibe el foco al aparecer el mando
  const aviso = crearElemento('div', 'mando__girar panel');
  aviso.setAttribute('role', 'status');
  aviso.append(crearIconoGiro(), crearElemento('p', 'mando__girar-texto', textos.girar));

  const { cabecera, pantalla } = crearCabecera(textos, jugador);
  const { joystick, perilla } = crearJoystickVista(textos, mando.umbralCorrer);
  const estado = crearElemento('p', 'mando__estado panel');
  estado.setAttribute('aria-live', 'polite');
  const { contenedor, botonA, botonB, botonX, botonY } = crearBotones(textos);
  const { region, anunciar } = crearAnunciador(textos.anuncios);

  elemento.append(titulo, aviso, cabecera, estado, region, joystick, contenedor);
  return { elemento, titulo, joystick, perilla, botonA, botonB, botonX, botonY, estado, anunciar, pantalla };
}
