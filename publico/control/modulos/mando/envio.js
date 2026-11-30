import { socket } from '/nucleo/servicios/conexion.js';
import { crearJoystick, capturarPuntero } from '/control/modulos/mando/joystick.js';
import { vibrar } from '/control/modulos/mando/vibracion.js';

// Teclas que activan un botón del mando (WCAG 2.1.1)
const TECLAS_BOTON = [' ', 'Enter'];
const CLASE_PULSADO = 'mando__boton--pulsado';

// Enlaza un botón con el estado: puntero y teclado (Espacio/Enter)
function enlazarBoton({ boton, tecla, estaActivo, estado, alCambiar, vibracionMs }) {
  const cambiar = (pulsado) => {
    if (estado.botones[tecla] === pulsado) return;
    estado.botones[tecla] = pulsado;
    alCambiar();
    boton.classList.toggle(CLASE_PULSADO, pulsado);
    if (pulsado) vibrar(vibracionMs);
  };

  boton.addEventListener('pointerdown', (evento) => {
    if (!estaActivo()) return;
    capturarPuntero(boton, evento.pointerId);
    cambiar(true);
  });
  boton.addEventListener('pointerup', () => cambiar(false));
  boton.addEventListener('pointercancel', () => cambiar(false));

  // Teclado: se ignora la repetición automática
  boton.addEventListener('keydown', (evento) => {
    if (!TECLAS_BOTON.includes(evento.key) || !estaActivo()) return;
    evento.preventDefault();
    if (!evento.repeat) cambiar(true);
  });
  boton.addEventListener('keyup', (evento) => {
    if (!TECLAS_BOTON.includes(evento.key) || !estaActivo()) return;
    evento.preventDefault();
    cambiar(false);
  });
  boton.addEventListener('blur', () => cambiar(false));
}

// Joystick y botones escriben en `estado`; cualquier cambio avisa con `alCambiar`
function enlazarControles(vista, configuracionMando, modo, estado, alCambiar) {
  crearJoystick(
    vista.joystick,
    vista.perilla,
    ({ x, y }) => {
      estado.x = x;
      estado.y = y;
      alCambiar();
    },
    configuracionMando,
  );

  // Y solo es botón mantenido cuando la partida ya empezó; antes es el botón Listo
  const botones = [
    [vista.botonA, 'a', () => true],
    [vista.botonB, 'b', () => true],
    [vista.botonX, 'x', () => true],
    [vista.botonY, 'y', () => modo.enJuego],
  ];
  botones.forEach(([boton, tecla, estaActivo]) => {
    enlazarBoton({ boton, tecla, estaActivo, estado, alCambiar, vibracionMs: configuracionMando.vibracionMs });
  });
}

// Envía la entrada a ritmo fijo; al quedar en reposo repite el estado vacío varias veces
// por si se pierde algún paquete volátil. Devuelve el estado local (lo lee el personaje) y detener()
export function iniciarEnvio(vista, configuracionMando, modo) {
  const { envioPorSegundo, repeticionesReposo } = configuracionMando;
  const estado = { x: 0, y: 0, botones: { a: false, b: false, x: false, y: false } };
  let hayCambios = false;
  let reposoPendiente = 0;

  enlazarControles(vista, configuracionMando, modo, estado, () => (hayCambios = true));

  const temporizador = setInterval(() => {
    const { a, b, x, y } = estado.botones;
    const enReposo = estado.x === 0 && estado.y === 0 && !a && !b && !x && !y;
    if (enReposo) {
      if (hayCambios) reposoPendiente = repeticionesReposo;
      if (reposoPendiente <= 0) return;
      reposoPendiente -= 1;
    }
    socket.volatile.emit('control:entrada', { x: estado.x, y: estado.y, botones: { ...estado.botones } });
    hayCambios = false;
  }, 1000 / envioPorSegundo);
  return { estado, detener: () => clearInterval(temporizador) };
}
