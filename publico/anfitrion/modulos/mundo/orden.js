// Altura de suelo y orden de dibujo entre bloques y personajes
const TOLERANCIA_ALTURA = 0.05;

// Un personaje está en el aire si sus pies quedan por encima del suelo efectivo bajo él
export const estaEnElAire = (z, suelo) => z > suelo + TOLERANCIA_ALTURA;

// Bloque (x, y = esquina) más alto bajo el punto cuya cara de arriba está a la altura de los pies o por debajo
export function bloqueBajo(bloques, x, y, z) {
  let elegido = null;
  bloques.forEach((bloque) => {
    const dentro = x >= bloque.x && x <= bloque.x + bloque.ancho && y >= bloque.y && y <= bloque.y + bloque.fondo;
    if (dentro && bloque.alto <= z + TOLERANCIA_ALTURA && (!elegido || bloque.alto > elegido.alto)) elegido = bloque;
  });
  return elegido;
}

// Huella en el suelo: los bloques ocupan su rectángulo y los personajes un punto
function huella(objeto) {
  if (objeto.tipo === 'bloque') {
    const { x, y, ancho, fondo } = objeto.bloque;
    return { x0: x, x1: x + ancho, y0: y, y1: y + fondo };
  }
  const { x, y } = objeto.personaje;
  return { x0: x, x1: x, y0: y, y1: y };
}

// a está delante de b si queda por completo más allá de b en algún eje
const estaDelante = (a, b) => a.y0 >= b.y1 || a.x0 >= b.x1;

// true si a debe dibujarse antes que b
function seDibujaAntes(a, b) {
  const aDelante = estaDelante(a.huella, b.huella);
  const bDelante = estaDelante(b.huella, a.huella);
  // Vecinos en diagonal: no se tapan, sin relación
  if (aDelante) return false;
  if (bDelante) return true;
  // Se solapan: el personaje sobre un bloque va después de él
  return a.tipo === 'bloque' && b.tipo === 'personaje';
}

// Desempate estable: cuanto más al fondo, antes
const claveFondo = ({ huella: h }) => h.x0 + h.x1 + h.y0 + h.y1;

// Devuelve los objetos { tipo: 'bloque' | 'personaje', ... } de atrás hacia delante (orden topológico)
export function ordenarObjetos(bloques, personajes) {
  const pendientes = [
    ...bloques.map((bloque) => ({ tipo: 'bloque', bloque })),
    ...personajes.map((personaje) => ({ tipo: 'personaje', personaje })),
  ];
  pendientes.forEach((objeto) => {
    objeto.huella = huella(objeto);
  });

  const previos = new Map(pendientes.map((a) => [a, pendientes.filter((b) => b !== a && seDibujaAntes(b, a))]));
  const resultado = [];
  while (pendientes.length > 0) {
    const listos = pendientes.filter((objeto) => previos.get(objeto).every((previo) => !pendientes.includes(previo)));
    // Si hay un ciclo (caso raro entre bloques) se toma el más cercano al fondo
    const candidatos = listos.length > 0 ? listos : pendientes;
    const elegido = candidatos.reduce((menor, objeto) => (claveFondo(objeto) < claveFondo(menor) ? objeto : menor));
    pendientes.splice(pendientes.indexOf(elegido), 1);
    resultado.push(elegido);
  }
  return resultado;
}
