// Física del mundo isométrico: lógica pura, distancias en baldosas

// El joystick indica una dirección en pantalla; se convierte a ejes del suelo isométrico
// (en pantalla: sx = x - y, sy = (x + y) / 2)
export function pantallaAMundo(jx, jy) {
  const magnitud = Math.hypot(jx, jy);
  if (magnitud === 0) return { x: 0, y: 0 };
  const x = jy + jx / 2;
  const y = jy - jx / 2;
  const largo = Math.hypot(x, y);
  return { x: (x / largo) * magnitud, y: (y / largo) * magnitud };
}

function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

function mantenerDentro(jugador, { baldosas, radioPersonaje }) {
  jugador.x = limitar(jugador.x, radioPersonaje, baldosas - radioPersonaje);
  jugador.y = limitar(jugador.y, radioPersonaje, baldosas - radioPersonaje);
}

// Separa a los personajes que se solapan, la mitad cada uno
function separar(jugadores, { radioPersonaje }) {
  const minimo = radioPersonaje * 2;
  for (let i = 0; i < jugadores.length; i++) {
    for (let j = i + 1; j < jugadores.length; j++) {
      const a = jugadores[i];
      const b = jugadores[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distancia = Math.hypot(dx, dy) || 0.0001;
      if (distancia >= minimo) continue;
      const empuje = (minimo - distancia) / 2;
      a.x -= (dx / distancia) * empuje;
      a.y -= (dy / distancia) * empuje;
      b.x += (dx / distancia) * empuje;
      b.y += (dy / distancia) * empuje;
    }
  }
}

export function avanzar(jugadores, segundos, config) {
  for (const jugador of jugadores) {
    const direccion = pantallaAMundo(jugador.entrada.x, jugador.entrada.y);
    jugador.x += direccion.x * config.velocidad * segundos;
    jugador.y += direccion.y * config.velocidad * segundos;
    mantenerDentro(jugador, config);
  }
  separar(jugadores, config);
  jugadores.forEach((jugador) => mantenerDentro(jugador, config));
}

// Punto de aparición libre cerca del centro
export function puntoDeAparicion(jugadores, { baldosas, radioPersonaje }) {
  const centro = baldosas / 2;
  const candidatos = [
    [centro - 1, centro - 1],
    [centro + 1, centro - 1],
    [centro - 1, centro + 1],
    [centro + 1, centro + 1],
    [centro, centro],
  ];
  const libre = candidatos.find(([x, y]) =>
    jugadores.every((otro) => Math.hypot(otro.x - x, otro.y - y) > radioPersonaje * 2),
  );
  const [x, y] = libre ?? [centro, centro];
  return { x, y };
}
