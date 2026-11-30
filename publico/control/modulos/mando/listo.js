import { socket, pedir } from '/nucleo/servicios/conexion.js';
import { crearElemento } from '/nucleo/servicios/dom.js';
import { cambiarIcono } from '/control/modulos/mando/iconos.js';

// Cuenta atrás en el panel de estado: el texto visible va con aria-hidden y solo se
// anuncia una vez, por la región viva aparte
function crearCuenta(estado, textos, anunciar) {
  let temporizador = null;

  function parar() {
    clearInterval(temporizador);
    temporizador = null;
  }

  function iniciar(segundos) {
    parar();
    let restantes = segundos;
    const numero = crearElemento('span', null, String(restantes));
    const visible = crearElemento('span', null, `${textos.empiezaEn} `);
    visible.setAttribute('aria-hidden', 'true');
    visible.append(numero);
    estado.replaceChildren(visible);
    anunciar('cuenta', { n: restantes });
    temporizador = setInterval(() => {
      restantes -= 1;
      if (restantes > 0) numero.textContent = String(restantes);
      else parar();
    }, 1000);
  }

  return { iniciar, parar };
}

// Modo del botón Y: «Listo» antes de empezar y «bailar» en juego
function crearModo({ botonY, estado }, textos, listoInicial, cuenta, alCambiarModo) {
  const modo = { listo: listoInicial, enJuego: false };

  function mostrarListo() {
    botonY.setAttribute('aria-pressed', String(modo.listo));
    estado.textContent = modo.listo ? textos.esperandoDemas : textos.pulsaListo;
  }

  function alEmpezar() {
    cuenta.parar();
    modo.enJuego = true;
    botonY.setAttribute('aria-label', textos.botonBailar);
    cambiarIcono(botonY, 'bailar');
    botonY.removeAttribute('aria-pressed'); // Y deja de ser interruptor
    estado.textContent = '';
    alCambiarModo(true);
  }

  // Vuelta al modo Listo (la sala no está jugando)
  function alVolverAListo() {
    cuenta.parar();
    modo.enJuego = false;
    botonY.setAttribute('aria-label', textos.botonListo);
    cambiarIcono(botonY, 'listo');
    alCambiarModo(false);
    mostrarListo();
  }

  // Sincroniza con el estado real de la sala tras reconectar
  function aplicarEstado(estadoNuevo, listoNuevo) {
    modo.listo = listoNuevo === true;
    if (estadoNuevo === 'jugando') alEmpezar();
    else if (modo.enJuego) alVolverAListo();
    else mostrarListo();
  }

  return { modo, mostrarListo, alEmpezar, aplicarEstado };
}

// Botón Y en modo Listo: marca o quita Listo en el servidor
function enlazarBotonListo(botonY, modo, mostrarListo) {
  // aria-disabled (no disabled) para no perder el foco mientras se espera la respuesta
  botonY.addEventListener('click', async () => {
    if (modo.enJuego || botonY.getAttribute('aria-disabled') === 'true') return;
    botonY.setAttribute('aria-disabled', 'true');
    const respuesta = await pedir('jugador:listo', { listo: !modo.listo });
    botonY.removeAttribute('aria-disabled');
    if (!respuesta.ok || modo.enJuego) return;
    modo.listo = respuesta.listo;
    mostrarListo();
  });
}

// Botón Y: marca o quita Listo antes de empezar y muestra el estado de la cuenta atrás.
// Al empezar deja de ser Listo (pasa a botón de bailar, que gestiona el mando).
// Devuelve la limpieza y aplicarEstado(estado, listo) para sincronizar tras una reconexión
export function iniciarListo(vista, textos, estadoSala, listoInicial, alCambiarModo) {
  const cuenta = crearCuenta(vista.estado, textos, vista.anunciar);
  const { modo, mostrarListo, alEmpezar, aplicarEstado } = crearModo(vista, textos, listoInicial, cuenta, alCambiarModo);
  enlazarBotonListo(vista.botonY, modo, mostrarListo);

  const alCuenta = ({ segundos }) => cuenta.iniciar(segundos);
  const alCancelar = () => {
    cuenta.parar();
    vista.anunciar('cancelada');
    mostrarListo();
  };
  socket.on('sala:cuenta', alCuenta);
  socket.on('sala:cuenta-cancelada', alCancelar);
  socket.on('sala:empieza', alEmpezar);

  if (estadoSala === 'jugando') alEmpezar();
  else mostrarListo();

  // Limpieza al salir de la sala
  const limpiar = () => {
    cuenta.parar();
    socket.off('sala:cuenta', alCuenta);
    socket.off('sala:cuenta-cancelada', alCancelar);
    socket.off('sala:empieza', alEmpezar);
  };
  return { limpiar, aplicarEstado };
}
