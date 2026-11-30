import { pedir } from '/nucleo/servicios/conexion.js';
import { ponerError } from '/nucleo/servicios/iconos.js';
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

// Indica si el error de unirse corresponde a un campo del formulario (y no a un fallo general)
export const esErrorDeCampo = (error) => error in CAMPO_POR_ERROR;

export function limpiarCodigo(valor, longitud) {
  return valor.toUpperCase().replace(/[^A-Z]/g, '').slice(0, longitud);
}

function limpiarErrorCampo(vista, campo) {
  ponerError(vista.errores[campo], '');
  vista.campos[campo].removeAttribute('aria-invalid');
}

// Muestra el error y devuelve el campo afectado (null si es un error general)
function mostrarErrorEn(vista, textos, error) {
  const mensaje = textos.errores[error] ?? textos.errores.interno;
  const campo = CAMPO_POR_ERROR[error];
  if (!campo) {
    ponerError(vista.estado, mensaje);
    return null;
  }
  ponerError(vista.errores[campo], mensaje);
  vista.campos[campo].setAttribute('aria-invalid', 'true');
  return campo;
}

function enfocarCampo(vista, campo) {
  const destino = campo === 'color' ? vista.opcionesColor.querySelector('input:not(:disabled)') : null;
  (destino ?? vista.campos[campo]).focus();
}

// Errores por campo: texto, aria-invalid y foco
function crearErrores(vista, textos) {
  const limpiarCampo = (campo) => limpiarErrorCampo(vista, campo);
  const mostrar = (error) => mostrarErrorEn(vista, textos, error);

  function limpiarTodo() {
    Object.keys(vista.errores).forEach(limpiarCampo);
    ponerError(vista.estado, '');
  }

  // Muestra varios errores y enfoca el primer campo inválido
  function mostrarVarios(lista) {
    const campos = lista.map(mostrar).filter(Boolean);
    if (campos.length) enfocarCampo(vista, campos[0]);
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

// Consulta de la sala: guarda en `sala` los colores y las opciones de aspecto, y pinta las fichas
function crearConsultaSala(vista, errores, textos) {
  const sala = { colores: [], aspecto: null };

  async function consultar(codigo, colorInicial) {
    const respuesta = await pedir('sala:consultar', { codigo });
    if (vista.codigo.value !== codigo) return; // Ya cambió el código mientras se esperaba
    if (!respuesta.ok) {
      vista.opcionesColor.replaceChildren();
      errores.mostrar(respuesta.error);
      return;
    }
    sala.colores = respuesta.colores;
    sala.aspecto = respuesta.aspecto;
    pintarColores(vista.opcionesColor, sala.colores, respuesta.coloresLibres, textos, colorInicial);
  }

  return { sala, consultar };
}

// Limpia errores al escribir y consulta la sala al completar el código
function enlazarCampos(vista, errores, longitudCodigo, consultar) {
  vista.codigo.addEventListener('input', () => {
    vista.codigo.value = limpiarCodigo(vista.codigo.value, longitudCodigo);
    errores.limpiarCampo('codigo');
    if (vista.codigo.value.length === longitudCodigo) consultar(vista.codigo.value);
    else vista.opcionesColor.replaceChildren();
  });
  vista.nombre.addEventListener('input', () => errores.limpiarCampo('nombre'));
  vista.opcionesColor.addEventListener('change', () => errores.limpiarCampo('color'));
}

// Envío: valida y pasa al siguiente paso con los datos y las opciones de aspecto
function enlazarEnvio(vista, errores, sala, configuracion, alContinuar) {
  vista.formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    errores.limpiarTodo();
    const datos = {
      codigo: vista.codigo.value,
      nombre: vista.nombre.value.trim(),
      color: vista.opcionesColor.querySelector('input:checked')?.value,
    };
    const erroresLocales = validar(datos, configuracion);
    if (erroresLocales.length || !sala.aspecto) {
      errores.mostrarVarios(erroresLocales.length ? erroresLocales : ['interno']);
      return;
    }
    const hexColor = sala.colores.find((color) => color.id === datos.color)?.hex;
    alContinuar({ ...datos, hexColor, opciones: sala.aspecto });
  });
}

// valores: nombre y color con los que se vuelve al formulario desde el paso del personaje
export function mostrarFormulario(contexto, codigoInicial, alContinuar, aviso, valores = {}) {
  const { raiz, configuracion } = contexto;
  const { textos, longitudCodigo } = configuracion;
  const vista = crearFormulario(configuracion, codigoInicial, valores.nombre);
  raiz.replaceChildren(vista.seccion);
  const errores = crearErrores(vista, textos);
  const { sala, consultar } = crearConsultaSala(vista, errores, textos);

  enlazarCampos(vista, errores, longitudCodigo, consultar);
  enlazarEnvio(vista, errores, sala, configuracion, alContinuar);

  if (aviso) errores.mostrar(aviso);
  if (codigoInicial.length === longitudCodigo) {
    consultar(codigoInicial, valores.color);
    if (!valores.nombre) vista.nombre.focus();
  } else {
    vista.codigo.focus();
  }
}
