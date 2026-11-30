// Paso «Tu personaje»: vista previa y elección del aspecto antes de unirse a la sala
import { pedir } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearIcono, crearAvisoError, ponerError } from '/nucleo/servicios/iconos.js';
import { rellenar } from '/nucleo/servicios/anunciador.js';
import { TRAZOS } from '/control/modulos/entrada/iconos.js';
import { crearVistaPrevia } from '/control/modulos/entrada/previa.js';
import { aspectoInicial, guardarAspecto, desplazarIndice } from '/control/modulos/entrada/aspecto.js';
import { esErrorDeCampo } from '/control/modulos/entrada/formulario.js';

// Botón de flecha de una fila; el nombre accesible incluye la parte («Pelo anterior»)
function crearFlecha(trazos, nombreAccesible) {
  const boton = crearElemento('button', 'boton fila__flecha');
  boton.type = 'button';
  boton.setAttribute('aria-label', nombreAccesible);
  boton.append(crearIcono(trazos));
  return boton;
}

// Nombre visible del color elegido; si falta el nombre, «n de total»
function nombreDeOpcion(parte, indice, lista, { textos, nombresColores }) {
  return nombresColores[parte.lista]?.[indice] ?? rellenar(textos.opcionDeTotal, { n: indice + 1, total: lista.length });
}

// Valor de la fila: «Parte: Nombre» para el lector de pantalla y, a la vista, muestra de color y nombre
function pintarValor(valor, parte, lista, indice, configuracion) {
  const nodos = [crearElemento('span', 'solo-lectores', `${parte.etiqueta}: `)];
  const muestra = crearElemento('span', 'fila__muestra');
  muestra.style.setProperty('--muestra', lista[indice]);
  nodos.push(muestra, crearElemento('span', 'fila__nombre', nombreDeOpcion(parte, indice, lista, configuracion)));
  valor.replaceChildren(...nodos);
}

// Fila de una parte: etiqueta, flecha anterior, valor y flecha siguiente
function crearFila(parte, opciones, configuracion, aspecto, alCambiar) {
  const { textos } = configuracion;
  const lista = opciones[parte.lista];
  const fila = crearElemento('div', 'fila');
  fila.setAttribute('role', 'group');
  const etiqueta = crearElemento('span', 'fila__etiqueta', parte.etiqueta);
  etiqueta.id = `personaje-${parte.clave}`;
  fila.setAttribute('aria-labelledby', etiqueta.id);
  const valor = crearElemento('span', 'fila__valor');
  valor.setAttribute('aria-live', 'polite');
  valor.setAttribute('aria-atomic', 'true');
  const anterior = crearFlecha(TRAZOS.izquierda, `${parte.etiqueta} ${textos.anterior}`);
  const siguiente = crearFlecha(TRAZOS.derecha, `${parte.etiqueta} ${textos.siguienteOpcion}`);

  const pintar = () => pintarValor(valor, parte, lista, aspecto[parte.clave], configuracion);
  function mover(paso) {
    aspecto[parte.clave] = desplazarIndice(aspecto[parte.clave], paso, lista.length);
    pintar();
    alCambiar();
  }
  anterior.addEventListener('click', () => mover(-1));
  siguiente.addEventListener('click', () => mover(1));

  pintar();
  fila.append(etiqueta, anterior, valor, siguiente);
  return fila;
}

function crearVista(textos) {
  const seccion = crearElemento('section', 'entrada entrada--personaje');
  seccion.setAttribute('aria-labelledby', 'personaje-titulo');
  const titulo = crearElemento('h1', 'entrada__titulo', textos.tituloPersonaje);
  titulo.id = 'personaje-titulo';
  titulo.tabIndex = -1;

  const escena = crearElemento('div', 'panel personaje__escena');
  const canvas = crearElemento('canvas', 'personaje__canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', textos.vistaPrevia);
  escena.append(canvas);

  const controles = crearElemento('div', 'panel personaje__controles');
  const error = crearAvisoError();

  const acciones = crearElemento('div', 'personaje__acciones');
  const volver = crearElemento('button', 'boton', textos.volver);
  volver.type = 'button';
  const entrar = crearElemento('button', 'boton boton--principal', textos.entrar);
  entrar.type = 'button';
  acciones.append(volver, entrar);

  seccion.append(titulo, escena, controles, error, acciones);
  return { seccion, titulo, canvas, controles, error, volver, entrar };
}

// Botón «Entrar»: une a la sala con el aspecto elegido
function enlazarEntrar(vista, datos, aspecto, configuracion, { alEntrar, alFallar }) {
  const { textos, partesAspecto } = configuracion;

  // aria-disabled (no disabled) para no perder el foco mientras se espera la respuesta
  const estaOcupado = () => vista.entrar.getAttribute('aria-disabled') === 'true';
  function bloquear(estaBloqueado) {
    [vista.entrar, vista.volver].forEach((boton) =>
      estaBloqueado ? boton.setAttribute('aria-disabled', 'true') : boton.removeAttribute('aria-disabled'),
    );
    vista.entrar.textContent = estaBloqueado ? textos.entrando : textos.entrar;
  }

  vista.entrar.addEventListener('click', async () => {
    if (estaOcupado()) return;
    ponerError(vista.error, '');
    bloquear(true);
    const { codigo, nombre, color } = datos;
    const respuesta = await pedir('sala:unirse', { codigo, nombre, color, aspecto: { ...aspecto } });
    bloquear(false);

    if (respuesta.ok) {
      guardarAspecto(aspecto, partesAspecto);
      alEntrar(respuesta);
    } else if (esErrorDeCampo(respuesta.error)) {
      alFallar(respuesta.error);
    } else {
      ponerError(vista.error, textos.errores[respuesta.error] ?? textos.errores.interno);
    }
  });
}

// datos: { codigo, nombre, color, hexColor, opciones }
// alVolver(): al formulario; alEntrar(respuesta): unido; alFallar(error): error de campo del servidor
export function mostrarPersonaje({ raiz, configuracion }, datos, { alVolver, alEntrar, alFallar }) {
  const { textos, partesAspecto, previa: medidas } = configuracion;
  const vista = crearVista(textos);
  raiz.replaceChildren(vista.seccion);
  vista.titulo.focus();

  const aspecto = aspectoInicial(partesAspecto, datos.opciones);
  const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const previa = crearVistaPrevia(vista.canvas, {
    opciones: datos.opciones,
    hexJugador: datos.hexColor,
    movimientoReducido,
    medidas,
  });
  const redibujar = () => previa.dibujar({ ...aspecto });

  vista.controles.append(
    ...partesAspecto.map((parte) => crearFila(parte, datos.opciones, configuracion, aspecto, redibujar)),
  );
  redibujar();

  vista.volver.addEventListener('click', () => {
    if (vista.volver.getAttribute('aria-disabled') !== 'true') alVolver();
  });
  enlazarEntrar(vista, datos, aspecto, configuracion, { alEntrar, alFallar });
}
