// Nombres de los canales de Socket.IO, compartidos por los módulos
export const canalSala = (codigo) => `sala:${codigo}`;
export const canalAnfitrion = (codigo) => `anfitrion:${codigo}`;
// Canal de un solo jugador: lo sigue aunque reconecte con otro socket
export const canalJugador = (codigo, id) => `jugador:${codigo}:${id}`;
