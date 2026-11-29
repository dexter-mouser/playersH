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

  const estado = document.createElement('p');
  estado.className = 'inicio__estado';
  estado.setAttribute('role', 'alert');

  menu.append(botonCrearSala);
  vista.append(titulo, menu, estado);
  return { vista, botonCrearSala, estado };
}
