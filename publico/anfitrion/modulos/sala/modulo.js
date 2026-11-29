import { socket, pedir } from '/nucleo/servicios/conexion.js';

// Sala del anfitrión: muestra QR, código y los puestos de jugadores
export default {
  nombre: 'sala',

  iniciar({ raiz, eventos, configuracion }) {
    eventos.escuchar('inicio:crear-sala', async () => {
      const respuesta = await pedir('sala:crear');
      if (!respuesta.ok) {
        eventos.emitir('sala:error-crear', respuesta.error);
        return;
      }

      const vista = crearVista(respuesta, configuracion.textos);
      raiz.replaceChildren(vista.elemento);
      vista.titulo.focus();
      socket.on('sala:actualizada', ({ jugadores }) => vista.mostrarJugadores(jugadores));
      socket.on('jugador:entrada', (entrada) => vista.mostrarEntrada(entrada));
      eventos.emitir('sala:creada', { codigo: respuesta.codigo });
    });
  },
};

function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function crearVista({ codigo, urlControl, qr, maxJugadores, colores }, textos) {
  const elemento = crearElemento('section', 'sala');
  elemento.setAttribute('aria-labelledby', 'sala-titulo');

  const titulo = crearElemento('h1', 'sala__titulo', textos.tituloSala);
  titulo.id = 'sala-titulo';
  titulo.tabIndex = -1;

  // QR y código
  const union = crearElemento('div', 'sala__union');
  const imagenQr = crearElemento('img', 'sala__qr');
  imagenQr.src = qr;
  imagenQr.alt = `${textos.altQr} ${codigo}`;
  imagenQr.width = 240;
  imagenQr.height = 240;

  const datos = crearElemento('div', 'sala__datos');
  datos.append(
    crearElemento('p', 'sala__etiqueta', textos.etiquetaCodigo),
    crearElemento('p', 'sala__codigo', codigo),
    crearElemento('p', 'sala__url', urlControl),
    crearElemento('p', 'sala__instrucciones', textos.instruccionesSala),
  );
  union.append(imagenQr, datos);

  // Puestos de jugadores
  const subtitulo = crearElemento('h2', 'sala__subtitulo');
  const contador = crearElemento('span', 'sala__contador');
  contador.setAttribute('aria-live', 'polite');
  subtitulo.append(`${textos.jugadores} `, contador);
  const lista = crearElemento('ul', 'sala__jugadores');

  elemento.append(titulo, union, subtitulo, lista);

  const hexPorColor = new Map(colores.map((color) => [color.id, color.hex]));

  function mostrarJugadores(jugadores) {
    contador.textContent = `${jugadores.length}/${maxJugadores}`;
    const puestos = Array.from({ length: maxJugadores }, (_, indice) => {
      const jugador = jugadores[indice];
      return jugador ? crearPuesto(jugador, hexPorColor) : crearPuestoLibre(textos.puestoLibre);
    });
    lista.replaceChildren(...puestos);
  }

  // Prueba del mando: el punto sigue al joystick y el puesto se ilumina con A o B
  function mostrarEntrada({ id, x, y, a, b }) {
    const puesto = lista.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!puesto) return;
    puesto.style.setProperty('--x', x);
    puesto.style.setProperty('--y', y);
    puesto.classList.toggle('jugador--pulsando', a || b);
  }

  mostrarJugadores([]);
  return { elemento, titulo, mostrarJugadores, mostrarEntrada };
}

function crearPuesto(jugador, hexPorColor) {
  const puesto = crearElemento('li', 'jugador');
  puesto.dataset.id = jugador.id;
  puesto.style.setProperty('--color-jugador', hexPorColor.get(jugador.color));
  const aro = crearElemento('span', 'jugador__aro');
  aro.append(crearElemento('span', 'jugador__punto'));
  puesto.append(aro, crearElemento('span', 'jugador__nombre', jugador.nombre));
  return puesto;
}

function crearPuestoLibre(texto) {
  const puesto = crearElemento('li', 'jugador jugador--libre');
  puesto.append(crearElemento('span', 'jugador__aro'), crearElemento('span', 'jugador__nombre', texto));
  return puesto;
}
