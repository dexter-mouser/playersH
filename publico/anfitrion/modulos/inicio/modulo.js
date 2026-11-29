// Pantalla de inicio: título y menú básico
export default {
  nombre: 'inicio',

  iniciar({ raiz, eventos, configuracion }) {
    const { vista, botonCrearSala } = crearVista(configuracion);
    raiz.replaceChildren(vista);
    botonCrearSala.focus();

    // La sala la crea otro módulo, que escucha este evento
    botonCrearSala.addEventListener('click', () => eventos.emitir('inicio:crear-sala'));
  },
};

function crearVista({ nombreJuego, textos }) {
  const vista = document.createElement('section');
  vista.className = 'inicio';
  vista.setAttribute('aria-labelledby', 'inicio-titulo');

  const titulo = document.createElement('h1');
  titulo.id = 'inicio-titulo';
  titulo.className = 'inicio__titulo';
  titulo.textContent = nombreJuego;

  const menu = document.createElement('nav');
  menu.className = 'menu';
  menu.setAttribute('aria-label', 'Menú principal');

  const botonCrearSala = document.createElement('button');
  botonCrearSala.type = 'button';
  botonCrearSala.className = 'menu__opcion';
  botonCrearSala.textContent = textos.crearSala;

  menu.append(botonCrearSala);
  vista.append(titulo, menu);
  return { vista, botonCrearSala };
}
