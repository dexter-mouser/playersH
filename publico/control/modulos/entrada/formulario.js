import { pedir } from '/nucleo/servicios/conexion.js';
import { crearFormulario, pintarColores } from '/control/modulos/entrada/vista.js';

// Qué campo muestra cada error del servidor
const CAMPO_POR_ERROR = {
  'codigo-incompleto': 'codigo',
  'no-existe': 'codigo',
  llena: 'codigo',
  'nombre-invalido': 'nombre',
  'color-invalido': 'color',
  'color-ocupado': 'color',
};

export function limpiarCodigo(valor, longitud) {
  return valor.toUpperCase().replace(/[^A-Z]/g, '').slice(0, longitud);
}

// Errores por campo: texto, aria-invalid y foco
function crearErrores(vista, textos) {
  const nombres = Object.keys(vista.errores);

  function limpiarCampo(campo) {
    vista.errores[campo].textContent = '';
    vista.campos[campo].removeAttribute('aria-invalid');
  }

  function limpiarTodo() {
    nombres.forEach(limpiarCampo);
    vista.estado.textContent = '';
  }

  // Muestra el error y devuelve el campo afectado (null si es un error general)
  function mostrar(error) {
    const mensaje = textos.errores[error] ?? textos.errores.interno;
    const campo = CAMPO_POR_ERROR[error];
    if (!campo) {
      vista.estado.textContent = mensaje;
      return null;
    }
    vista.errores[campo].textContent = mensaje;
    vista.campos[campo].setAttribute('aria-invalid', 'true');
    return campo;
  }

  function enfocar(campo) {
    const destino = campo === 'color' ? vista.opcionesColor.querySelector('input:not(:disabled)') : null;
    (destino ?? vista.campos[campo]).focus();
  }

  // Muestra varios errores y enfoca el primer campo inválido
  function mostrarVarios(lista) {
    const campos = lista.map(mostrar).filter(Boolean);
    if (campos.length) enfocar(campos[0]);
  }

  return { limpiarCampo, limpiarTodo, mostrar, mostrarVarios };
}

// Validación local antes de enviar: devuelve la lista de errores
function validar({ codigo, nombre, color }, { longitudCodigo, longitudMaxNombre }) {
  const errores = [];
  if (codigo.length !== longitudCodigo) errores.push('codigo-incompleto');
  if (nombre.length < 1 || nombre.length > longitudMaxNombre) errores.push('nombre-invalido');
  if (!color) errores.push('color-invalido');
  return errores;
}

export function mostrarFormulario(contexto, codigoInicial, alEntrar, aviso) {
  const { raiz, configuracion } = contexto;
  const { textos, longitudCodigo } = configuracion;
  const vista = crearFormulario(configuracion, codigoInicial);
  raiz.replaceChildren(vista.seccion);
  const errores = crearErrores(vista, textos);
  let colores = [];

  async function consultarSala(codigo) {
    const respuesta = await pedir('sala:consultar', { codigo });
    if (!respuesta.ok) {
      vista.opcionesColor.replaceChildren();
      errores.mostrar(respuesta.error);
      return;
    }
    colores = respuesta.colores;
    pintarColores(vista.opcionesColor, colores, respuesta.coloresLibres);
  }

  async function enviar(datos) {
    vista.boton.disabled = true;
    vista.boton.textContent = textos.entrando;
    const respuesta = await pedir('sala:unirse', datos);
    vista.boton.disabled = false;
    vista.boton.textContent = textos.entrar;

    if (!respuesta.ok) {
      if (respuesta.coloresLibres) pintarColores(vista.opcionesColor, colores, respuesta.coloresLibres);
      errores.mostrarVarios([respuesta.error]);
      return;
    }
    alEntrar(respuesta);
  }

  vista.codigo.addEventListener('input', () => {
    vista.codigo.value = limpiarCodigo(vista.codigo.value, longitudCodigo);
    errores.limpiarCampo('codigo');
    if (vista.codigo.value.length === longitudCodigo) consultarSala(vista.codigo.value);
    else vista.opcionesColor.replaceChildren();
  });
  vista.nombre.addEventListener('input', () => errores.limpiarCampo('nombre'));
  vista.opcionesColor.addEventListener('change', () => errores.limpiarCampo('color'));

  vista.formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    errores.limpiarTodo();
    const datos = {
      codigo: vista.codigo.value,
      nombre: vista.nombre.value.trim(),
      color: vista.opcionesColor.querySelector('input:checked')?.value,
    };
    const erroresLocales = validar(datos, configuracion);
    if (erroresLocales.length) errores.mostrarVarios(erroresLocales);
    else enviar(datos);
  });

  if (aviso) errores.mostrar(aviso);
  if (codigoInicial.length === longitudCodigo) {
    consultarSala(codigoInicial);
    vista.nombre.focus();
  } else {
    vista.codigo.focus();
  }
}
