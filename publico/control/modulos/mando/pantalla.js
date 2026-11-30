// Pantalla completa: oculta la barra del navegador y, si se puede, fija el horizontal
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearIconoAccion } from '/control/modulos/mando/iconos.js';

const sePuede = () => document.fullscreenEnabled === true;
const estaEnPantallaCompleta = () => document.fullscreenElement !== null;

// Devuelve el botón con icono y texto, o null si el navegador no admite pantalla completa (p. ej. Safari en iPhone)
export function crearBotonPantallaCompleta(texto) {
  if (!sePuede()) return null;
  const boton = crearElemento('button', 'mando__opcion');
  boton.type = 'button';
  boton.setAttribute('aria-pressed', 'false');
  boton.append(crearIconoAccion('pantallaCompleta', 'icono mando__opcion-icono'), crearElemento('span', null, texto));

  boton.addEventListener('click', async () => {
    try {
      if (estaEnPantallaCompleta()) {
        await document.exitFullscreen();
        return;
      }
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape').catch(() => {});
    } catch (error) {
      console.error('No se pudo cambiar la pantalla completa:', error);
    }
  });

  const sincronizar = () => boton.setAttribute('aria-pressed', String(estaEnPantallaCompleta()));
  document.addEventListener('fullscreenchange', sincronizar);
  const limpiar = () => document.removeEventListener('fullscreenchange', sincronizar);
  return { boton, limpiar };
}
