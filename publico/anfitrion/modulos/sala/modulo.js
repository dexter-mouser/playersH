import { socket, pedir } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearAnunciador, rellenar } from '/nucleo/servicios/anunciador.js';
import { reconciliarPuestos } from '/anfitrion/modulos/sala/puestos.js';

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
        const { codigo, qr, colores, baldosas, bloques, aspecto } = respuesta;
        eventos.emitir('sala:empezada', {
          codigo,
          qr,
          colores,
          baldosas,
          bloques,
          jugadores,
          opcionesAspecto: aspecto,
        });
      });
      eventos.emitir('sala:creada', { codigo: respuesta.codigo });
    });
  },
};

function crearVista(respuesta, configuracion) {
  const { textos } = configuracion;
  const elemento = crearElemento('section', 'sala');
  const { region, anunciar } = crearAnunciador(textos.anuncios);
  const union = crearPanelUnion(respuesta, configuracion);
  const jugadores = crearPanelJugadores(respuesta, configuracion, anunciar);
  const cuenta = crearPanelCuenta(textos, anunciar);
  elemento.append(union.elemento, jugadores.elemento, cuenta.elemento, region);

  jugadores.mostrar([]);
  return {
    elemento,
    titulo: union.titulo,
    mostrarJugadores: jugadores.mostrar,
    mostrarEntrada: jugadores.mostrarEntrada,
    iniciarCuenta: cuenta.iniciar,
    cancelarCuenta: cuenta.cancelar,
  };
}

// Panel izquierdo: QR, código y dirección
function crearPanelUnion({ codigo, urlControl, qr }, { textos, tamanoQr }) {
  const elemento = crearElemento('div', 'panel sala__union');
  const titulo = crearElemento('h1', 'panel__titulo sala__titulo', textos.tituloSala);
  titulo.tabIndex = -1;
  const marcoQr = crearElemento('div', 'sala__marco-qr');
  const imagenQr = crearElemento('img', 'sala__qr');
  imagenQr.src = qr;
  imagenQr.alt = `${textos.altQr} ${codigo}`;
  imagenQr.width = tamanoQr.sala;
  imagenQr.height = tamanoQr.sala;
  marcoQr.append(imagenQr);
  elemento.append(
    titulo,
    marcoQr,
    crearElemento('p', 'sala__etiqueta', textos.etiquetaCodigo),
    crearElemento('p', 'sala__codigo', codigo),
    crearElemento('p', 'sala__url', urlControl),
    crearElemento('p', 'sala__instrucciones', textos.instruccionesSala),
  );
  return { elemento, titulo };
}

// Panel derecho: puestos de jugadores, con el contador fuera del título
function crearPanelJugadores({ maxJugadores, colores, aspecto }, { textos, vistaPrevia, esperaConfirmacionExpulsarMs }, anunciar) {
  const elemento = crearElemento('div', 'panel sala__panel-jugadores');
  const cabecera = crearElemento('div', 'sala__cabecera');
  const subtitulo = crearElemento('h2', 'panel__titulo sala__subtitulo', textos.jugadores);
  subtitulo.tabIndex = -1;
  const contador = crearElemento('p', 'sala__contador');
  cabecera.append(subtitulo, contador);
  const lista = crearElemento('ul', 'sala__jugadores');
  elemento.append(cabecera, lista);

  const contexto = {
    textos,
    aspecto,
    vistaPrevia,
    anunciar,
    esperaConfirmacionMs: esperaConfirmacionExpulsarMs,
    hexPorColor: new Map(colores.map((color) => [color.id, color.hex])),
    // Si el puesto con el foco sale, el foco pasa al título del panel
    devolverFoco: () => subtitulo.focus(),
  };
  let anteriores = new Map();

  function mostrar(jugadores) {
    anunciarCambios(anteriores, jugadores, anunciar);
    anteriores = new Map(jugadores.map((jugador) => [jugador.id, jugador]));
    contador.textContent = rellenar(textos.contadorJugadores, { cantidad: jugadores.length, maximo: maxJugadores });
    reconciliarPuestos(lista, jugadores, maxJugadores, contexto);
  }

  // Prueba del mando: el punto sigue al joystick y el puesto se ilumina con cualquier botón
  function mostrarEntrada({ id, x, y, botones }) {
    const puesto = lista.querySelector(`[data-id="${CSS.escape(id)}"]`);
    if (!puesto) return;
    puesto.style.setProperty('--x', x);
    puesto.style.setProperty('--y', y);
    puesto.classList.toggle('jugador--pulsando', Object.values(botones ?? {}).some(Boolean));
  }

  return { elemento, mostrar, mostrarEntrada };
}

// Aviso de Listo y cuenta atrás; el número cambia cada segundo y no se lee, lo anuncia la región viva
function crearPanelCuenta(textos, anunciar) {
  const elemento = crearElemento('div', 'panel sala__panel-aviso');
  const aviso = crearElemento('p', 'sala__aviso', textos.avisoListo);
  elemento.append(aviso);
  let temporizador = null;

  function iniciar(segundos) {
    let restantes = segundos;
    elemento.classList.add('sala__panel-aviso--cuenta');
    aviso.classList.add('sala__aviso--cuenta');
    aviso.setAttribute('aria-hidden', 'true');
    anunciar('cuenta', { segundos });
    aviso.textContent = `${textos.empiezaEn} ${restantes}`;
    clearInterval(temporizador);
    temporizador = setInterval(() => {
      restantes -= 1;
      if (restantes > 0) aviso.textContent = `${textos.empiezaEn} ${restantes}`;
    }, 1000);
  }

  function cancelar(avisar = false) {
    clearInterval(temporizador);
    elemento.classList.remove('sala__panel-aviso--cuenta');
    aviso.classList.remove('sala__aviso--cuenta');
    aviso.removeAttribute('aria-hidden');
    if (avisar) anunciar('cuentaCancelada');
    aviso.textContent = textos.avisoListo;
  }

  return { elemento, iniciar, cancelar };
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
