import { crearElemento } from '/nucleo/servicios/dom.js';
import { crearAnunciador } from '/nucleo/servicios/anunciador.js';
import { crearAvisoError, crearIcono, ponerError } from '/nucleo/servicios/iconos.js';
import { TRAZOS_CASA, TRAZOS_CHEVRON, TRAZOS_SALA } from '/anfitrion/modulos/inicio/iconos.js';
import { CANTIDAD_NUBES, crearEdificios, crearNube } from '/anfitrion/modulos/inicio/nubes.js';
import { iniciarEscena, iniciarSaludo } from '/anfitrion/modulos/inicio/escena.js';

// Pantalla de inicio: portada con el título, la escena y el menú principal
export default {
  nombre: 'inicio',

  iniciar({ raiz, eventos, configuracion }) {
    const { textos } = configuracion;
    const { vista, botonCrearSala, etiquetaBoton, aviso, anunciar, lienzoEscena, lienzoSaludo } = crearVista(configuracion);
    raiz.replaceChildren(vista);
    botonCrearSala.focus();
    iniciarEscena(lienzoEscena);
    iniciarSaludo(lienzoSaludo);

    // aria-disabled (y no disabled) para no perder el foco mientras se crea la sala
    function ponerOcupado(estaOcupado) {
      if (estaOcupado) botonCrearSala.setAttribute('aria-disabled', 'true');
      else botonCrearSala.removeAttribute('aria-disabled');
      etiquetaBoton.textContent = estaOcupado ? textos.creandoSala : textos.crearSala;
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

// Cielo con nubes y edificios lejanos (decorativo)
function crearFondo() {
  const fondo = crearElemento('div', 'portada__fondo');
  fondo.setAttribute('aria-hidden', 'true');
  for (let indice = 0; indice < CANTIDAD_NUBES; indice += 1) {
    fondo.append(crearNube(indice, `portada__nube portada__nube--${indice + 1}`));
  }
  fondo.append(crearEdificios('portada__edificios'));
  return fondo;
}

function crearMenu({ textos }) {
  const menu = crearElemento('div', 'portada__menu');
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-labelledby', 'portada-menu-titulo');

  const cabecera = crearElemento('div', 'portada__menu-cabecera');
  const titulo = crearElemento('h2', 'portada__menu-titulo', textos.menuPrincipal);
  titulo.id = 'portada-menu-titulo';
  cabecera.append(crearIcono(TRAZOS_CASA, { clase: 'icono portada__icono-menu' }), titulo);

  const botonCrearSala = crearElemento('button', 'boton portada__boton');
  botonCrearSala.type = 'button';
  const etiquetaBoton = crearElemento('span', 'portada__boton-texto', textos.crearSala);
  botonCrearSala.append(
    crearIcono(TRAZOS_SALA, { clase: 'icono portada__icono-boton', grosor: 2 }),
    etiquetaBoton,
    crearIcono(TRAZOS_CHEVRON, { clase: 'icono portada__icono-chevron', grosor: 3 }),
  );

  const aviso = crearAvisoError();
  aviso.classList.add('portada__estado');

  const cuerpo = crearElemento('div', 'portada__menu-cuerpo');
  cuerpo.append(botonCrearSala, crearElemento('p', 'portada__ayuda', textos.ayudaInicio), aviso);
  menu.append(cabecera, cuerpo);
  return { menu, botonCrearSala, etiquetaBoton, aviso };
}

function crearSaludo({ textos }) {
  const saludo = crearElemento('div', 'portada__saludo');
  const lienzoSaludo = crearElemento('canvas', 'portada__personaje');
  lienzoSaludo.setAttribute('aria-hidden', 'true');
  const burbuja = crearElemento('div', 'portada__burbuja');
  burbuja.append(crearElemento('strong', 'portada__burbuja-titulo', textos.bienvenidaTitulo), crearElemento('span', null, textos.bienvenidaTexto));
  saludo.append(lienzoSaludo, burbuja);
  return { saludo, lienzoSaludo };
}

function crearVista(configuracion) {
  const { nombreJuego, textos } = configuracion;
  const vista = crearElemento('section', 'portada');
  vista.setAttribute('aria-labelledby', 'inicio-titulo');

  const titulo = crearElemento('h1', 'portada__logo', nombreJuego);
  titulo.id = 'inicio-titulo';

  const lienzoEscena = crearElemento('canvas', 'portada__escena');
  lienzoEscena.setAttribute('aria-hidden', 'true');

  const { menu, botonCrearSala, etiquetaBoton, aviso } = crearMenu(configuracion);
  const { saludo, lienzoSaludo } = crearSaludo(configuracion);
  const { region, anunciar } = crearAnunciador({ creandoSala: textos.creandoSala });

  vista.append(crearFondo(), lienzoEscena, titulo, menu, saludo, region);
  return { vista, botonCrearSala, etiquetaBoton, aviso, anunciar, lienzoEscena, lienzoSaludo };
}
