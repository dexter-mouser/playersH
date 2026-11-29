import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearAnunciador } from '/nucleo/servicios/anunciador.js';
import { crearAvisoError, ponerError } from '/nucleo/servicios/iconos.js';
import { crearLogoBaldosa } from '/anfitrion/modulos/inicio/logo.js';

// Pantalla de inicio: título y menú básico
export default {
  nombre: 'inicio',

  iniciar({ raiz, eventos, configuracion }) {
    const { textos } = configuracion;
    const { vista, botonCrearSala, aviso, anunciar } = crearVista(configuracion);
    raiz.replaceChildren(vista);
    botonCrearSala.focus();

    // aria-disabled (y no disabled) para no perder el foco mientras se crea la sala
    function ponerOcupado(estaOcupado) {
      if (estaOcupado) botonCrearSala.setAttribute('aria-disabled', 'true');
      else botonCrearSala.removeAttribute('aria-disabled');
      botonCrearSala.textContent = estaOcupado ? textos.creandoSala : textos.crearSala;
    }

    // La sala la crea otro módulo, que escucha este evento
    botonCrearSala.addEventListener('click', () => {
      if (botonCrearSala.getAttribute('aria-disabled') === 'true') return;
      ponerOcupado(true);
      ponerError(aviso, '');
      anunciar('creandoSala');
      eventos.emitir('inicio:crear-sala');
    });

    eventos.escuchar('sala:error-crear', () => {
      ponerOcupado(false);
      ponerError(aviso, textos.errorCrearSala);
      botonCrearSala.focus();
    });
  },
};

function crearVista({ nombreJuego, textos }) {
  const vista = crearElemento('section', 'inicio');
  vista.setAttribute('aria-labelledby', 'inicio-titulo');

  const cabecera = crearElemento('header', 'inicio__cabecera');
  const titulo = crearElemento('h1', 'inicio__titulo', nombreJuego);
  titulo.id = 'inicio-titulo';
  cabecera.append(crearLogoBaldosa(textos.altLogo), titulo);

  const menu = crearElemento('div', 'panel inicio__menu');
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', textos.menuPrincipal);

  const botonCrearSala = crearElemento('button', 'boton boton--principal inicio__boton', textos.crearSala);
  botonCrearSala.type = 'button';

  const aviso = crearAvisoError();
  aviso.classList.add('inicio__estado');
  const { region, anunciar } = crearAnunciador({ creandoSala: textos.creandoSala });

  menu.append(botonCrearSala, aviso);
  vista.append(cabecera, menu, crearElemento('p', 'inicio__ayuda', textos.ayudaInicio), region);
  return { vista, botonCrearSala, aviso, anunciar };
}
