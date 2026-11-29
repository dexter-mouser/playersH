import { crearElemento } from '/nucleo/servicios/dom.js';

// Pantalla de inicio: título y menú básico
export default {
  nombre: 'inicio',

  iniciar({ raiz, eventos, configuracion }) {
    const { textos } = configuracion;
    const { vista, botonCrearSala, estado } = crearVista(configuracion);
    raiz.replaceChildren(vista);
    botonCrearSala.focus();

    // La sala la crea otro módulo, que escucha este evento
    botonCrearSala.addEventListener('click', () => {
      botonCrearSala.disabled = true;
      botonCrearSala.textContent = textos.creandoSala;
      estado.textContent = '';
      eventos.emitir('inicio:crear-sala');
    });

    eventos.escuchar('sala:error-crear', () => {
      botonCrearSala.disabled = false;
      botonCrearSala.textContent = textos.crearSala;
      estado.textContent = textos.errorCrearSala;
      botonCrearSala.focus();
    });
  },
};

function crearVista({ nombreJuego, textos }) {
  const vista = crearElemento('section', 'inicio');
  vista.setAttribute('aria-labelledby', 'inicio-titulo');

  const titulo = crearElemento('h1', 'inicio__titulo', nombreJuego);
  titulo.id = 'inicio-titulo';

  const menu = crearElemento('div', 'menu');
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', textos.menuPrincipal);

  const botonCrearSala = crearElemento('button', 'menu__opcion', textos.crearSala);
  botonCrearSala.type = 'button';

  const estado = crearElemento('p', 'inicio__estado');
  estado.setAttribute('role', 'alert');

  menu.append(botonCrearSala);
  vista.append(titulo, menu, estado);
  return { vista, botonCrearSala, estado };
}
