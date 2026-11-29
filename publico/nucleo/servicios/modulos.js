// Carga los módulos activos de una vista; cada uno expone { nombre, iniciar(contexto) } en modulo.js.
// Primero se importan todos y después se inician en orden, para que ninguno emita eventos
// antes de que los demás estén escuchando
export async function cargarModulos(nombres, rutaBase, contexto) {
  const modulos = await Promise.all(nombres.map((nombre) => importarModulo(nombre, rutaBase)));
  for (const modulo of modulos.filter(Boolean)) {
    // iniciar puede ser asíncrono: sus errores también se registran
    Promise.resolve()
      .then(() => modulo.iniciar(contexto))
      .catch((error) => console.error(`No se pudo iniciar el módulo "${modulo.nombre}":`, error));
  }
}

async function importarModulo(nombre, rutaBase) {
  try {
    const { default: modulo } = await import(`${rutaBase}/${nombre}/modulo.js`);
    return modulo;
  } catch (error) {
    console.error(`No se pudo cargar el módulo "${nombre}":`, error);
    return null;
  }
}
