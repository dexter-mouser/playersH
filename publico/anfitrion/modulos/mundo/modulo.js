import { socket } from '/nucleo/servicios/conexion.js';
import { crearInterpolador } from '/anfitrion/modulos/mundo/interpolacion.js';
import { calcularMedidas, dibujarSala, dibujarPersonaje } from '/anfitrion/modulos/mundo/dibujo.js';

// Sala isométrica: dibuja a los personajes según el estado que envía el servidor
export default {
  nombre: 'mundo',

  iniciar({ raiz, eventos, configuracion }) {
    eventos.escuchar('sala:empezada', (sala) => {
      const datosJugadores = new Map();
      const actualizarJugadores = (jugadores) => {
        const hexPorColor = new Map(sala.colores.map((color) => [color.id, color.hex]));
        datosJugadores.clear();
        jugadores.forEach((j) => datosJugadores.set(j.id, { nombre: j.nombre, color: hexPorColor.get(j.color) }));
        vista.lienzo.setAttribute('aria-label', `${configuracion.textos.tituloMundo}: ${jugadores.map((j) => j.nombre).join(', ')}`);
      };

      const vista = crearVista(sala, configuracion.textos);
      raiz.replaceChildren(vista.elemento);
      actualizarJugadores(sala.jugadores);
      eventos.escuchar('sala:jugadores', ({ jugadores }) => actualizarJugadores(jugadores));

      const interpolador = crearInterpolador();
      socket.on('mundo:estado', ({ jugadores }) => interpolador.agregar(jugadores));
      animar(vista.lienzo, sala.baldosas, interpolador, datosJugadores);
    });
  },
};

function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function crearVista({ codigo, qr }, textos) {
  const elemento = crearElemento('section', 'mundo');
  elemento.setAttribute('aria-labelledby', 'mundo-titulo');

  const titulo = crearElemento('h1', 'solo-lectores', textos.tituloMundo);
  titulo.id = 'mundo-titulo';

  const lienzo = crearElemento('canvas', 'mundo__lienzo');
  lienzo.setAttribute('role', 'img');

  // Esquina para que entren más jugadores
  const esquina = crearElemento('aside', 'mundo__esquina');
  const imagenQr = crearElemento('img', 'mundo__qr');
  Object.assign(imagenQr, { src: qr, alt: `${textos.altQr} ${codigo}`, width: 96, height: 96 });
  const datos = crearElemento('div');
  datos.append(crearElemento('p', 'mundo__etiqueta', textos.etiquetaUnirse), crearElemento('p', 'mundo__codigo', codigo));
  esquina.append(imagenQr, datos);

  elemento.append(titulo, lienzo, esquina);
  return { elemento, lienzo };
}

// Ajusta el lienzo a la ventana con nitidez en pantallas de alta densidad
function ajustarLienzo(lienzo) {
  const escala = window.devicePixelRatio || 1;
  const { clientWidth: ancho, clientHeight: alto } = lienzo;
  if (lienzo.width !== Math.round(ancho * escala) || lienzo.height !== Math.round(alto * escala)) {
    lienzo.width = Math.round(ancho * escala);
    lienzo.height = Math.round(alto * escala);
  }
  return { ancho, alto, escala };
}

function animar(lienzo, baldosas, interpolador, datosJugadores) {
  const ctx = lienzo.getContext('2d');
  const anteriores = new Map(); // id -> { x, y, fase } para animar los pasos
  let ultimoInstante = performance.now();

  function cuadro(ahora) {
    const segundos = Math.min(0.1, (ahora - ultimoInstante) / 1000);
    ultimoInstante = ahora;

    const { ancho, alto, escala } = ajustarLienzo(lienzo);
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);

    const medidas = calcularMedidas(ancho, alto, baldosas);
    dibujarSala(ctx, medidas);

    // Los más cercanos a la cámara se dibujan al final
    const personajes = interpolador
      .posiciones(ahora)
      .filter((p) => datosJugadores.has(p.id))
      .map((p) => {
        const previo = anteriores.get(p.id) ?? { x: p.x, y: p.y, fase: 0 };
        const seMueve = Math.hypot(p.x - previo.x, p.y - previo.y) > 0.0005;
        const fase = seMueve ? previo.fase + segundos * 12 : 0;
        anteriores.set(p.id, { x: p.x, y: p.y, fase });
        return { ...p, ...datosJugadores.get(p.id), fase };
      })
      .sort((a, b) => a.x + a.y - (b.x + b.y));

    personajes.forEach((personaje) => dibujarPersonaje(ctx, personaje, medidas));
    requestAnimationFrame(cuadro);
  }

  requestAnimationFrame(cuadro);
}
