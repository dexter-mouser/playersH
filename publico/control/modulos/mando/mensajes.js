// Botón de mensajes bajo el personaje y su panel con los mensajes prescritos (solo con la partida en juego)
import { socket } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearIconoAccion } from '/control/modulos/mando/iconos.js';
import { crearPanel } from '/control/modulos/mando/panel.js';

// El índice de cada mensaje coincide con el de la lista del anfitrión
export function crearMensajes(textos) {
  const boton = crearElemento('button', 'mando__mensajes');
  boton.type = 'button';
  boton.setAttribute('aria-haspopup', 'dialog');
  boton.append(crearIconoAccion('mensajes', 'icono mando__mensajes-icono'), crearElemento('span', null, textos.botonMensajes));

  const { dialogo, cuerpo } = crearPanel(textos.tituloMensajes, textos.cerrar);
  const lista = crearElemento('div', 'mando__mensajes-lista');
  textos.mensajes.forEach((texto, indice) => {
    const opcion = crearElemento('button', 'mando__opcion mando__opcion--mensaje', texto);
    opcion.type = 'button';
    opcion.addEventListener('click', () => {
      socket.emit('control:mensaje', { indice });
      dialogo.close();
    });
    lista.append(opcion);
  });
  cuerpo.append(lista);

  // aria-disabled (no disabled) para que el botón siga enfocable y explique por qué no abre
  function activar(enJuego) {
    boton.setAttribute('aria-disabled', String(!enJuego));
    boton.setAttribute('aria-label', enJuego ? textos.botonMensajes : `${textos.botonMensajes}. ${textos.mensajesSoloEnJuego}`);
    if (!enJuego && dialogo.open) dialogo.close();
  }

  boton.addEventListener('click', () => {
    if (boton.getAttribute('aria-disabled') === 'true' || dialogo.open) return;
    dialogo.showModal();
  });
  activar(false);
  return { boton, dialogo, activar };
}
