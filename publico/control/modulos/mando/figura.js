// Personaje del jugador en el centro del mando (animado con la entrada local) y su miniatura de la cabecera

// Si el dibujo del personaje no carga, los canvas quedan sin personaje
let promesaServicio = null;
function cargarServicio() {
  promesaServicio ??= import('/nucleo/servicios/personaje.js')
    .then(async (modulo) => {
      await modulo.cargarSprites();
      return modulo;
    })
    .catch((error) => {
      console.error('No se pudo cargar el dibujo del personaje:', error);
      return null;
    });
  return promesaServicio;
}

// Ajusta el tamaño interno del canvas a su tamaño en pantalla; devuelve las medidas en px de CSS
function ajustarCanvas(canvas, dprMaximo) {
  const dpr = Math.min(window.devicePixelRatio || 1, dprMaximo);
  const ancho = Math.max(1, canvas.clientWidth);
  const alto = Math.max(1, canvas.clientHeight);
  canvas.width = Math.round(ancho * dpr);
  canvas.height = Math.round(alto * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return { ctx, ancho, alto };
}

function trazarPoligono(ctx, puntos, relleno, contorno, grosor) {
  ctx.beginPath();
  puntos.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = relleno;
  ctx.fill();
  ctx.lineWidth = grosor;
  ctx.strokeStyle = contorno;
  ctx.lineJoin = 'miter';
  ctx.stroke();
}

// Baldosa isométrica gris con grosor y un aro del color del jugador
function dibujarPlataforma(ctx, { x, y, mitadAncho }, colores, hexJugador) {
  const mitadAlto = mitadAncho / 2;
  const grosor = mitadAlto * 0.45;
  const { cima, ladoIzquierdo, ladoDerecho, contorno, grosorContorno } = colores;
  const izquierda = [x - mitadAncho, y];
  const derecha = [x + mitadAncho, y];
  const abajo = [x, y + mitadAlto];
  const bajar = ([px, py]) => [px, py + grosor];
  trazarPoligono(ctx, [izquierda, abajo, bajar(abajo), bajar(izquierda)], ladoIzquierdo, contorno, grosorContorno);
  trazarPoligono(ctx, [abajo, derecha, bajar(derecha), bajar(abajo)], ladoDerecho, contorno, grosorContorno);
  trazarPoligono(ctx, [[x, y - mitadAlto], derecha, abajo, izquierda], cima, contorno, grosorContorno);
  if (!hexJugador) return;
  ctx.beginPath();
  ctx.ellipse(x, y, mitadAncho * 0.42, mitadAlto * 0.42, 0, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = hexJugador;
  ctx.stroke();
}

// Animación según la entrada local: saltar y empujar duran un tiempo fijo desde la pulsación
function elegirAnimacion({ estado, enJuego, ahora, memoria, cfg }) {
  const { x, y, botones } = estado;
  if (botones.a && !memoria.aPrevio) memoria.salto = ahora;
  if (botones.b && !memoria.bPrevio) memoria.empuje = ahora;
  memoria.aPrevio = botones.a;
  memoria.bPrevio = botones.b;
  if (x < -cfg.umbralIzquierda) memoria.izquierda = true;
  else if (x > cfg.umbralIzquierda) memoria.izquierda = false;
  if (y < -cfg.umbralEspalda) memoria.espalda = true;
  else if (y > cfg.umbralEspalda) memoria.espalda = false;

  if (ahora - memoria.salto < cfg.duracionSaltoS) return { animacion: 'saltar', tiempo: ahora - memoria.salto };
  if (ahora - memoria.empuje < cfg.duracionEmpujeS) return { animacion: 'empujar', tiempo: ahora - memoria.empuje };
  if (botones.y && enJuego()) return { animacion: 'bailar', tiempo: ahora };
  if (x !== 0 || y !== 0) return { animacion: botones.x ? 'correr' : 'andar', tiempo: ahora };
  return { animacion: 'quieto', tiempo: 0 };
}

// Dibuja el personaje grande sobre la plataforma mientras el canvas esté en la página.
// estado: { x, y, botones } del envío; enJuego(): bool. Devuelve la limpieza
export function iniciarFigura(canvas, { estado, enJuego, aspecto, opciones, hexJugador, cfg }) {
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  const memoria = { salto: -Infinity, empuje: -Infinity, aPrevio: false, bPrevio: false, izquierda: false, espalda: false };
  let medidas = ajustarCanvas(canvas, cfg.dprMaximo);
  let servicio = null;
  let clavePintada = '';
  let cuadro = 0;
  let activa = true;

  const observador = new ResizeObserver(() => {
    medidas = ajustarCanvas(canvas, cfg.dprMaximo);
    clavePintada = '';
  });
  observador.observe(canvas);

  function pintar(animacion, tiempo) {
    const { ctx, ancho, alto } = medidas;
    ctx.clearRect(0, 0, ancho, alto);
    const pies = { x: ancho / 2, y: alto * 0.66 };
    dibujarPlataforma(ctx, { ...pies, mitadAncho: Math.min(ancho * 0.42, alto * 0.42) }, cfg.plataforma, hexJugador);
    servicio.dibujarPersonaje(ctx, {
      x: pies.x,
      y: pies.y,
      escala: (alto * cfg.fraccionAltura) / servicio.alturaPersonaje(1),
      aspecto,
      opciones,
      mirarIzquierda: memoria.izquierda,
      deEspaldas: memoria.espalda,
      animacion,
      tiempo,
      movimientoReducido: reducido.matches,
    });
    ctx.imageSmoothingEnabled = false;
  }

  function bucle() {
    if (!activa || !canvas.isConnected) return;
    cuadro = requestAnimationFrame(bucle);
    if (!servicio) return;
    const { animacion, tiempo } = elegirAnimacion({ estado, enJuego, ahora: performance.now() / 1000, memoria, cfg });
    // En reposo solo se repinta si cambió algo (lado, tamaño o animación)
    const clave = `${animacion}|${memoria.izquierda}|${memoria.espalda}`;
    if (animacion === 'quieto' && clave === clavePintada) return;
    clavePintada = clave;
    pintar(animacion, tiempo);
  }

  cargarServicio().then((modulo) => {
    servicio = modulo;
  });
  cuadro = requestAnimationFrame(bucle);

  return () => {
    activa = false;
    cancelAnimationFrame(cuadro);
    observador.disconnect();
  };
}

// Miniatura: el personaje en reposo, grande y recortado a la cabeza por el borde del canvas
export function dibujarMiniatura(canvas, { aspecto, opciones, cfg }) {
  const dpr = Math.min(window.devicePixelRatio || 1, cfg.dprMaximo);
  const { tamano, alturaPersonaje, piesY } = cfg.miniatura;
  canvas.width = tamano * dpr;
  canvas.height = tamano * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  cargarServicio().then((servicio) => {
    if (!servicio) return;
    servicio.dibujarPersonaje(ctx, {
      x: tamano / 2,
      y: piesY,
      escala: alturaPersonaje / servicio.alturaPersonaje(1),
      aspecto,
      opciones,
      animacion: 'quieto',
      tiempo: 0,
      movimientoReducido: true,
    });
  });
}
