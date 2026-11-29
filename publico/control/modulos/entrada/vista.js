// Construcción del formulario de entrada y de la pantalla "dentro"
function crearElemento(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

function crearCampo({ id, etiqueta, entrada }) {
  const campo = crearElemento('div', 'campo');
  const label = crearElemento('label', 'campo__etiqueta', etiqueta);
  label.htmlFor = id;
  const error = crearElemento('p', 'campo__error');
  error.id = `${id}-error`;
  entrada.id = id;
  entrada.className = 'campo__entrada';
  entrada.setAttribute('aria-describedby', error.id);
  campo.append(label, entrada, error);
  return { campo, error };
}

export function crearFormulario({ textos, longitudCodigo, longitudMaxNombre }, codigoInicial) {
  const seccion = crearElemento('section', 'entrada');
  seccion.setAttribute('aria-labelledby', 'entrada-titulo');
  const titulo = crearElemento('h1', 'entrada__titulo', textos.titulo);
  titulo.id = 'entrada-titulo';

  const formulario = crearElemento('form', 'entrada__formulario');
  formulario.noValidate = true;

  const codigo = document.createElement('input');
  Object.assign(codigo, { name: 'codigo', value: codigoInicial, maxLength: longitudCodigo, autocomplete: 'off' });
  codigo.setAttribute('autocapitalize', 'characters');
  codigo.setAttribute('spellcheck', 'false');
  const campoCodigo = crearCampo({ id: 'entrada-codigo', etiqueta: textos.etiquetaCodigo, entrada: codigo });

  const nombre = document.createElement('input');
  Object.assign(nombre, { name: 'nombre', maxLength: longitudMaxNombre, autocomplete: 'nickname' });
  const campoNombre = crearCampo({ id: 'entrada-nombre', etiqueta: textos.etiquetaNombre, entrada: nombre });

  const grupoColor = crearElemento('fieldset', 'colores');
  grupoColor.append(crearElemento('legend', 'campo__etiqueta', textos.leyendaColor));
  const opcionesColor = crearElemento('div', 'colores__opciones');
  const errorColor = crearElemento('p', 'campo__error');
  errorColor.id = 'entrada-color-error';
  grupoColor.setAttribute('aria-describedby', errorColor.id);
  grupoColor.append(opcionesColor, errorColor);

  const boton = crearElemento('button', 'boton', textos.entrar);
  boton.type = 'submit';
  const estado = crearElemento('p', 'entrada__estado');
  estado.setAttribute('role', 'alert');

  formulario.append(campoCodigo.campo, campoNombre.campo, grupoColor, boton, estado);
  seccion.append(titulo, formulario);

  return {
    seccion,
    formulario,
    codigo,
    nombre,
    boton,
    estado,
    opcionesColor,
    errores: { codigo: campoCodigo.error, nombre: campoNombre.error, color: errorColor },
  };
}

// Pinta los colores; los ocupados quedan deshabilitados
export function pintarColores(contenedor, colores, coloresLibres) {
  const elegido = contenedor.querySelector('input:checked')?.value;
  const opciones = colores.map((color) => {
    const etiqueta = crearElemento('label', 'color');
    etiqueta.style.setProperty('--color-jugador', color.hex);
    const radio = document.createElement('input');
    Object.assign(radio, { type: 'radio', name: 'color', value: color.id, className: 'color__radio' });
    radio.disabled = !coloresLibres.includes(color.id);
    radio.checked = color.id === elegido && !radio.disabled;
    etiqueta.append(radio, crearElemento('span', 'color__muestra'), crearElemento('span', 'color__nombre', color.nombre));
    return etiqueta;
  });
  contenedor.replaceChildren(...opciones);
}

export function crearPantallaDentro({ textos }, jugador, hex) {
  const seccion = crearElemento('section', 'entrada entrada--dentro');
  seccion.setAttribute('aria-labelledby', 'dentro-titulo');
  const titulo = crearElemento('h1', 'entrada__titulo', textos.tituloDentro);
  titulo.id = 'dentro-titulo';
  titulo.tabIndex = -1;
  const ficha = crearElemento('div', 'ficha');
  ficha.style.setProperty('--color-jugador', hex);
  ficha.append(crearElemento('span', 'ficha__aro'), crearElemento('span', 'ficha__nombre', jugador.nombre));
  seccion.append(titulo, ficha, crearElemento('p', 'entrada__mensaje', textos.mensajeDentro));
  return { seccion, titulo };
}
