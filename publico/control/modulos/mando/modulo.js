import { socket } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearAnunciador } from '/nucleo/servicios/anunciador.js';
import { crearIconoGiro, crearIconoAccion } from '/control/modulos/mando/iconos.js';
import { iniciarEnvio } from '/control/modulos/mando/envio.js';
import { iniciarListo } from '/control/modulos/mando/listo.js';
import { crearCabecera } from '/control/modulos/mando/cabecera.js';
import { crearAjustes } from '/control/modulos/mando/ajustes.js';
import { crearMensajes } from '/control/modulos/mando/mensajes.js';
import { iniciarFigura, dibujarMiniatura } from '/control/modulos/mando/figura.js';
import { iniciarVibracion, vibrar } from '/control/modulos/mando/vibracion.js';

const CLASE_GOLPE = 'mando--golpe';

// Mando del celular: cabecera, joystick a la izquierda, personaje y mensajes en el centro y botones A/B/X/Y a la derecha
export default {
  nombre: 'mando',

  iniciar({ raiz, eventos, configuracion }) {
    iniciarVibracion(configuracion.mando.claveVibracion);

    eventos.escuchar('entrada:unido', ({ jugador, color, opciones, estado }) => {
      const vista = crearVista(configuracion, jugador, color, () => eventos.emitir('mando:salir'));
      raiz.replaceChildren(vista.elemento);
      vista.titulo.focus();
      document.body.classList.add('modo-mando');
      const modo = { enJuego: false };
      const envio = iniciarEnvio(vista, configuracion.mando, modo);
      const listo = iniciarListo(vista, configuracion.textos, estado, jugador.listo === true, (enJuego) => {
        modo.enJuego = enJuego;
        vista.mensajes.activar(enJuego);
      });
      const dejarDeAvisarGolpes = avisarGolpes(vista.elemento, configuracion.mando);
      const { figura } = configuracion.mando;
      dibujarMiniatura(vista.miniatura, { aspecto: jugador.aspecto, opciones, cfg: figura });
      const detenerFigura = iniciarFigura(vista.canvasFigura, {
        estado: envio.estado,
        enJuego: () => modo.enJuego,
        aspecto: jugador.aspecto,
        opciones,
        hexJugador: color?.hex,
        cfg: figura,
      });

      // Tras una reconexión se sincroniza con el estado real de la sala
      const dejarDeEscucharReconexion = eventos.escuchar('entrada:reconectado', ({ estado: estadoSala, jugador: actual }) => {
        listo.aplicarEstado(estadoSala, actual?.listo);
      });

      // Al salir de la sala (cerrada, sesión perdida o botón de ajustes) se limpia todo; la entrada vuelve a su formulario
      const dejarDeEscuchar = eventos.escuchar('entrada:salido', () => {
        envio.detener();
        listo.limpiar();
        dejarDeAvisarGolpes();
        detenerFigura();
        vista.limpiarConexion();
        vista.ajustes.limpiar();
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
    vibrar(vibracionGolpe);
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

function crearJoystickVista(textos) {
  const joystick = crearElemento('div', 'joystick');
  joystick.tabIndex = 0;
  joystick.setAttribute('role', 'application');
  joystick.setAttribute('aria-label', textos.joystick);
  const perilla = crearElemento('div', 'joystick__perilla');
  joystick.append(perilla);
  return { joystick, perilla };
}

// Rejilla 2 × 2: A y X arriba, B y Y abajo (el orden del DOM es el de lectura)
function crearBotones(textos) {
  const contenedor = crearElemento('div', 'mando__botones');
  const botonA = crearBoton('A', textos.botonSaltar, 'saltar');
  const botonX = crearBoton('X', textos.botonCorrer, 'correr');
  const botonB = crearBoton('B', textos.botonEmpujar, 'mano');
  const botonY = crearBoton('Y', textos.botonListo, 'listo');
  contenedor.append(botonA, botonX, botonB, botonY);
  return { contenedor, botonA, botonB, botonX, botonY };
}

// Centro: personaje sobre su plataforma, aviso de estado y botón de mensajes
function crearCentro(textos) {
  const centro = crearElemento('div', 'mando__centro');
  const canvasFigura = crearElemento('canvas', 'mando__figura');
  canvasFigura.setAttribute('aria-hidden', 'true');
  const estado = crearElemento('p', 'mando__estado');
  estado.setAttribute('aria-live', 'polite');
  const mensajes = crearMensajes(textos);
  centro.append(canvasFigura, estado, mensajes.boton);
  return { centro, canvasFigura, estado, mensajes };
}

function crearVista({ textos, mando }, jugador, color, alSalir) {
  const elemento = crearElemento('section', 'mando');
  elemento.setAttribute('aria-label', textos.mando);
  elemento.style.setProperty('--color-jugador', color?.hex);

  const titulo = crearElemento('h1', 'solo-lectores', textos.mando);
  titulo.tabIndex = -1; // Recibe el foco al aparecer el mando
  const aviso = crearElemento('div', 'mando__girar panel');
  aviso.setAttribute('role', 'status');
  aviso.append(crearIconoGiro(), crearElemento('p', 'mando__girar-texto', textos.girar));

  const ajustes = crearAjustes(textos, mando, alSalir);
  const { cabecera, miniatura, limpiarConexion } = crearCabecera(textos, jugador, ajustes.boton);
  const { joystick, perilla } = crearJoystickVista(textos);
  const { centro, canvasFigura, estado, mensajes } = crearCentro(textos);
  const { contenedor, botonA, botonB, botonX, botonY } = crearBotones(textos);
  const { region, anunciar } = crearAnunciador(textos.anuncios);

  elemento.append(titulo, aviso, cabecera, region, joystick, centro, contenedor, ajustes.dialogo, mensajes.dialogo);
  return {
    elemento, titulo, joystick, perilla, botonA, botonB, botonX, botonY, estado, anunciar,
    miniatura, canvasFigura, mensajes, ajustes, limpiarConexion,
  };
}
