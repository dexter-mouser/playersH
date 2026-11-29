// Joystick virtual: convierte el arrastre del dedo en un vector x, y entre -1 y 1
// Captura el puntero para seguirlo aunque salga del elemento; algunos navegadores lo rechazan
export function capturarPuntero(elemento, idPuntero) {
  try {
    elemento.setPointerCapture(idPuntero);
  } catch {
    // Sin captura el control sigue funcionando dentro del elemento
  }
}

export function crearJoystick(zona, perilla, alCambiar, { zonaMuerta, recorridoPerilla }) {
  let punteroActivo = null;

  function mover(evento) {
    const caja = zona.getBoundingClientRect();
    const radio = caja.width / 2;
    let x = (evento.clientX - (caja.left + radio)) / radio;
    let y = (evento.clientY - (caja.top + radio)) / radio;

    // Limita al círculo
    const distancia = Math.hypot(x, y);
    if (distancia > 1) {
      x /= distancia;
      y /= distancia;
    }

    perilla.style.translate = `${x * radio * recorridoPerilla}px ${y * radio * recorridoPerilla}px`;
    alCambiar(Math.hypot(x, y) < zonaMuerta ? { x: 0, y: 0 } : { x, y });
  }

  function soltar(evento) {
    if (evento.pointerId !== punteroActivo) return;
    punteroActivo = null;
    zona.classList.remove('joystick--activo');
    perilla.style.translate = '';
    alCambiar({ x: 0, y: 0 });
  }

  zona.addEventListener('pointerdown', (evento) => {
    if (punteroActivo !== null) return;
    punteroActivo = evento.pointerId;
    capturarPuntero(zona, evento.pointerId);
    zona.classList.add('joystick--activo');
    mover(evento);
  });
  zona.addEventListener('pointermove', (evento) => {
    if (evento.pointerId === punteroActivo) mover(evento);
  });
  zona.addEventListener('pointerup', soltar);
  zona.addEventListener('pointercancel', soltar);
}
