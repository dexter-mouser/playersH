import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearIcono } from '/nucleo/servicios/iconos.js';
import { crearBotonExpulsar } from '/anfitrion/modulos/sala/expulsar.js';
import { crearRetrato } from '/anfitrion/modulos/sala/retrato.js';

// Trazos de los iconos de estado (rejilla de 24 px); la clave coincide con el texto de config
const TRAZOS_ESTADO = {
  listo: ['M4 12.5l5 5L20 6.5'],
  esperando: ['M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16z', 'M12 8v4.5l3 2'],
  desconectado: ['M9 3v5', 'M15 3v5', 'M6 8h12v3a6 6 0 0 1-12 0z', 'M12 17v4'],
};

// Sincroniza los puestos de la lista con los jugadores: actualiza los que siguen, crea los
// que entran y quita los que salen, sin recrear los demás (así conservan el foco y la confirmación)
export function reconciliarPuestos(lista, jugadores, maxJugadores, contexto) {
  const existentes = new Map();
  const libres = [];
  for (const puesto of lista.children) {
    if (puesto.dataset.id) existentes.set(puesto.dataset.id, puesto);
    else libres.push(puesto);
  }

  const ids = new Set(jugadores.map((jugador) => jugador.id));
  let teniaFoco = false;
  for (const [id, puesto] of existentes) {
    if (ids.has(id)) continue;
    teniaFoco ||= puesto.contains(document.activeElement);
    puesto.remove();
    existentes.delete(id);
  }

  const deseados = Array.from({ length: maxJugadores }, (_, indice) => {
    const jugador = jugadores[indice];
    if (!jugador) return libres.pop() ?? crearPuestoLibre(contexto.textos.puestoLibre);
    const puesto = existentes.get(jugador.id);
    if (!puesto) return crearPuesto(jugador, contexto);
    actualizarPuesto(puesto, jugador, contexto);
    return puesto;
  });
  libres.forEach((puesto) => puesto.remove());

  deseados.forEach((puesto, indice) => {
    if (lista.children[indice] !== puesto) lista.insertBefore(puesto, lista.children[indice] ?? null);
  });
  if (teniaFoco) contexto.devolverFoco();
}

function crearPuesto(jugador, contexto) {
  const { textos, esperaConfirmacionMs, anunciar } = contexto;
  const puesto = crearElemento('li', 'jugador');
  puesto.dataset.id = jugador.id;

  // Retrato: aro en el suelo, personaje encima y punto del joystick al lado
  const retrato = crearElemento('div', 'jugador__retrato');
  const mando = crearElemento('span', 'jugador__mando');
  mando.append(crearElemento('span', 'jugador__punto'));
  retrato.append(crearElemento('span', 'jugador__aro'), crearRetrato(jugador, contexto.aspecto, contexto.vistaPrevia), mando);

  const nombre = crearElemento('p', 'jugador__nombre');
  nombre.append(crearElemento('span', 'jugador__marca'), crearElemento('span', 'jugador__texto'));
  const estado = crearElemento('span', 'jugador__estado');
  const boton = crearBotonExpulsar(jugador, { textos, esperaMs: esperaConfirmacionMs, anunciar });
  puesto.append(retrato, nombre, estado, boton);

  puesto.dataset.aspecto = JSON.stringify(jugador.aspecto ?? null);
  actualizarPuesto(puesto, jugador, contexto);
  return puesto;
}

// Pone al día clase, color, nombre, estado y retrato del puesto de un jugador
function actualizarPuesto(puesto, jugador, contexto) {
  puesto.classList.toggle('jugador--desconectado', !jugador.conectado);
  puesto.classList.toggle('jugador--listo', jugador.conectado && jugador.listo);
  puesto.style.setProperty('--color-jugador', contexto.hexPorColor.get(jugador.color));

  const texto = puesto.querySelector('.jugador__texto');
  if (texto.textContent !== jugador.nombre) texto.textContent = jugador.nombre;

  const clave = nombreDeEstado(jugador);
  const estado = puesto.querySelector('.jugador__estado');
  if (estado.dataset.estado !== clave) {
    estado.dataset.estado = clave;
    estado.replaceChildren(crearIcono(TRAZOS_ESTADO[clave], { grosor: 2.5 }), contexto.textos[clave]);
  }

  // El retrato solo se redibuja si cambió el aspecto
  const aspecto = JSON.stringify(jugador.aspecto ?? null);
  if (puesto.dataset.aspecto !== aspecto) {
    puesto.dataset.aspecto = aspecto;
    puesto.querySelector('.jugador__lienzo').replaceWith(crearRetrato(jugador, contexto.aspecto, contexto.vistaPrevia));
  }
}

// Clave de estado: coincide con el icono y con el texto de config
function nombreDeEstado(jugador) {
  if (!jugador.conectado) return 'desconectado';
  return jugador.listo ? 'listo' : 'esperando';
}

function crearPuestoLibre(texto) {
  const puesto = crearElemento('li', 'jugador jugador--libre');
  const retrato = crearElemento('div', 'jugador__retrato');
  retrato.append(crearElemento('span', 'jugador__aro'));
  puesto.append(retrato, crearElemento('p', 'jugador__nombre', texto));
  return puesto;
}
