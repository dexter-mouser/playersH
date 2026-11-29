import { socket } from '/nucleo/servicios/conexion.js';
import { crearJoystick, capturarPuntero } from '/control/modulos/mando/joystick.js';
import { iniciarListo } from '/control/modulos/mando/listo.js';

// Mando del celular: joystick a la izquierda; botones A/B y Y (Listo) a la derecha
export default {
  nombre: 'mando',

  iniciar({ raiz, eventos, configuracion }) {
    eventos.escuchar('entrada:unido', ({ jugador, color, estado }) => {
      const vista = crearVista(configuracion.textos, jugador, color);
      raiz.replaceChildren(vista.elemento);
      document.body.classList.add('modo-mando');
      const temporizador = iniciarEnvio(vista, configuracion.mando);
      const limpiarListo = iniciarListo(vista, configuracion.textos, estado);

      // Si el anfitrión cierra la sala, se deja de enviar (la entrada vuelve a mostrar su formulario)
      socket.once('sala:cerrada', () => {
        clearInterval(temporizador);
        limpiarListo();
        document.body.classList.remove('modo-mando');
      });
    });
  },
};

function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function crearBoton(letra) {
  const boton = crearElemento('button', `mando__boton mando__boton--${letra.toLowerCase()}`, letra);
  boton.type = 'button';
  boton.setAttribute('aria-pressed', 'false');
  return boton;
}

function crearVista(textos, jugador, color) {
  const elemento = crearElemento('section', 'mando');
  elemento.setAttribute('aria-label', textos.mando);
  elemento.style.setProperty('--color-jugador', color?.hex);

  const aviso = crearElemento('p', 'mando__girar', textos.girar);

  const cabecera = crearElemento('p', 'mando__jugador');
  cabecera.append(crearElemento('span', 'mando__aro'), jugador.nombre);

  const joystick = crearElemento('div', 'joystick');
  joystick.setAttribute('role', 'application');
  joystick.setAttribute('aria-label', textos.joystick);
  const perilla = crearElemento('div', 'joystick__perilla');
  joystick.append(perilla);

  const estado = crearElemento('p', 'mando__estado');
  estado.setAttribute('aria-live', 'polite');

  const botones = crearElemento('div', 'mando__botones');
  const botonA = crearBoton('A');
  const botonB = crearBoton('B');
  const botonY = crearBoton('Y');
  botonY.setAttribute('aria-label', textos.botonListo);
  botones.append(botonY, botonB, botonA);

  elemento.append(aviso, cabecera, estado, joystick, botones);
  return { elemento, joystick, perilla, botonA, botonB, botonY, estado };
}

// Envía la entrada a ritmo fijo; en reposo solo manda un último estado vacío
function iniciarEnvio(vista, { envioPorSegundo, vibracionMs }) {
  const estado = { x: 0, y: 0, a: false, b: false };
  let hayCambios = false;
  let enReposoEnviado = true;

  crearJoystick(vista.joystick, vista.perilla, ({ x, y }) => {
    estado.x = x;
    estado.y = y;
    hayCambios = true;
  });

  const enlazarBoton = (boton, tecla) => {
    const cambiar = (pulsado) => {
      if (estado[tecla] === pulsado) return;
      estado[tecla] = pulsado;
      hayCambios = true;
      boton.setAttribute('aria-pressed', String(pulsado));
      if (pulsado) navigator.vibrate?.(vibracionMs);
    };
    boton.addEventListener('pointerdown', (evento) => {
      capturarPuntero(boton, evento.pointerId);
      cambiar(true);
    });
    boton.addEventListener('pointerup', () => cambiar(false));
    boton.addEventListener('pointercancel', () => cambiar(false));
  };
  enlazarBoton(vista.botonA, 'a');
  enlazarBoton(vista.botonB, 'b');

  return setInterval(() => {
    const enReposo = estado.x === 0 && estado.y === 0 && !estado.a && !estado.b;
    if (enReposo && enReposoEnviado && !hayCambios) return;
    socket.volatile.emit('control:entrada', { ...estado });
    hayCambios = false;
    enReposoEnviado = enReposo;
  }, 1000 / envioPorSegundo);
}
