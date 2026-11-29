import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Server } from 'socket.io';

const carpetaPublica = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'publico');

// Crea la app HTTP, sirve las vistas y monta Socket.IO
export function crearServidor(config) {
  const app = express();
  const http = createServer(app);
  const io = new Server(http);

  app.disable('x-powered-by');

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

  return { app, http, io };
}
