import { configuracion } from '/anfitrion/config.js';
import { socket } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearInterpolador } from '/anfitrion/modulos/mundo/interpolacion.js';
import { calcularMedidas, dibujarSala, dibujarBloque, dibujarPersonaje } from '/anfitrion/modulos/mundo/dibujo.js';
import { dibujarGlobos } from '/anfitrion/modulos/mundo/globos.js';
import { bloqueBajo, ordenarObjetos } from '/anfitrion/modulos/mundo/orden.js';

// Sala isométrica: dibuja a los personajes según el estado que envía el servidor
export default {
  nombre: 'mundo',

  iniciar({ raiz, eventos, configuracion: config }) {
    eventos.escuchar('sala:empezada', (sala) => {
      const { textos } = config;
      const datosJugadores = new Map();
      const vista = crearVista(sala, config);
      raiz.replaceChildren(vista.elemento);
      vista.titulo.focus();

      const anunciar = crearAnunciador(vista.anuncios, textos.anuncios);
      const hexPorColor = new Map(sala.colores.map((color) => [color.id, color.hex]));
      const actualizarJugadores = (jugadores) => {
        anunciarCambios(datosJugadores, jugadores, anunciar);
        datosJugadores.clear();
        jugadores.forEach((j) => datosJugadores.set(j.id, { nombre: j.nombre, color: hexPorColor.get(j.color), conectado: j.conectado !== false }));
        vista.lienzo.setAttribute('aria-label', `${textos.tituloMundo}: ${jugadores.map((j) => j.nombre).join(', ')}`);
      };
      // Los jugadores que ya estaban al empezar no se anuncian
      sala.jugadores.forEach((j) => datosJugadores.set(j.id, { nombre: j.nombre, conectado: j.conectado !== false }));
      actualizarJugadores(sala.jugadores);
      eventos.escuchar('sala:jugadores', ({ jugadores }) => actualizarJugadores(jugadores));

      const interpolador = crearInterpolador();
      const burbujas = new Map();
      socket.on('mundo:estado', ({ jugadores }) => {
        interpolador.agregar(jugadores);
        anunciarMensajes(jugadores, burbujas, datosJugadores, textos, anunciar);
      });
      animar(vista.lienzo, { baldosas: sala.baldosas, bloques: sala.bloques ?? [], mensajes: textos.mensajes }, interpolador, datosJugadores);
    });
  },
};

function crearVista({ codigo, qr }, { textos, tamanoQr }) {
  const elemento = crearElemento('section', 'mundo');
  elemento.setAttribute('aria-labelledby', 'mundo-titulo');

  const titulo = crearElemento('h1', 'solo-lectores', textos.tituloMundo);
  titulo.id = 'mundo-titulo';
  titulo.tabIndex = -1;

  const lienzo = crearElemento('canvas', 'mundo__lienzo');
  lienzo.setAttribute('role', 'img');

  // Región viva para lectores de pantalla
  const anuncios = crearElemento('p', 'solo-lectores');
  anuncios.setAttribute('aria-live', 'polite');

  // Esquina para que entren más jugadores
  const esquina = crearElemento('aside', 'mundo__esquina');
  esquina.setAttribute('aria-label', textos.esquinaUnirse);
  const imagenQr = crearElemento('img', 'mundo__qr');
  Object.assign(imagenQr, { src: qr, alt: `${textos.altQr} ${codigo}`, width: tamanoQr.esquina, height: tamanoQr.esquina });
  const datos = crearElemento('div');
  datos.append(crearElemento('p', 'mundo__etiqueta', textos.etiquetaUnirse), crearElemento('p', 'mundo__codigo', codigo));
  esquina.append(imagenQr, datos);

  elemento.append(titulo, lienzo, anuncios, esquina);
  return { elemento, lienzo, titulo, anuncios };
}

// Anuncios para lectores de pantalla
function crearAnunciador(region, anuncios) {
  return (clave, valores) => {
    region.textContent = anuncios[clave].replace(/\{(\w+)\}/g, (_, nombre) => valores[nombre] ?? '');
  };
}

