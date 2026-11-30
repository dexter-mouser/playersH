// Joystick virtual: convierte el arrastre del dedo o el teclado en un vector x, y entre -1 y 1

// Teclas de dirección (flechas y WASD) y el eje que mueven (WCAG 2.1.1)
const TECLAS_DIRECCION = {
  ArrowUp: { eje: 'y', signo: -1 },
  KeyW: { eje: 'y', signo: -1 },
  ArrowDown: { eje: 'y', signo: 1 },
  KeyS: { eje: 'y', signo: 1 },
  ArrowLeft: { eje: 'x', signo: -1 },
  KeyA: { eje: 'x', signo: -1 },
  ArrowRight: { eje: 'x', signo: 1 },
  KeyD: { eje: 'x', signo: 1 },
};

// Captura el puntero para seguirlo aunque salga del elemento; algunos navegadores lo rechazan
export function capturarPuntero(elemento, idPuntero) {
  try {
    elemento.setPointerCapture(idPuntero);
  } catch {
    // Sin captura el control sigue funcionando dentro del elemento
  }
}

// Arrastre con el dedo o el ratón
function enlazarPuntero(zona, moverPerilla, alCambiar, { zonaMuerta }) {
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

    moverPerilla(x, y);
    alCambiar(Math.hypot(x, y) < zonaMuerta ? { x: 0, y: 0 } : { x, y });
  }

  function soltar(evento) {
    if (evento.pointerId !== punteroActivo) return;
    punteroActivo = null;
    zona.classList.remove('joystick--activo');
    moverPerilla(0, 0);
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

// Teclado: flechas y WASD fijan x e y en ±1 (se combinan en diagonal); al soltar o perder el foco vuelven a 0
function enlazarTeclado(zona, moverPerilla, alCambiar) {
  const pulsadas = new Set();

  function publicar() {
    const vector = { x: 0, y: 0 };
    pulsadas.forEach((codigo) => {
      const { eje, signo } = TECLAS_DIRECCION[codigo];
      vector[eje] += signo;
    });
    // Teclas opuestas a la vez se anulan; el resto queda en -1, 0 o 1
    vector.x = Math.max(-1, Math.min(1, vector.x));
    vector.y = Math.max(-1, Math.min(1, vector.y));
    moverPerilla(vector.x, vector.y);
    alCambiar(vector);
  }

  const esTeclaDeMovimiento = (evento) =>
    evento.code in TECLAS_DIRECCION && !evento.ctrlKey && !evento.altKey && !evento.metaKey;

  zona.addEventListener('keydown', (evento) => {
    if (!esTeclaDeMovimiento(evento)) return;
    evento.preventDefault();
    if (pulsadas.has(evento.code)) return;
    pulsadas.add(evento.code);
    zona.classList.add('joystick--activo');
    publicar();
  });
  zona.addEventListener('keyup', (evento) => {
    if (!pulsadas.delete(evento.code)) return;
    evento.preventDefault();
    if (pulsadas.size === 0) zona.classList.remove('joystick--activo');
    publicar();
  });
  zona.addEventListener('blur', () => {
    if (pulsadas.size === 0) return;
    pulsadas.clear();
    zona.classList.remove('joystick--activo');
    publicar();
  });
}

export function crearJoystick(zona, perilla, alCambiar, configuracion) {
  // La perilla sigue al dedo o a las teclas con x, y entre -1 y 1
  function moverPerilla(x, y) {
    const radio = zona.getBoundingClientRect().width / 2;
    const largo = Math.max(1, Math.hypot(x, y)); // La diagonal del teclado no sale del círculo
    const desplazamiento = (radio * configuracion.recorridoPerilla) / largo;
    perilla.style.translate = x === 0 && y === 0 ? '' : `${x * desplazamiento}px ${y * desplazamiento}px`;
  }

  enlazarPuntero(zona, moverPerilla, alCambiar, configuracion);
  enlazarTeclado(zona, moverPerilla, alCambiar);
}
