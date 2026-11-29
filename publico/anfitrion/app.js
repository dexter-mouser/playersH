import { configuracion } from '/anfitrion/config.js';
import { cargarModulos } from '/nucleo/servicios/modulos.js';
import * as eventos from '/nucleo/servicios/eventos.js';

// Arranque de la vista anfitrión
const raiz = document.querySelector('#app');
await cargarModulos(configuracion.modulosActivos, '/anfitrion/modulos', { raiz, eventos, configuracion });
