import { general } from '../config/general.js';
import { crearServidor } from './nucleo/servidor.js';
import { cargarModulos } from './nucleo/modulos.js';
import { obtenerIpLocal } from './nucleo/red.js';

// Arranque
const { http, io } = crearServidor(general);
await cargarModulos(general.modulosActivos, { io, config: general });

http.listen(general.puerto, () => {
  const base = `http://${obtenerIpLocal()}:${general.puerto}`;
  console.log(`${general.nombreJuego} en marcha`);
  console.log(`Anfitrión (PC): ${base}${general.rutas.anfitrion}`);
  console.log(`Control (celular): ${base}${general.rutas.control}`);
});
