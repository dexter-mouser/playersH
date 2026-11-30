import { socket } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearAnunciador } from '/nucleo/servicios/anunciador.js';
import { crearInterpolador } from '/anfitrion/modulos/mundo/interpolacion.js';
import { cargarSprites } from '/nucleo/servicios/personaje.js';
import { crearSeguidorAnimacion, elegirAnimacion } from '/anfitrion/modulos/mundo/animacion.js';
import { crearSeguidorMovimiento } from '/anfitrion/modulos/mundo/movimiento.js';
import { calcularMedidas, dibujarSala, dibujarBloque, dibujarJugador } from '/anfitrion/modulos/mundo/dibujo.js';
import { dibujarGlobos } from '/anfitrion/modulos/mundo/globos.js';
import { FUENTE_PIXEL } from '/anfitrion/modulos/mundo/paleta.js';
import { bloqueBajo, estaEnElAire, ordenarObjetos } from '/anfitrion/modulos/mundo/orden.js';

// Sala isométrica: dibuja a los personajes según el estado que envía el servidor
export default {
  nombre: 'mundo',

  iniciar({ raiz, eventos, configuracion: config }) {
    eventos.escuchar('sala:empezada', (sala) => arrancarSala(raiz, eventos, sala, config));
  },
};

// Monta la vista, registra a los jugadores y empieza a escuchar el estado y a dibujar
function arrancarSala(raiz, eventos, sala, config) {
  const { textos } = config;
  const vista = crearVista(sala, config);
  raiz.replaceChildren(vista.elemento);
  vista.titulo.focus();

  const registro = crearRegistroJugadores(sala, vista, textos);
  eventos.escuchar('sala:jugadores', ({ jugadores }) => registro.actualizar(jugadores));

  const interpolador = crearInterpolador(config.interpolacion);
  escucharEstado(interpolador, registro.datos, textos, vista.anunciar);

  const escena = { baldosas: sala.baldosas, bloques: sala.bloques ?? [], mensajes: textos.mensajes };
  // El primer dibujo espera a la fuente de píxeles y a los sprites
  esperarRecursos().then(() => animar(vista.lienzo, escena, interpolador, registro.datos, config.pasos));
}

// Datos de cada jugador (nombre, color, aspecto) y anuncios de entradas y salidas
function crearRegistroJugadores(sala, vista, textos) {
  const datos = new Map();
  // Las opciones de aspecto llegan con la sala; sin ellas se usa el índice 0
  const opciones = sala.opcionesAspecto ?? {};
  const hexPorColor = new Map(sala.colores.map((color) => [color.id, color.hex]));

  function actualizar(jugadores) {
    anunciarCambios(datos, jugadores, vista.anunciar);
    datos.clear();
    jugadores.forEach((jugador) => {
      datos.set(jugador.id, {
        nombre: jugador.nombre,
        color: hexPorColor.get(jugador.color),
        conectado: jugador.conectado !== false,
        aspecto: jugador.aspecto,
        opciones,
      });
    });
    vista.lienzo.setAttribute('aria-label', `${textos.tituloMundo}: ${jugadores.map((jugador) => jugador.nombre).join(', ')}`);
  }

  // Los jugadores que ya estaban al empezar no se anuncian
  sala.jugadores.forEach((jugador) => datos.set(jugador.id, { nombre: jugador.nombre, conectado: jugador.conectado !== false }));
  actualizar(sala.jugadores);
  return { datos, actualizar };
}

function escucharEstado(interpolador, datosJugadores, textos, anunciar) {
  const burbujas = new Map();
  socket.on('mundo:estado', ({ jugadores }) => {
    interpolador.agregar(jugadores);
    anunciarMensajes(jugadores, burbujas, datosJugadores, textos, anunciar);
  });
}

// Carga la fuente de píxeles y los sprites antes del primer dibujo; si fallan se sigue con la fuente de reserva y sin personajes
function esperarRecursos() {
  const fuente = document.fonts.load(`700 16px ${FUENTE_PIXEL}`).then(() => document.fonts.ready);
  return Promise.all([fuente.catch(() => {}), cargarSprites({ enSegundoPlano: true }).catch(() => {})]);
}

