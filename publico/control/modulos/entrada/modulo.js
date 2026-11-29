import { socket, pedir } from '/nucleo/servicios/conexion.js';
import { crearFormulario, pintarColores, crearPantallaDentro } from '/control/modulos/entrada/vista.js';

// Entrada a la sala desde el celular: código, nombre y color
export default {
  nombre: 'entrada',

  iniciar(contexto) {
    mostrarFormulario(contexto, leerCodigoDeUrl(contexto.configuracion.longitudCodigo));

    socket.on('sala:cerrada', () => {
      mostrarFormulario(contexto, '');
      const estado = contexto.raiz.querySelector('.entrada__estado');
      if (estado) estado.textContent = contexto.configuracion.textos.errores['sala-cerrada'];
    });
  },
};

// Qué campo muestra cada error del servidor
const CAMPO_POR_ERROR = {
  'codigo-incompleto': 'codigo',
  'no-existe': 'codigo',
  llena: 'codigo',
  'nombre-invalido': 'nombre',
  'color-invalido': 'color',
  'color-ocupado': 'color',
};

function limpiarCodigo(valor, longitud) {
  return valor.toUpperCase().replace(/[^A-Z]/g, '').slice(0, longitud);
}

function leerCodigoDeUrl(longitud) {
  const codigo = new URLSearchParams(location.search).get('sala') ?? '';
  return limpiarCodigo(codigo, longitud);
}

function mostrarFormulario(contexto, codigoInicial) {
  const { raiz, configuracion } = contexto;
  const { textos, longitudCodigo, longitudMaxNombre } = configuracion;
  const vista = crearFormulario(configuracion, codigoInicial);
  raiz.replaceChildren(vista.seccion);

  let colores = [];

  function mostrarError(error) {
    const mensaje = textos.errores[error] ?? textos.errores.interno;
    const campo = CAMPO_POR_ERROR[error];
    if (campo) vista.errores[campo].textContent = mensaje;
    else vista.estado.textContent = mensaje;
  }

  function limpiarErrores() {
    Object.values(vista.errores).forEach((elemento) => (elemento.textContent = ''));
    vista.estado.textContent = '';
  }

  async function consultarSala(codigo) {
    const respuesta = await pedir('sala:consultar', { codigo });
    if (!respuesta.ok) {
      vista.opcionesColor.replaceChildren();
      mostrarError(respuesta.error);
      return;
    }
    colores = respuesta.colores;
    pintarColores(vista.opcionesColor, colores, respuesta.coloresLibres);
  }

  vista.codigo.addEventListener('input', () => {
    vista.codigo.value = limpiarCodigo(vista.codigo.value, longitudCodigo);
    vista.errores.codigo.textContent = '';
    if (vista.codigo.value.length === longitudCodigo) consultarSala(vista.codigo.value);
    else vista.opcionesColor.replaceChildren();
  });
  vista.nombre.addEventListener('input', () => (vista.errores.nombre.textContent = ''));
  vista.opcionesColor.addEventListener('change', () => (vista.errores.color.textContent = ''));

  vista.formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limpiarErrores();

    const codigo = vista.codigo.value;
    const nombre = vista.nombre.value.trim();
    const color = vista.opcionesColor.querySelector('input:checked')?.value;

    // Validación local antes de enviar
    const erroresLocales = [];
    if (codigo.length !== longitudCodigo) erroresLocales.push('codigo-incompleto');
    if (nombre.length < 1 || nombre.length > longitudMaxNombre) erroresLocales.push('nombre-invalido');
    if (!color) erroresLocales.push('color-invalido');
    if (erroresLocales.length) {
      erroresLocales.forEach(mostrarError);
      return;
    }

    vista.boton.disabled = true;
    vista.boton.textContent = textos.entrando;
    const respuesta = await pedir('sala:unirse', { codigo, nombre, color });
    vista.boton.disabled = false;
    vista.boton.textContent = textos.entrar;

    if (!respuesta.ok) {
      if (respuesta.coloresLibres) pintarColores(vista.opcionesColor, colores, respuesta.coloresLibres);
      mostrarError(respuesta.error);
      return;
    }
    mostrarDentro(contexto, respuesta);
  });

  if (codigoInicial.length === longitudCodigo) {
    consultarSala(codigoInicial);
    vista.nombre.focus();
  } else {
    vista.codigo.focus();
  }
}

function mostrarDentro({ raiz, eventos, configuracion }, { codigo, jugador, colores, estado }) {
  const hex = colores.find((color) => color.id === jugador.color)?.hex;
  const { seccion, titulo } = crearPantallaDentro(configuracion, jugador, hex);
  raiz.replaceChildren(seccion);
  titulo.focus();
  const color = colores.find((opcion) => opcion.id === jugador.color);
  eventos.emitir('entrada:unido', { codigo, jugador, color, estado });
}
