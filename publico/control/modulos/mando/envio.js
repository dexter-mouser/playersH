import { socket } from '/nucleo/servicios/conexion.js';
import { crearJoystick, capturarPuntero } from '/control/modulos/mando/joystick.js';

// Teclas que activan un botón del mando (WCAG 2.1.1)
const TECLAS_BOTON = [' ', 'Enter'];

// Enlaza un botón con el estado: puntero y teclado (Espacio/Enter)
function enlazarBoton({ boton, tecla, estaActivo, estado, alCambiar, vibracionMs }) {
  const cambiar = (pulsado) => {
    if (estado.botones[tecla] === pulsado) return;
    estado.botones[tecla] = pulsado;
    alCambiar();
    boton.setAttribute('aria-pressed', String(pulsado));
    if (pulsado) navigator.vibrate?.(vibracionMs);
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

// Envía la entrada a ritmo fijo; al quedar en reposo repite el estado vacío varias veces
// por si se pierde algún paquete volátil
export function iniciarEnvio(vista, configuracionMando, modo) {
  const { envioPorSegundo, vibracionMs, repeticionesReposo } = configuracionMando;
  const estado = { x: 0, y: 0, botones: { a: false, b: false, x: false, y: false } };
  let hayCambios = false;
  let reposoPendiente = 0;
  const marcarCambio = () => (hayCambios = true);

  crearJoystick(
    vista.joystick,
    vista.perilla,
    ({ x, y }) => {
      estado.x = x;
      estado.y = y;
      hayCambios = true;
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
    enlazarBoton({ boton, tecla, estaActivo, estado, alCambiar: marcarCambio, vibracionMs });
  });

  return setInterval(() => {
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
}
