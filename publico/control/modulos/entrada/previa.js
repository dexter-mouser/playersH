// Vista previa del personaje en un canvas, con el aro del color de jugador en el suelo

// Si el dibujo del personaje no carga, la vista previa queda solo con el aro
async function cargarServicio() {
  try {
    return await import('/nucleo/servicios/personaje.js');
  } catch (error) {
    console.error('No se pudo cargar el dibujo del personaje:', error);
    return null;
  }
}

function trazarElipse(ctx, x, y, radio) {
  ctx.beginPath();
  ctx.ellipse(x, y, radio.x, radio.y, 0, 0, Math.PI * 2);
}

// Sombra y aro del color de jugador bajo los pies
function dibujarAro(ctx, hexJugador, medidas) {
  const x = medidas.ancho / 2;
  const y = medidas.alto - medidas.margenPies;
  ctx.fillStyle = medidas.colorAura;
  trazarElipse(ctx, x, y, medidas.radioAura);
  ctx.fill();
  ctx.strokeStyle = hexJugador;
  ctx.lineWidth = medidas.grosorAro;
  trazarElipse(ctx, x, y, medidas.radioAro);
  ctx.stroke();
}

function dibujarFigura(ctx, servicio, { aspecto, opciones, tiempo, movimientoReducido, medidas }) {
  const alturaReferencia = servicio.alturaPersonaje(medidas.escalaReferencia);
  const escala = (medidas.escalaReferencia * medidas.alto * medidas.fraccionAltura) / alturaReferencia;
  servicio.dibujarPersonaje(ctx, {
    x: medidas.ancho / 2,
    y: medidas.alto - medidas.margenPies,
    escala,
    aspecto,
    opciones,
    mirarIzquierda: false,
    animacion: 'quieto',
    tiempo,
    movimientoReducido,
  });
}

// medidas: configuración `previa` del control.
// Anima el ciclo «quieto» mientras el canvas siga en la página (salvo con movimiento reducido)
export function crearVistaPrevia(canvas, { opciones, hexJugador, movimientoReducido, medidas }) {
  const dpr = Math.min(window.devicePixelRatio || 1, medidas.dprMaximo);
  canvas.width = medidas.ancho * dpr;
  canvas.height = medidas.alto * dpr;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const servicio = cargarServicio();
  const inicio = performance.now();
  let aspecto = null;
  let estaListo = false;
  let hayBucle = false;

  function pintar(modulo) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, medidas.ancho, medidas.alto);
    dibujarAro(ctx, hexJugador, medidas);
    if (!modulo) return;
    const tiempo = movimientoReducido ? 0 : (performance.now() - inicio) / 1000;
    dibujarFigura(ctx, modulo, { aspecto, opciones, tiempo, movimientoReducido, medidas });
    ctx.imageSmoothingEnabled = false;
  }

  // Bucle de animación: se detiene solo cuando el paso sale de la página
  function fotograma(modulo) {
    if (!canvas.isConnected) {
      hayBucle = false;
      return;
    }
    pintar(modulo);
    requestAnimationFrame(() => fotograma(modulo));
  }

  async function dibujar(nuevo) {
    aspecto = nuevo;
    const modulo = await servicio;
    if (!estaListo) {
      estaListo = true;
      // Con la API nueva hay que cargar la hoja de sprites antes de dibujar
      if (modulo?.cargarSprites) await modulo.cargarSprites().catch((error) => console.error('No se pudieron cargar los sprites:', error));
    }
    if (aspecto !== nuevo) return;
    pintar(modulo);
    if (!movimientoReducido && modulo && !hayBucle) {
      hayBucle = true;
      requestAnimationFrame(() => fotograma(modulo));
    }
  }

  return { dibujar };
}
