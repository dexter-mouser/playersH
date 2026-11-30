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

// medidas: configuración `previa` del control. «Quieto» es un fotograma fijo: se repinta solo al cambiar el aspecto
export function crearVistaPrevia(canvas, { opciones, hexJugador, medidas }) {
  const dpr = Math.min(window.devicePixelRatio || 1, medidas.dprMaximo);
  canvas.width = medidas.ancho * dpr;
  canvas.height = medidas.alto * dpr;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  // Una sola espera compartida: el servicio y su hoja de sprites; todas las llamadas a dibujar la esperan
  const servicio = cargarServicio().then(async (modulo) => {
    if (modulo?.cargarSprites) await modulo.cargarSprites().catch((error) => console.error('No se pudieron cargar los sprites:', error));
    return modulo;
  });
  let aspecto = null;

  async function dibujar(nuevo) {
    aspecto = nuevo;
    const modulo = await servicio;
    if (aspecto !== nuevo) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, medidas.ancho, medidas.alto);
    dibujarAro(ctx, hexJugador, medidas);
    if (!modulo) return;
    dibujarFigura(ctx, modulo, { aspecto, opciones, tiempo: 0, movimientoReducido: true, medidas });
    ctx.imageSmoothingEnabled = false;
  }

  return { dibujar };
}
