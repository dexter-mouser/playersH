import { io } from '/socket.io/socket.io.esm.min.js';

// Conexión única con el servidor
export const socket = io();

const ESPERA_RESPUESTA_MS = 5000;

// Envía un evento y espera la respuesta; si falla, devuelve un error genérico
export async function pedir(evento, datos = {}) {
  try {
    return await socket.timeout(ESPERA_RESPUESTA_MS).emitWithAck(evento, datos);
  } catch (error) {
    console.error(`Sin respuesta a "${evento}":`, error);
    return { ok: false, error: 'sin-conexion' };
  }
}
