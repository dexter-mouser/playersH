import { crearElemento } from '/nucleo/servicios/dom.js';

// Región viva para lectores de pantalla: anuncia textos de plantillas como «{nombre} entró»
export function crearAnunciador(plantillas) {
  const region = crearElemento('p', 'solo-lectores');
  region.setAttribute('aria-live', 'polite');

  function anunciar(clave, valores = {}) {
    region.textContent = rellenar(plantillas[clave] ?? '', valores);
  }

  return { region, anunciar };
}

export function rellenar(plantilla, valores) {
  return plantilla.replace(/\{(\w+)\}/g, (_, nombre) => valores[nombre] ?? '');
}
