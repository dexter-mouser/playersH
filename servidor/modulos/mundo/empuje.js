// Empujar con B: elección del empujado, impulso y frenado (lógica pura)

// Jugador más cercano dentro del alcance y del cono delante de quien empuja
function buscarEmpujable(empujador, jugadores, { alcanceEmpuje, anguloEmpuje }) {
  const cosenoMinimo = Math.cos((anguloEmpuje * Math.PI) / 180);
  let elegido = null;
  let menorDistancia = Infinity;
  for (const otro of jugadores) {
    if (otro === empujador || otro.segundosHerido > 0) continue;
    const dx = otro.x - empujador.x;
    const dy = otro.y - empujador.y;
    const distancia = Math.hypot(dx, dy);
    if (distancia > alcanceEmpuje || distancia >= menorDistancia) continue;
    const coseno = distancia === 0 ? 1 : (dx * empujador.mira.x + dy * empujador.mira.y) / distancia;
    if (coseno < cosenoMinimo) continue;
    elegido = otro;
    menorDistancia = distancia;
  }
  return elegido;
}

function aplicarImpulso(empujador, empujado, ajustes) {
  const dx = empujado.x - empujador.x;
  const dy = empujado.y - empujador.y;
  const distancia = Math.hypot(dx, dy);
  // Si coinciden exactamente, se empuja hacia donde mira el que empuja
  const direccion = distancia === 0 ? empujador.mira : { x: dx / distancia, y: dy / distancia };
  empujado.impulso = { x: direccion.x * ajustes.fuerzaEmpuje, y: direccion.y * ajustes.fuerzaEmpuje };
  empujado.segundosHerido = ajustes.segundosHerido;
  empujado.golpeado = true; // Se avisa a su celular al terminar el tick
}

// B en flanco de subida: empuja si no está herido ni en enfriamiento
export function intentarEmpujar(jugador, jugadores, ajustes) {
  if (!jugador.empujePedido) return;
  if (jugador.segundosHerido > 0 || jugador.segundosEnfriamientoEmpuje > 0) return;
  jugador.segundosEmpujar = ajustes.segundosEmpujar;
  jugador.segundosEnfriamientoEmpuje = ajustes.segundosEntreEmpujes;
  const empujado = buscarEmpujable(jugador, jugadores, ajustes);
  if (empujado) aplicarImpulso(jugador, empujado, ajustes);
}

// Desplaza al jugador por su impulso y lo frena
export function aplicarMovimientoDeImpulso(jugador, segundos, { frenadoEmpuje }) {
  const { impulso } = jugador;
  const modulo = Math.hypot(impulso.x, impulso.y);
  if (modulo === 0) return;
  jugador.x += impulso.x * segundos;
  jugador.y += impulso.y * segundos;
  const restante = Math.max(0, modulo - frenadoEmpuje * segundos);
  impulso.x = (impulso.x / modulo) * restante;
  impulso.y = (impulso.y / modulo) * restante;
}
