import { crearElemento } from '/nucleo/servicios/dom.js';

// Iconos SVG en línea (currentColor); se crean con nodos, nunca con innerHTML.
// Cada módulo pasa sus propios trazos (atributo d de cada path, en una caja de 24 × 24)
const ESPACIO_SVG = 'http://www.w3.org/2000/svg';

const TRAZO_ERROR = ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 7v6', 'M12 16.5v0.5'];

export function crearIcono(trazos, { clase = 'icono', grosor = 3 } = {}) {
  const svg = document.createElementNS(ESPACIO_SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', clase);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('stroke-width', String(grosor));
  svg.setAttribute('stroke-linecap', 'square');
  svg.setAttribute('stroke-linejoin', 'miter');
  for (const d of trazos) {
    const ruta = document.createElementNS(ESPACIO_SVG, 'path');
    ruta.setAttribute('d', d);
    svg.append(ruta);
  }
  return svg;
}

// Región de error siempre presente (para que los lectores anuncien al rellenarla)
export function crearAvisoError(id) {
  const aviso = crearElemento('p', 'aviso-error');
  if (id) aviso.id = id;
  aviso.setAttribute('role', 'alert');
  return aviso;
}

// Muestra un mensaje con icono en un aviso de error; un texto vacío lo limpia
export function ponerError(aviso, mensaje) {
  if (!mensaje) {
    aviso.replaceChildren();
    return;
  }
  aviso.replaceChildren(crearIcono(TRAZO_ERROR), crearElemento('span', null, mensaje));
}
