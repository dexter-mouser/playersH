import { pedir } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { rellenar } from '/nucleo/servicios/anunciador.js';

// Botón para expulsar a un jugador: el primer clic pide confirmar y el segundo expulsa.
// La confirmación se cancela con Escape, al perder el foco o pasado el tiempo de espera
export function crearBotonExpulsar(jugador, { textos, esperaMs, anunciar }) {
  const boton = crearElemento('button', 'boton boton--peligro jugador__expulsar', textos.expulsar);
  boton.type = 'button';
  const valores = { nombre: jugador.nombre };
  const etiqueta = rellenar(textos.etiquetaExpulsar, valores);
  const etiquetaConfirmar = rellenar(textos.anuncios.confirmarExpulsar, valores);
  boton.setAttribute('aria-label', etiqueta);
  let temporizador = null;
  let estaEnCurso = false;

  function estaConfirmando() {
    return boton.classList.contains('jugador__expulsar--confirmar');
  }

  function restablecer() {
    clearTimeout(temporizador);
    boton.classList.remove('jugador__expulsar--confirmar');
    boton.textContent = textos.expulsar;
    boton.setAttribute('aria-label', etiqueta);
  }

  function pedirConfirmacion() {
    boton.classList.add('jugador__expulsar--confirmar');
    boton.textContent = textos.confirmarExpulsar;
    boton.setAttribute('aria-label', etiquetaConfirmar);
    anunciar('confirmarExpulsar', valores);
    temporizador = setTimeout(restablecer, esperaMs);
  }

  async function expulsar() {
    restablecer();
    estaEnCurso = true;
    boton.setAttribute('aria-disabled', 'true');
    const respuesta = await pedir('sala:expulsar', { id: jugador.id });
    if (respuesta.ok) return;
    estaEnCurso = false;
    boton.removeAttribute('aria-disabled');
  }

  boton.addEventListener('click', () => {
    if (estaEnCurso) return;
    if (estaConfirmando()) expulsar();
    else pedirConfirmacion();
  });
  boton.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && estaConfirmando()) restablecer();
  });
  boton.addEventListener('focusout', () => {
    if (estaConfirmando()) restablecer();
  });

  return boton;
}
