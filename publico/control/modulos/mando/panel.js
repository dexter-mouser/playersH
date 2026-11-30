// Panel modal accesible con <dialog>: Escape lo cierra y el foco vuelve al botón que lo abrió
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearIconoAccion } from '/control/modulos/mando/iconos.js';

let contador = 0;

// Devuelve el diálogo y su cuerpo vacío; también se cierra al tocar fuera o con el botón de cerrar
export function crearPanel(titulo, textoCerrar) {
  contador += 1;
  const dialogo = crearElemento('dialog', 'mando__panel');
  const idTitulo = `mando-panel-${contador}`;
  dialogo.setAttribute('aria-labelledby', idTitulo);

  const contenido = crearElemento('div', 'mando__panel-contenido');
  const cabecera = crearElemento('div', 'mando__panel-cabecera');
  const encabezado = crearElemento('h2', 'mando__panel-titulo', titulo);
  encabezado.id = idTitulo;
  const cerrar = crearElemento('button', 'mando__panel-cerrar');
  cerrar.type = 'button';
  cerrar.setAttribute('aria-label', textoCerrar);
  cerrar.append(crearIconoAccion('cerrar', 'icono mando__panel-icono'));
  cerrar.addEventListener('click', () => dialogo.close());
  cabecera.append(encabezado, cerrar);

  const cuerpo = crearElemento('div', 'mando__panel-cuerpo');
  contenido.append(cabecera, cuerpo);
  dialogo.append(contenido);
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
  return { dialogo, cuerpo };
}
