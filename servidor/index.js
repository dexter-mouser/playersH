import { EventEmitter } from 'node:events';
import { general } from '../config/general.js';
import { crearServidor } from './nucleo/servidor.js';
import { cargarModulos } from './nucleo/modulos.js';
import { obtenerIpLocal } from './nucleo/red.js';

// Arranque
const { http, io } = crearServidor(general);

// Bus interno: los módulos del servidor se comunican por aquí, nunca importándose entre sí
const eventos = new EventEmitter();
await cargarModulos(general.modulosActivos, { io, config: general, eventos });

http.listen(general.puerto, () => {
  const base = `http://${obtenerIpLocal()}:${general.puerto}`;
  console.log(`${general.nombreJuego} en marcha`);
  console.log(`Anfitrión (PC): ${base}${general.rutas.anfitrion}`);
  console.log(`Control (celular): ${base}${general.rutas.control}`);
});
