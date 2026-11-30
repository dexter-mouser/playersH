// Botón de ajustes (engranaje) y su panel: pantalla completa, vibración y salir de la sala
import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearIconoAccion } from '/control/modulos/mando/iconos.js';
import { crearPanel } from '/control/modulos/mando/panel.js';
import { crearBotonPantallaCompleta } from '/control/modulos/mando/pantalla.js';
import { vibracionActiva, ponerVibracion, vibrar } from '/control/modulos/mando/vibracion.js';

// Interruptor accesible (role="switch") con su estado escrito
function crearInterruptorVibracion(textos, vibracionMs) {
  const boton = crearElemento('button', 'mando__opcion mando__opcion--interruptor');
  boton.type = 'button';
  boton.setAttribute('role', 'switch');
  const estado = crearElemento('span', 'mando__interruptor-estado');
  estado.setAttribute('aria-hidden', 'true'); // aria-checked ya comunica el estado
  boton.append(crearElemento('span', null, textos.vibracion), estado);

  const mostrar = () => {
    boton.setAttribute('aria-checked', String(vibracionActiva()));
    estado.textContent = vibracionActiva() ? textos.activada : textos.desactivada;
  };
  boton.addEventListener('click', () => {
    ponerVibracion(!vibracionActiva());
    mostrar();
    vibrar(vibracionMs); // Si se acaba de activar, confirma con una vibración
  });
  mostrar();
  return boton;
}

// «Salir de la sala» en dos pasos: el primer toque pide confirmar; se anula al cerrar el panel
function crearBotonSalir(textos, alSalir) {
  const boton = crearElemento('button', 'mando__opcion mando__opcion--salir', textos.salirSala);
  boton.type = 'button';
  let confirmando = false;

  function reiniciar() {
    confirmando = false;
    boton.textContent = textos.salirSala;
    boton.classList.remove('mando__opcion--confirmar');
  }

  boton.addEventListener('click', () => {
    if (!confirmando) {
      confirmando = true;
      boton.textContent = textos.confirmarSalir;
      boton.classList.add('mando__opcion--confirmar');
      return;
    }
    reiniciar();
    alSalir();
  });
  return { boton, reiniciar };
}

export function crearAjustes(textos, configuracionMando, alSalir) {
  const boton = crearElemento('button', 'mando__ajustes');
  boton.type = 'button';
  boton.setAttribute('aria-label', textos.ajustes);
  boton.setAttribute('aria-haspopup', 'dialog');
  boton.append(crearIconoAccion('engranaje', 'icono mando__ajustes-icono'));

  const { dialogo, cuerpo } = crearPanel(textos.tituloAjustes, textos.cerrar);
  const pantalla = crearBotonPantallaCompleta(textos.pantallaCompleta);
  const salir = crearBotonSalir(textos, () => {
    dialogo.close();
    alSalir();
  });
  const lista = crearElemento('div', 'mando__ajustes-lista');
  if (pantalla) lista.append(pantalla.boton);
  lista.append(crearInterruptorVibracion(textos, configuracionMando.vibracionMs), salir.boton);
  cuerpo.append(lista);

  dialogo.addEventListener('close', salir.reiniciar);
  boton.addEventListener('click', () => dialogo.showModal());

  const limpiar = () => {
    salir.reiniciar();
    pantalla?.limpiar();
  };
  return { boton, dialogo, limpiar };
}
