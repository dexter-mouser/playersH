// Bloques sólidos: choque horizontal y suelo efectivo (lógica pura)

function contieneCentro(bloque, x, y) {
  return x >= bloque.x && x <= bloque.x + bloque.ancho && y >= bloque.y && y <= bloque.y + bloque.fondo;
}

// Suelo efectivo: el bloque más alto bajo el centro del personaje (0 si ninguno)
export function sueloEfectivo(jugador, bloques) {
  let suelo = 0;
  for (const bloque of bloques) {
    if (contieneCentro(bloque, jugador.x, jugador.y)) suelo = Math.max(suelo, bloque.alto);
  }
  return suelo;
}

// Empuja el centro fuera del rectángulo (centro dentro): por el lado de menor penetración
function expulsarCentroInterior(jugador, bloque, radio) {
  const salidas = [
    { distancia: jugador.x - bloque.x, x: bloque.x - radio, y: jugador.y },
    { distancia: bloque.x + bloque.ancho - jugador.x, x: bloque.x + bloque.ancho + radio, y: jugador.y },
    { distancia: jugador.y - bloque.y, x: jugador.x, y: bloque.y - radio },
    { distancia: bloque.y + bloque.fondo - jugador.y, x: jugador.x, y: bloque.y + bloque.fondo + radio },
  ];
  const mejor = salidas.reduce((a, b) => (b.distancia < a.distancia ? b : a));
  jugador.x = mejor.x;
  jugador.y = mejor.y;
}

// Empuja un círculo fuera de un rectángulo si se solapan
function expulsarDeBloque(jugador, bloque, radio) {
  const cercanoX = Math.max(bloque.x, Math.min(jugador.x, bloque.x + bloque.ancho));
  const cercanoY = Math.max(bloque.y, Math.min(jugador.y, bloque.y + bloque.fondo));
  const dx = jugador.x - cercanoX;
  const dy = jugador.y - cercanoY;
  const distancia = Math.hypot(dx, dy);
  if (distancia >= radio) return;
  if (distancia === 0) return expulsarCentroInterior(jugador, bloque, radio);
  const empuje = radio - distancia;
  jugador.x += (dx / distancia) * empuje;
  jugador.y += (dy / distancia) * empuje;
}

// Solo bloquean los bloques más altos que el personaje (menos el margen de escalón)
export function chocarConBloques(jugador, { bloques, radioPersonaje, margenEscalon }) {
  for (const bloque of bloques) {
    if (jugador.z < bloque.alto - margenEscalon) expulsarDeBloque(jugador, bloque, radioPersonaje);
  }
}
