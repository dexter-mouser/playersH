// Bus de eventos compartido: los módulos se comunican por aquí, nunca importándose entre sí
const bus = new EventTarget();

export function emitir(nombre, detalle) {
  bus.dispatchEvent(new CustomEvent(nombre, { detail: detalle }));
}

// Devuelve una función para dejar de escuchar
export function escuchar(nombre, manejador) {
  const alRecibir = (evento) => manejador(evento.detail);
  bus.addEventListener(nombre, alRecibir);
  return () => bus.removeEventListener(nombre, alRecibir);
}
