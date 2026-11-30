// Cabecera del mando: miniatura y nombre del jugador, estado de conexión y ajustes
import { socket } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';

// Punto verde «Conectado» o gris «Reconectando…» según el socket; devuelve el elemento y la limpieza
function crearConexion(textos) {
  const elemento = crearElemento('p', 'mando__conexion');
  elemento.setAttribute('role', 'status');
  const punto = crearElemento('span', 'mando__punto');
  punto.setAttribute('aria-hidden', 'true');
  const texto = crearElemento('span');
  elemento.append(punto, texto);

  const mostrar = (conectado) => {
    elemento.classList.toggle('mando__conexion--perdida', !conectado);
    texto.textContent = conectado ? textos.conectado : textos.reconectando;
  };
  const alConectar = () => mostrar(true);
  const alDesconectar = () => mostrar(false);
  socket.on('connect', alConectar);
  socket.on('disconnect', alDesconectar);
  mostrar(socket.connected);

  const limpiar = () => {
    socket.off('connect', alConectar);
    socket.off('disconnect', alDesconectar);
  };
  return { elemento, limpiar };
}

export function crearCabecera(textos, jugador, botonAjustes) {
  const cabecera = crearElemento('header', 'mando__cabecera');

  const perfil = crearElemento('div', 'mando__perfil');
  const miniatura = crearElemento('canvas', 'mando__miniatura');
  miniatura.setAttribute('aria-hidden', 'true');
  perfil.append(miniatura, crearElemento('p', 'mando__jugador', jugador.nombre));

  const conexion = crearConexion(textos);
  const acciones = crearElemento('div', 'mando__acciones');
  acciones.append(conexion.elemento, botonAjustes);
  cabecera.append(perfil, acciones);
  return { cabecera, miniatura, limpiarConexion: conexion.limpiar };
}
