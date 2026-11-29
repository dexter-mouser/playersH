import { socket, pedir } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';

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

      const { textos } = configuracion;
      const vista = crearVista(respuesta, configuracion);
      raiz.replaceChildren(vista.elemento);
      vista.titulo.focus();
      let jugadores = [];

      socket.on('sala:actualizada', (datos) => {
        jugadores = datos.jugadores;
        vista.mostrarJugadores(jugadores);
        eventos.emitir('sala:jugadores', { jugadores });
      });
      socket.on('jugador:entrada', (entrada) => vista.mostrarEntrada(entrada));
      socket.on('sala:cuenta', ({ segundos }) => vista.iniciarCuenta(segundos));
      socket.on('sala:cuenta-cancelada', () => vista.cancelarCuenta(true));

      // Al empezar, el módulo mundo toma la pantalla
      socket.on('sala:empieza', () => {
        vista.cancelarCuenta();
        const { codigo, qr, colores, baldosas, bloques } = respuesta;
        eventos.emitir('sala:empezada', { codigo, qr, colores, baldosas, bloques, jugadores });
      });
      eventos.emitir('sala:creada', { codigo: respuesta.codigo });
    });
  },
};

function crearVista({ codigo, urlControl, qr, maxJugadores, colores }, { textos, tamanoQr }) {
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
  imagenQr.width = tamanoQr.sala;
  imagenQr.height = tamanoQr.sala;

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

  // Aviso de Listo y cuenta atrás; el número cambia cada segundo y no se lee, lo anuncia la región viva
  const aviso = crearElemento('p', 'sala__aviso', textos.avisoListo);
  const anuncios = crearElemento('p', 'solo-lectores');
  anuncios.setAttribute('aria-live', 'polite');

  elemento.append(titulo, union, subtitulo, lista, aviso, anuncios);
  const anunciar = (clave, valores = {}) => {
    anuncios.textContent = textos.anuncios[clave].replace(/{(w+)}/g, (_, nombre) => valores[nombre] ?? '');
  };

  const hexPorColor = new Map(colores.map((color) => [color.id, color.hex]));
  let temporizadorCuenta = null;

  let anteriores = new Map();

  function mostrarJugadores(jugadores) {
    anunciarCambios(anteriores, jugadores, anunciar);
    anteriores = new Map(jugadores.map((jugador) => [jugador.id, jugador]));
    contador.textContent = `${jugadores.length}/${maxJugadores}`;
    const puestos = Array.from({ length: maxJugadores }, (_, indice) => {
      const jugador = jugadores[indice];
      return jugador ? crearPuesto(jugador, hexPorColor, textos) : crearPuestoLibre(textos.puestoLibre);
    });
    lista.replaceChildren(...puestos);
  }

  function iniciarCuenta(segundos) {
    let restantes = segundos;
    aviso.classList.add('sala__aviso--cuenta');
    aviso.setAttribute('aria-hidden', 'true');
    anunciar('cuenta', { segundos });
    aviso.textContent = `${textos.empiezaEn} ${restantes}`;
    clearInterval(temporizadorCuenta);
    temporizadorCuenta = setInterval(() => {
      restantes -= 1;
      if (restantes > 0) aviso.textContent = `${textos.empiezaEn} ${restantes}`;
    }, 1000);
  }

  function cancelarCuenta(avisar = false) {
    clearInterval(temporizadorCuenta);
    aviso.classList.remove('sala__aviso--cuenta');
    aviso.removeAttribute('aria-hidden');
    if (avisar) anunciar('cuentaCancelada');
    aviso.textContent = textos.avisoListo;
  }

  // Prueba del mando: el punto sigue al joystick y el puesto se ilumina con cualquier botón
  function mostrarEntrada({ id, x, y, botones }) {
    const puesto = lista.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!puesto) return;
    puesto.style.setProperty('--x', x);
    puesto.style.setProperty('--y', y);
    puesto.classList.toggle('jugador--pulsando', Object.values(botones ?? {}).some(Boolean));
  }

  mostrarJugadores([]);
  return { elemento, titulo, mostrarJugadores, mostrarEntrada, iniciarCuenta, cancelarCuenta };
}

// Anuncia quién entra, queda listo, se desconecta o vuelve
function anunciarCambios(anteriores, jugadores, anunciar) {
  jugadores.forEach((jugador) => {
    const previo = anteriores.get(jugador.id);
    const valores = { nombre: jugador.nombre };
    if (!previo) anunciar('entro', valores);
    else if (previo.conectado && !jugador.conectado) anunciar('desconectado', valores);
    else if (!previo.conectado && jugador.conectado) anunciar('volvio', valores);
    else if (!previo.listo && jugador.listo) anunciar('listo', valores);
  });
}

function crearPuesto(jugador, hexPorColor, textos) {
  const puesto = crearElemento('li', claseDePuesto(jugador));
  puesto.dataset.id = jugador.id;
  puesto.style.setProperty('--color-jugador', hexPorColor.get(jugador.color));
  const aro = crearElemento('span', 'jugador__aro');
  aro.append(crearElemento('span', 'jugador__punto'));
  const estado = crearElemento('span', 'jugador__estado', textoDeEstado(jugador, textos));
  puesto.append(aro, crearElemento('span', 'jugador__nombre', jugador.nombre), estado);
  return puesto;
}

function claseDePuesto(jugador) {
  if (!jugador.conectado) return 'jugador jugador--desconectado';
  return jugador.listo ? 'jugador jugador--listo' : 'jugador';
}

function textoDeEstado(jugador, textos) {
  if (!jugador.conectado) return textos.desconectado;
  return jugador.listo ? textos.listo : textos.esperando;
}

function crearPuestoLibre(texto) {
  const puesto = crearElemento('li', 'jugador jugador--libre');
  puesto.append(crearElemento('span', 'jugador__aro'), crearElemento('span', 'jugador__nombre', texto));
  return puesto;
}
