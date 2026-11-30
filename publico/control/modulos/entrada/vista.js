// Construcción del formulario de entrada y de la pantalla "dentro"
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearIcono, crearAvisoError } from '/nucleo/servicios/iconos.js';
import { TRAZOS } from '/control/modulos/entrada/iconos.js';

function crearCampo({ id, etiqueta, entrada }) {
  const campo = crearElemento('div', 'campo');
  const label = crearElemento('label', 'campo__etiqueta', etiqueta);
  label.htmlFor = id;
  const error = crearAvisoError(`${id}-error`);
  entrada.id = id;
  entrada.classList.add('campo-texto');
  entrada.setAttribute('aria-describedby', error.id);
  campo.append(label, entrada, error);
  return { campo, error };
}

function crearCampoCodigo({ textos, longitudCodigo }, codigoInicial) {
  const codigo = document.createElement('input');
  Object.assign(codigo, { name: 'codigo', value: codigoInicial, maxLength: longitudCodigo, autocomplete: 'off' });
  codigo.setAttribute('autocapitalize', 'characters');
  codigo.setAttribute('spellcheck', 'false');
  codigo.classList.add('entrada__codigo');
  return { codigo, ...crearCampo({ id: 'entrada-codigo', etiqueta: textos.etiquetaCodigo, entrada: codigo }) };
}

function crearCampoNombre({ textos, longitudMaxNombre }, nombreInicial) {
  const nombre = document.createElement('input');
  Object.assign(nombre, { name: 'nombre', value: nombreInicial, maxLength: longitudMaxNombre, autocomplete: 'nickname' });
  return { nombre, ...crearCampo({ id: 'entrada-nombre', etiqueta: textos.etiquetaNombre, entrada: nombre }) };
}

function crearGrupoColor(textos) {
  const grupo = crearElemento('fieldset', 'colores');
  grupo.append(crearElemento('legend', 'campo__etiqueta', textos.leyendaColor));
  const opciones = crearElemento('div', 'colores__opciones');
  // Las fichas aparecen al completar el código: se anuncian para el lector de pantalla
  opciones.setAttribute('aria-live', 'polite');
  const error = crearAvisoError('entrada-color-error');
  grupo.setAttribute('aria-describedby', error.id);
  grupo.append(opciones, error);
  return { grupo, opciones, error };
}

export function crearFormulario(configuracion, codigoInicial, nombreInicial = '') {
  const { textos } = configuracion;
  const seccion = crearElemento('section', 'entrada');
  seccion.setAttribute('aria-labelledby', 'entrada-titulo');
  const titulo = crearElemento('h1', 'entrada__titulo', textos.titulo);
  titulo.id = 'entrada-titulo';

  const formulario = crearElemento('form', 'entrada__formulario panel');
  formulario.noValidate = true;

  const campoCodigo = crearCampoCodigo(configuracion, codigoInicial);
  const campoNombre = crearCampoNombre(configuracion, nombreInicial);
  const color = crearGrupoColor(textos);
  const boton = crearElemento('button', 'boton boton--principal entrada__boton', textos.siguiente);
  boton.type = 'submit';
  const estado = crearAvisoError();

  formulario.append(campoCodigo.campo, campoNombre.campo, color.grupo, estado, boton);
  seccion.append(titulo, formulario);

  return {
    seccion,
    formulario,
    codigo: campoCodigo.codigo,
    nombre: campoNombre.nombre,
    boton,
    estado,
    opcionesColor: color.opciones,
    campos: { codigo: campoCodigo.codigo, nombre: campoNombre.nombre, color: color.grupo },
    errores: { codigo: campoCodigo.error, nombre: campoNombre.error, color: color.error },
  };
}

// Pinta las fichas de color; los ocupados quedan deshabilitados y tachados.
// Mantiene la elegida actual o, si no hay, la indicada en `elegidoInicial`
export function pintarColores(contenedor, colores, coloresLibres, textos, elegidoInicial) {
  const elegido = contenedor.querySelector('input:checked')?.value ?? elegidoInicial;
  const opciones = colores.map((color) => {
    const etiqueta = crearElemento('label', 'color');
    etiqueta.style.setProperty('--color-jugador', color.hex);
    const radio = document.createElement('input');
    Object.assign(radio, { type: 'radio', name: 'color', value: color.id, className: 'color__radio' });
    radio.disabled = !coloresLibres.includes(color.id);
    radio.checked = color.id === elegido && !radio.disabled;
    const muestra = crearElemento('span', 'color__muestra');
    muestra.append(crearIcono(TRAZOS.check, { clase: 'icono color__check' }));
    const nombre = crearElemento('span', 'color__nombre', color.nombre);
    etiqueta.append(radio, muestra, nombre);
    if (radio.disabled) etiqueta.append(crearElemento('span', 'color__estado', textos.colorOcupado));
    return etiqueta;
  });
  contenedor.replaceChildren(...opciones);
}

export function crearPantallaDentro({ textos }, jugador, hex) {
  const seccion = crearElemento('section', 'entrada entrada--dentro');
  seccion.setAttribute('aria-labelledby', 'dentro-titulo');
  const titulo = crearElemento('h1', 'entrada__titulo', textos.tituloDentro);
  titulo.id = 'dentro-titulo';
  titulo.tabIndex = -1;
  const panel = crearElemento('div', 'panel entrada__dentro');
  const ficha = crearElemento('div', 'ficha');
  if (hex) ficha.style.setProperty('--color-jugador', hex);
  ficha.append(crearElemento('span', 'ficha__aro'), crearElemento('span', 'ficha__nombre', jugador.nombre));
  panel.append(ficha, crearElemento('p', 'entrada__mensaje', textos.mensajeDentro));
  seccion.append(titulo, panel);
  return { seccion, titulo };
}

// Pantalla mientras se recupera el puesto tras recargar
export function crearPantallaReconectando({ textos }) {
  const seccion = crearElemento('section', 'entrada entrada--dentro');
  const panel = crearElemento('div', 'panel entrada__dentro');
  const mensaje = crearElemento('p', 'entrada__mensaje', textos.reconectando);
  mensaje.setAttribute('role', 'status');
  panel.append(mensaje);
  seccion.append(panel);
  return seccion;
}
