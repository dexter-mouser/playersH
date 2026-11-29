// Carga los módulos activos de una vista; cada uno expone { nombre, iniciar(contexto) } en modulo.js
export async function cargarModulos(nombres, rutaBase, contexto) {
  for (const nombre of nombres) {
    try {
      const { default: modulo } = await import(`${rutaBase}/${nombre}/modulo.js`);
      modulo.iniciar(contexto);
    } catch (error) {
      console.error(`No se pudo cargar el módulo "${nombre}":`, error);
    }
  }
}
