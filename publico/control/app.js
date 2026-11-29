import { configuracion } from '/control/config.js';
import { cargarModulos } from '/nucleo/servicios/modulos.js';
import * as eventos from '/nucleo/servicios/eventos.js';

// Arranque de la vista control (celular)
const raiz = document.querySelector('#app');
await cargarModulos(configuracion.modulosActivos, '/control/modulos', { raiz, eventos, configuracion });
