// Carga los módulos activos; cada uno expone { nombre, iniciar(contexto) } en modulo.js
export async function cargarModulos(nombres, contexto) {
  for (const nombre of nombres) {
    try {
      const { default: modulo } = await import(`../modulos/${nombre}/modulo.js`);
      modulo.iniciar(contexto);
      console.log(`Módulo cargado: ${modulo.nombre}`);
    } catch (error) {
      console.error(`No se pudo cargar el módulo "${nombre}":`, error);
    }
  }
}
