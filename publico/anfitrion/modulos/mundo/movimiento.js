// Movimiento de cada jugador: si se mueve, hacia qué lado de la pantalla mira y si va de espaldas (subiendo)
import { MOVIMIENTO, PROYECCION } from '/anfitrion/modulos/mundo/medidas.js';

// Diferencia de posición en el mundo a diferencia en pantalla
const aPantalla = (dx, dy) => ({ x: (dx - dy) * PROYECCION.x, y: (dx + dy) * PROYECCION.y });

// pasos: { movimientoMinimo } de la configuración del anfitrión
export function crearSeguidorMovimiento({ movimientoMinimo }) {
  const anteriores = new Map(); // id -> { x, y, mirarIzquierda, deEspaldas, horizontal, vertical }

  // Devuelve { mirarIzquierda, deEspaldas, moviendose } para el jugador en este cuadro; quieto conserva la última orientación
  function actualizar(jugador) {
    const previo = anteriores.get(jugador.id) ?? { x: jugador.x, y: jugador.y, mirarIzquierda: false, deEspaldas: false, horizontal: 0, vertical: 0 };
    const distancia = Math.hypot(jugador.x - previo.x, jugador.y - previo.y);
    const moviendose = distancia > movimientoMinimo;
    let { horizontal, vertical, mirarIzquierda, deEspaldas } = previo;
    if (moviendose) {
      // La velocidad horizontal en pantalla se suaviza para que el lado no parpadee al subir o bajar en vertical
      const paso = aPantalla(jugador.x - previo.x, jugador.y - previo.y);
      horizontal += (paso.x - horizontal) * MOVIMIENTO.suavizadoDireccion;
      if (Math.abs(horizontal) > movimientoMinimo * MOVIMIENTO.fraccionLado) mirarIzquierda = horizontal < 0;
      // Subir en pantalla muestra la espalda; bajar, la cara
      vertical += (paso.y - vertical) * MOVIMIENTO.suavizadoDireccion;
      if (Math.abs(vertical) > movimientoMinimo * MOVIMIENTO.fraccionLado) deEspaldas = vertical < 0;
    }
    anteriores.set(jugador.id, { x: jugador.x, y: jugador.y, mirarIzquierda, deEspaldas, horizontal, vertical });
    return { mirarIzquierda, deEspaldas, moviendose };
  }

  function olvidarAusentes(ids) {
    anteriores.forEach((_, id) => {
      if (!ids.has(id)) anteriores.delete(id);
    });
  }

  return { actualizar, olvidarAusentes };
}
