import { socket, pedir } from '/nucleo/servicios/conexion.js';

// Botón Y: marca o quita Listo antes de empezar y muestra el estado de la cuenta atrás
export function iniciarListo({ botonY, estado }, textos, estadoSala) {
  let listo = false;
  let temporizadorCuenta = null;

  function mostrar(texto) {
    estado.textContent = texto;
  }

  function pararCuenta() {
    clearInterval(temporizadorCuenta);
    temporizadorCuenta = null;
  }

  function alEmpezar() {
    pararCuenta();
    botonY.hidden = true;
    mostrar('');
  }

  botonY.addEventListener('click', async () => {
    botonY.disabled = true;
    const respuesta = await pedir('jugador:listo', { listo: !listo });
    botonY.disabled = false;
    if (!respuesta.ok) return;
    listo = respuesta.listo;
    botonY.setAttribute('aria-pressed', String(listo));
    mostrar(listo ? textos.esperandoDemas : textos.pulsaListo);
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
    mostrar(listo ? textos.esperandoDemas : textos.pulsaListo);
  };

  socket.on('sala:cuenta', alCuenta);
  socket.on('sala:cuenta-cancelada', alCancelar);
  socket.on('sala:empieza', alEmpezar);

  if (estadoSala === 'jugando') alEmpezar();
  else mostrar(textos.pulsaListo);

  // Limpieza al salir de la sala
  return () => {
    pararCuenta();
    socket.off('sala:cuenta', alCuenta);
    socket.off('sala:cuenta-cancelada', alCancelar);
    socket.off('sala:empieza', alEmpezar);
  };
}