// Compara la lista anterior con la nueva: entradas, desconexiones y regresos
function anunciarCambios(anteriores, jugadores, anunciar) {
  jugadores.forEach((jugador) => {
    const previo = anteriores.get(jugador.id);
    const conectado = jugador.conectado !== false;
    if (!previo) anunciar('entro', { nombre: jugador.nombre });
    else if (previo.conectado && !conectado) anunciar('desconectado', { nombre: jugador.nombre });
    else if (!previo.conectado && conectado) anunciar('volvio', { nombre: jugador.nombre });
  });
}

// Anuncia el mensaje cuando una burbuja aparece
function anunciarMensajes(jugadores, burbujas, datosJugadores, textos, anunciar) {
  jugadores.forEach((jugador) => {
    const indice = jugador.burbuja ?? null;
    const nuevo = indice !== null && burbujas.get(jugador.id) !== indice;
    burbujas.set(jugador.id, indice);
    const mensaje = textos.mensajes[indice];
    if (nuevo && mensaje !== undefined && datosJugadores.has(jugador.id)) {
      anunciar('dice', { nombre: datosJugadores.get(jugador.id).nombre, mensaje });
    }
  });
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

// Fase de los pasos según si el personaje se mueve; olvida los ids que ya no están
function crearSeguidorPasos(pasos, movimientoReducido) {
  const anteriores = new Map(); // id -> { x, y, fase }

  function calcularFase(p, segundos) {
    const previo = anteriores.get(p.id) ?? { x: p.x, y: p.y, fase: 0 };
    const seMueve = Math.hypot(p.x - previo.x, p.y - previo.y) > pasos.movimientoMinimo;
    const fase = seMueve && !movimientoReducido.activo ? previo.fase + segundos * pasos.velocidadFase : 0;
    anteriores.set(p.id, { x: p.x, y: p.y, fase });
    return fase;
  }

  function olvidarAusentes(ids) {
    anteriores.forEach((_, id) => {
      if (!ids.has(id)) anteriores.delete(id);
    });
  }

  return { calcularFase, olvidarAusentes };
}

// Sigue la preferencia de movimiento reducido del sistema
function seguirMovimientoReducido() {
  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
  const estado = { activo: consulta.matches };
  consulta.addEventListener('change', (evento) => {
    estado.activo = evento.matches;
  });
  return estado;
}

function animar(lienzo, { baldosas, bloques, mensajes }, interpolador, datosJugadores) {
  const ctx = lienzo.getContext('2d');
  const { pasos } = configuracion;
  const movimientoReducido = seguirMovimientoReducido();
  const seguidor = crearSeguidorPasos(pasos, movimientoReducido);
  let ultimoInstante = performance.now();

  // Personajes conocidos con su posición suavizada, fase de pasos y bloque bajo los pies
  function prepararPersonajes(ahora, segundos) {
    const visibles = interpolador.posiciones(ahora).filter((p) => datosJugadores.has(p.id));
    seguidor.olvidarAusentes(new Set(visibles.map((p) => p.id)));
    return visibles.map((p) => {
      const bloque = bloqueBajo(bloques, p.x, p.y, p.z);
      return {
        ...p,
        ...datosJugadores.get(p.id),
        fase: seguidor.calcularFase(p, segundos),
        tiempo: ahora / 1000,
        movimientoReducido: movimientoReducido.activo,
        bloqueBajo: bloque,
        suelo: bloque?.alto ?? 0,
      };
    });
  }

  // Bloques y personajes juntos, de atrás hacia delante; los globos van encima de todo
  function dibujarEscena(medidas, personajes) {
    dibujarSala(ctx, medidas);
    ordenarObjetos(bloques, personajes).forEach((objeto) => {
      if (objeto.tipo === 'bloque') dibujarBloque(ctx, objeto.bloque, medidas);
      else dibujarPersonaje(ctx, objeto.personaje, medidas);
    });
    personajes.forEach((personaje) => dibujarGlobos(ctx, personaje, medidas, mensajes));
  }

  function cuadro(ahora) {
    const segundos = Math.min(pasos.segundosMaximosCuadro, (ahora - ultimoInstante) / 1000);
    ultimoInstante = ahora;

    const { ancho, alto, escala } = ajustarLienzo(lienzo);
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    dibujarEscena(calcularMedidas(ancho, alto, baldosas), prepararPersonajes(ahora, segundos));
    requestAnimationFrame(cuadro);
  }

  requestAnimationFrame(cuadro);
}
