import { socket, pedir } from '/nucleo/servicios/conexion.js';

// Botón Y: marca o quita Listo antes de empezar y muestra el estado de la cuenta atrás.
// Al empezar deja de ser Listo (pasa a botón de bailar, que gestiona el mando).
// Devuelve la limpieza y aplicarEstado(estado, listo) para sincronizar tras una reconexión
export function iniciarListo({ botonY, estado }, textos, estadoSala, listoInicial, alCambiarModo) {
  let listo = listoInicial;
  let enJuego = false;
  let temporizadorCuenta = null;

  function mostrar(texto) {
    estado.textContent = texto;
  }

  function mostrarListo() {
    botonY.setAttribute('aria-pressed', String(listo));
    mostrar(listo ? textos.esperandoDemas : textos.pulsaListo);
  }

  function pararCuenta() {
    clearInterval(temporizadorCuenta);
    temporizadorCuenta = null;
  }

  function alEmpezar() {
    pararCuenta();
    enJuego = true;
    botonY.setAttribute('aria-label', textos.botonBailar);
    botonY.setAttribute('aria-pressed', 'false');
    mostrar('');
    alCambiarModo(true);
  }

  // Vuelta al modo Listo (la sala no está jugando)
  function alVolverAListo() {
    pararCuenta();
    enJuego = false;
    botonY.setAttribute('aria-label', textos.botonListo);
    alCambiarModo(false);
    mostrarListo();
  }

  // Sincroniza con el estado real de la sala tras reconectar
  function aplicarEstado(estadoNuevo, listoNuevo) {
    listo = listoNuevo === true;
    if (estadoNuevo === 'jugando') alEmpezar();
    else if (enJuego) alVolverAListo();
    else mostrarListo();
  }

  botonY.addEventListener('click', async () => {
    if (enJuego) return;
    botonY.disabled = true;
    const respuesta = await pedir('jugador:listo', { listo: !listo });
    botonY.disabled = false;
    if (!respuesta.ok || enJuego) return;
    listo = respuesta.listo;
    mostrarListo();
  });

  const alCuenta = ({ segundos }) => {
    let restantes = segundos;
    mostrar(`${textos.empiezaEn} ${restantes}`);
    pararCuenta();
    temporizadorCuenta = setInterval(() => {
      restantes -= 1;
      if (restantes > 0) mostrar(`${textos.empiezaEn} ${restantes}`);
    }, 1000);
  };
  const alCancelar = () => {
    pararCuenta();
    mostrarListo();
  };

  socket.on('sala:cuenta', alCuenta);
  socket.on('sala:cuenta-cancelada', alCancelar);
  socket.on('sala:empieza', alEmpezar);

  if (estadoSala === 'jugando') alEmpezar();
  else mostrarListo();

  // Limpieza al salir de la sala
  const limpiar = () => {
    pararCuenta();
    socket.off('sala:cuenta', alCuenta);
    socket.off('sala:cuenta-cancelada', alCancelar);
    socket.off('sala:empieza', alEmpezar);
  };
  return { limpiar, aplicarEstado };
}
