import { crearElemento } from '/nucleo/servicios/dom.js';

// El dibujo del personaje lo aporta un servicio compartido; si falla, el canvas queda vacío
const cargaPersonaje = import('/nucleo/servicios/personaje.js')
  .then(async (personaje) => {
    await personaje.cargarSprites();
    return personaje;
  })
  .catch((error) => {
    console.error('No se pudo cargar el dibujo del personaje', error);
    return null;
  });

// Canvas pequeño con la vista previa del personaje de un jugador; el personaje se reduce si no cabe sobre los pies
export function crearRetrato(jugador, opciones, medidas) {
  const { ancho, alto, escala, margenPies } = medidas;
  const proporcion = window.devicePixelRatio || 1;
  const lienzo = crearElemento('canvas', 'jugador__lienzo');
  lienzo.width = ancho * proporcion;
  lienzo.height = alto * proporcion;
  lienzo.style.width = `${ancho}px`;
  lienzo.style.height = `${alto}px`;
  lienzo.setAttribute('aria-hidden', 'true');

  cargaPersonaje.then((personaje) => {
    const ctx = lienzo.getContext('2d');
    if (!personaje || !ctx || !jugador.aspecto || !opciones) return;
    ctx.scale(proporcion, proporcion);
    const escalaQueCabe = Math.min(escala, (alto - margenPies) / personaje.alturaPersonaje(1));
    personaje.dibujarPersonaje(ctx, {
      x: ancho / 2,
      y: alto - margenPies,
      escala: escalaQueCabe,
      aspecto: jugador.aspecto,
      opciones,
      movimientoReducido: true,
    });
  });
  return lienzo;
}
