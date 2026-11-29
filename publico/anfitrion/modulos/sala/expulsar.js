import { pedir } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { rellenar } from '/nucleo/servicios/anunciador.js';

const ESPERA_CONFIRMACION_MS = 4000;

// Botón para expulsar a un jugador: el primer clic pide confirmar y el segundo expulsa
export function crearBotonExpulsar(jugador, textos) {
  const boton = crearElemento('button', 'jugador__expulsar', textos.expulsar);
  boton.type = 'button';
  boton.setAttribute('aria-label', rellenar(textos.etiquetaExpulsar, { nombre: jugador.nombre }));
  let temporizador = null;

  function restablecer() {
    clearTimeout(temporizador);
    boton.classList.remove('jugador__expulsar--confirmar');
    boton.textContent = textos.expulsar;
  }

  boton.addEventListener('click', async () => {
    if (!boton.classList.contains('jugador__expulsar--confirmar')) {
      boton.classList.add('jugador__expulsar--confirmar');
      boton.textContent = textos.confirmarExpulsar;
      temporizador = setTimeout(restablecer, ESPERA_CONFIRMACION_MS);
      return;
    }
    restablecer();
    boton.disabled = true;
    const respuesta = await pedir('sala:expulsar', { id: jugador.id });
    if (!respuesta.ok) boton.disabled = false;
  });

  return boton;
}