function crearVista({ codigo, qr }, { textos, tamanoQr }) {
  const elemento = crearElemento('section', 'mundo');
  elemento.setAttribute('aria-labelledby', 'mundo-titulo');

  const titulo = crearElemento('h1', 'solo-lectores', textos.tituloMundo);
  titulo.id = 'mundo-titulo';
  titulo.tabIndex = -1;

  const lienzo = crearElemento('canvas', 'mundo__lienzo');
  lienzo.setAttribute('role', 'img');

  // Región viva para lectores de pantalla
  const { region, anunciar } = crearAnunciador(textos.anuncios);

  // Esquina para que entren más jugadores
  const esquina = crearElemento('aside', 'mundo__esquina panel');
  esquina.setAttribute('aria-label', textos.esquinaUnirse);
  const imagenQr = crearElemento('img', 'mundo__qr');
  Object.assign(imagenQr, { src: qr, alt: `${textos.altQr} ${codigo}`, width: tamanoQr.esquina, height: tamanoQr.esquina });
  const datos = crearElemento('div');
  datos.append(crearElemento('p', 'mundo__etiqueta', textos.etiquetaUnirse), crearElemento('p', 'mundo__codigo', codigo));
  esquina.append(imagenQr, datos);

  elemento.append(titulo, lienzo, region, esquina);
  return { elemento, lienzo, titulo, anunciar };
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

// Anuncia el mensaje cuando una burbuja aparece; olvida a los jugadores que ya no están
function anunciarMensajes(jugadores, burbujas, datosJugadores, textos, anunciar) {
  const presentes = new Set(jugadores.map((jugador) => jugador.id));
  [...burbujas.keys()].forEach((id) => presentes.has(id) || burbujas.delete(id));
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

// Sigue la preferencia de movimiento reducido del sistema
function seguirMovimientoReducido() {
  const consulta = window.matchMedia('(prefers-reduced-motion: reduce)');
  const estado = { activo: consulta.matches };
  consulta.addEventListener('change', (evento) => {
    estado.activo = evento.matches;
  });
  return estado;
}

// Personajes conocidos con su posición suavizada, lado al que miran, animación y suelo bajo los pies
function crearPreparador(bloques, interpolador, datosJugadores, pasos, movimientoReducido) {
  const movimientos = crearSeguidorMovimiento(pasos);
  const animaciones = crearSeguidorAnimacion();
  return (ahora) => {
    const segundos = ahora / 1000;
    const visibles = interpolador.posiciones(ahora).filter((jugador) => datosJugadores.has(jugador.id));
    const ids = new Set(visibles.map((jugador) => jugador.id));
    movimientos.olvidarAusentes(ids);
    animaciones.olvidarAusentes(ids);
    return visibles.map((jugador) => {
      const suelo = bloqueBajo(bloques, jugador.x, jugador.y, jugador.z)?.alto ?? 0;
      const { mirarIzquierda, deEspaldas, moviendose } = movimientos.actualizar(jugador);
      const estado = { accion: jugador.accion, corriendo: jugador.corriendo, moviendose, enAire: estaEnElAire(jugador.z, suelo) };
      return {
        ...jugador,
        ...datosJugadores.get(jugador.id),
        mirarIzquierda,
        deEspaldas,
        ...animaciones.actualizar(jugador.id, elegirAnimacion(estado), segundos),
        movimientoReducido: movimientoReducido.activo,
        suelo,
      };
    });
  };
}

// Bloques y personajes juntos, de atrás hacia delante; los globos van encima de todo
function dibujarEscena(ctx, { bloques, mensajes }, medidas, personajes) {
  dibujarSala(ctx, medidas);
  ordenarObjetos(bloques, personajes).forEach((objeto) => {
    if (objeto.tipo === 'bloque') dibujarBloque(ctx, objeto.bloque, medidas);
    else dibujarJugador(ctx, objeto.personaje, medidas);
  });
  personajes.forEach((personaje) => dibujarGlobos(ctx, personaje, medidas, mensajes));
}

function animar(lienzo, escena, interpolador, datosJugadores, pasos) {
  const ctx = lienzo.getContext('2d');
  const movimientoReducido = seguirMovimientoReducido();
  const preparar = crearPreparador(escena.bloques, interpolador, datosJugadores, pasos, movimientoReducido);

  function cuadro(ahora) {
    const { ancho, alto, escala } = ajustarLienzo(lienzo);
    ctx.setTransform(escala, 0, 0, escala, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    dibujarEscena(ctx, escena, calcularMedidas(ancho, alto, escena.baldosas), preparar(ahora));
    requestAnimationFrame(cuadro);
  }

  requestAnimationFrame(cuadro);
}
