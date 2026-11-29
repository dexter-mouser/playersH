import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';
import { crearLimitador, crearContadorPorIp } from './limitador.js';

const carpetaPublica = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'publico');

const POLITICA_CONTENIDO = "default-src 'self'; img-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'none'";

// Cabeceras de seguridad para todas las respuestas
function cabecerasSeguridad(peticion, respuesta, siguiente) {
  respuesta.setHeader('Content-Security-Policy', POLITICA_CONTENIDO);
  respuesta.setHeader('X-Content-Type-Options', 'nosniff');
  respuesta.setHeader('Referrer-Policy', 'no-referrer');
  siguiente();
}

// Rechaza conexiones de otro origen (si el navegador envía Origin, su host debe ser el del servidor)
function origenPermitido(peticion, devolver) {
  const { origin, host } = peticion.headers;
  if (!origin) return devolver(null, true);
  try {
    devolver(null, new URL(origin).host === host);
  } catch {
    devolver(null, false);
  }
}

// Límite de sockets abiertos por IP
function limitarPorIp(io, maximo) {
  const contador = crearContadorPorIp(maximo);
  io.use((socket, siguiente) => {
    if (!contador.hayCupo(socket.handshake.address)) return siguiente(new Error('demasiadas-conexiones'));
    siguiente();
  });
  io.on('connection', (socket) => {
    const ip = socket.handshake.address;
    contador.sumar(ip);
    socket.on('disconnect', () => contador.restar(ip));
  });
}

// Límite de eventos con acuse por socket: si se supera, se desconecta
function limitarEventos(io, { eventosLimitados, eventosPorVentana, ventanaEventosMs }) {
  io.on('connection', (socket) => {
    const permitir = crearLimitador({ maximo: eventosPorVentana, ventanaMs: ventanaEventosMs });
    socket.use(([evento], siguiente) => {
      if (!eventosLimitados.includes(evento) || permitir()) return siguiente();
      socket.disconnect(true);
    });
  });
}

// Crea la app HTTP, sirve las vistas y monta Socket.IO
export function crearServidor(config) {
  const app = express();
  const http = createServer(app);
  // Latido corto para detectar pronto un celular que se bloquea o pierde la WiFi
  const io = new Server(http, {
    pingInterval: config.conexion.intervaloLatidoMs,
    pingTimeout: config.conexion.esperaLatidoMs,
    maxHttpBufferSize: config.limites.maxPaquetesBytes,
    allowRequest: origenPermitido,
  });
  limitarPorIp(io, config.limites.maxSocketsPorIp);
  limitarEventos(io, config.limites);

  app.disable('x-powered-by');
  app.use(cabecerasSeguridad);

  // Vistas: /anfitrion y /control, más lo compartido en /nucleo
  app.use(config.rutas.anfitrion, express.static(path.join(carpetaPublica, 'anfitrion')));
  app.use(config.rutas.control, express.static(path.join(carpetaPublica, 'control')));
  app.use('/nucleo', express.static(path.join(carpetaPublica, 'nucleo')));

  app.get('/', (peticion, respuesta) => respuesta.redirect(config.rutas.anfitrion));
  app.get('/estado', (peticion, respuesta) => respuesta.json({ estado: 'ok' }));

  // Cualquier otra ruta: página 404
  app.use((peticion, respuesta) => {
    respuesta.status(404).sendFile(path.join(carpetaPublica, '404.html'));
  });

  // Errores: se registran y el cliente recibe 500 sin traza
  app.use((error, peticion, respuesta, siguiente) => {
    console.error('Error en la petición:', error);
    if (respuesta.headersSent) return siguiente(error);
    respuesta.status(500).type('text/plain').send('Error interno');
  });

  return { app, http, io };
}
