import { cargarSprites, dibujarPersonaje, ALTURA_RELATIVA } from '/nucleo/servicios/personaje.js';
import { COLORES, OPCIONES_ASPECTO, ASPECTOS_ESCENA, ASPECTO_SALUDO } from '/anfitrion/modulos/inicio/paleta.js';

// Medidas de la escena, relativas al ancho de baldosa (W) salvo que se indique otra cosa
const BALDOSAS = 6;
const ALTURA_UNIDAD = 0.75; // píxeles por unidad de altura
const GROSOR_PLATAFORMA = 0.4; // unidades de altura
const ANCHO_MAXIMO_RELATIVO = 6.4; // la plataforma mide 6 W de ancho
const ALTO_MAXIMO_RELATIVO = 3.8;
const MARGEN_SUPERIOR_RELATIVO = 0.45; // lo que sobresalen los personajes del fondo de la sala
const ALTO_CONTENIDO_RELATIVO = 3.6;
const ANCHO_BALDOSA_MINIMO = 24;

// Piezas de la escena en coordenadas de rejilla (i, j); alto en unidades de altura
const ESCALERA = [
  { i: 0, j: 3, alto: 0.5 },
  { i: 0, j: 4, alto: 1 },
  { i: 0, j: 5, alto: 1.5 },
];
const MACETAS = [{ i: 0.3, j: 0.3 }, { i: 5.1, j: 0.3 }];
const BANCO = { i: 1.7, j: 0.15, largo: 1.8 };
const PERSONAJES = [
  { i: 3.4, j: 2.4, mirarIzquierda: true, desfase: 0 },
  { i: 1.9, j: 3.7, mirarIzquierda: false, desfase: 0.37 },
  { i: 5.0, j: 3.0, mirarIzquierda: true, desfase: 0.81 },
  { i: 3.6, j: 4.6, mirarIzquierda: false, desfase: 0.55 },
];

// Saludo: lienzo pequeño con un personaje
const MARGEN_PIES_SALUDO = 6;
const RADIO_SOMBRA = { x: 0.3, y: 0.14 };

// Anima un lienzo: ajusta su tamaño real, pinta mientras esté en pantalla y se detiene al salir del documento
function animarLienzo(lienzo, pintar) {
  const ctx = lienzo.getContext('2d');
  const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  let ancho = 0;
  let alto = 0;
  let densidad = 1;
  let idCuadro = 0;

  function ajustar() {
    ancho = lienzo.clientWidth;
    alto = lienzo.clientHeight;
    densidad = window.devicePixelRatio || 1;
    lienzo.width = Math.max(1, Math.round(ancho * densidad));
    lienzo.height = Math.max(1, Math.round(alto * densidad));
  }

  function dibujar(milisegundos) {
    ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
    ctx.clearRect(0, 0, ancho, alto);
    ctx.imageSmoothingEnabled = false;
    pintar(ctx, { ancho, alto, tiempo: milisegundos / 1000, movimientoReducido: movimientoReducido.matches });
  }

  function detener() {
    cancelAnimationFrame(idCuadro);
    idCuadro = 0;
  }

  function bucle(milisegundos) {
    if (!lienzo.isConnected) {
      observador.disconnect();
      return;
    }
    dibujar(milisegundos);
    idCuadro = movimientoReducido.matches ? 0 : requestAnimationFrame(bucle);
  }

  function arrancar() {
    detener();
    idCuadro = requestAnimationFrame(bucle);
  }

  const observador = new ResizeObserver(() => {
    if (!lienzo.isConnected) return;
    ajustar();
    dibujar(performance.now());
  });
  observador.observe(lienzo);
  movimientoReducido.addEventListener('change', arrancar);
  ajustar();
  arrancar();
  // Con los sprites listos se repinta (necesario con movimiento reducido, donde no hay bucle)
  cargarSprites().then(() => lienzo.isConnected && dibujar(performance.now())).catch(() => {});
}

// Proyección isométrica 2:1 propia: (i, j) de la rejilla y z en unidades de altura
function crearProyector(anchoBaldosa, origenX, origenY) {
  return (i, j, z = 0) => [
    Math.round(origenX + ((i - j) * anchoBaldosa) / 2),
    Math.round(origenY + ((i + j) * anchoBaldosa) / 4 - z * ALTURA_UNIDAD * anchoBaldosa),
  ];
}

function poligono(ctx, puntos, relleno, grosorContorno) {
  ctx.beginPath();
  puntos.forEach(([x, y], indice) => (indice === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = relleno;
  ctx.fill();
  if (grosorContorno) {
    ctx.lineWidth = grosorContorno;
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = COLORES.contorno;
    ctx.stroke();
  }
}

// Caja con tres caras visibles: arriba, frente izquierdo (hacia +j) y frente derecho (hacia +i)
function dibujarCaja(ctx, proyectar, { i, j, ancho, fondo, z = 0, alto, colores, contorno }) {
  const techo = z + alto;
  poligono(ctx, [proyectar(i, j + fondo, techo), proyectar(i + ancho, j + fondo, techo), proyectar(i + ancho, j + fondo, z), proyectar(i, j + fondo, z)], colores.izquierda, contorno);
  poligono(ctx, [proyectar(i + ancho, j + fondo, techo), proyectar(i + ancho, j, techo), proyectar(i + ancho, j, z), proyectar(i + ancho, j + fondo, z)], colores.derecha, contorno);
  poligono(ctx, [proyectar(i, j, techo), proyectar(i + ancho, j, techo), proyectar(i + ancho, j + fondo, techo), proyectar(i, j + fondo, techo)], colores.arriba, contorno);
}

// Suelo de madera: cantos y baldosas en dos tonos alternos
function dibujarPlataforma(ctx, proyectar, contorno) {
  const cantos = { izquierda: COLORES.cantoIzquierdo, derecha: COLORES.cantoDerecho, arriba: COLORES.maderaClara };
  dibujarCaja(ctx, proyectar, { i: 0, j: 0, ancho: BALDOSAS, fondo: BALDOSAS, z: -GROSOR_PLATAFORMA, alto: GROSOR_PLATAFORMA, colores: cantos, contorno });
  for (let i = 0; i < BALDOSAS; i += 1) {
    for (let j = 0; j < BALDOSAS; j += 1) {
      const color = (i + j) % 2 === 0 ? COLORES.maderaClara : COLORES.maderaOscura;
      poligono(ctx, [proyectar(i, j), proyectar(i + 1, j), proyectar(i + 1, j + 1), proyectar(i, j + 1)], color);
    }
  }
  poligono(ctx, [proyectar(0, 0), proyectar(BALDOSAS, 0), proyectar(BALDOSAS, BALDOSAS), proyectar(0, BALDOSAS)], 'transparent', contorno);
}

function dibujarSombra(ctx, proyectar, i, j, anchoBaldosa) {
  const [x, y] = proyectar(i, j);
  ctx.fillStyle = COLORES.sombra;
  ctx.beginPath();
  ctx.ellipse(x, y, RADIO_SOMBRA.x * anchoBaldosa, RADIO_SOMBRA.y * anchoBaldosa, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Piezas ordenables por profundidad (i + j del centro)
function crearPiezas(ctx, proyectar, contorno, anchoBaldosa, tiempo, movimientoReducido) {
  const piezas = [];

  ESCALERA.forEach(({ i, j, alto }) => {
    piezas.push({ profundidad: i + j + 1, dibujar: () => dibujarCaja(ctx, proyectar, { i, j, ancho: 1, fondo: 1, alto, colores: COLORES.piedra, contorno }) });
  });

  piezas.push({
    profundidad: BANCO.i + BANCO.largo / 2 + BANCO.j + 0.3,
    dibujar: () => {
      dibujarCaja(ctx, proyectar, { i: BANCO.i, j: BANCO.j, ancho: BANCO.largo, fondo: 0.12, z: 0.4, alto: 0.45, colores: COLORES.banco, contorno });
      dibujarCaja(ctx, proyectar, { i: BANCO.i, j: BANCO.j + 0.12, ancho: BANCO.largo, fondo: 0.45, alto: 0.4, colores: COLORES.banco, contorno });
    },
  });

  MACETAS.forEach(({ i, j }) => {
    piezas.push({
      profundidad: i + j + 0.6,
      dibujar: () => {
        dibujarCaja(ctx, proyectar, { i, j, ancho: 0.6, fondo: 0.6, alto: 0.4, colores: COLORES.maceta, contorno });
        dibujarCaja(ctx, proyectar, { i: i + 0.08, j: j + 0.08, ancho: 0.44, fondo: 0.44, z: 0.4, alto: 0.5, colores: COLORES.hojas, contorno });
        dibujarCaja(ctx, proyectar, { i: i + 0.16, j: j + 0.16, ancho: 0.28, fondo: 0.28, z: 0.9, alto: 0.25, colores: COLORES.hojas, contorno });
      },
    });
  });

  PERSONAJES.forEach(({ i, j, mirarIzquierda, desfase }, indice) => {
    const [x, y] = proyectar(i, j);
    piezas.push({
      profundidad: i + j,
      dibujar: () => {
        dibujarSombra(ctx, proyectar, i, j, anchoBaldosa);
        dibujarPersonaje(ctx, { x, y, escala: anchoBaldosa, aspecto: ASPECTOS_ESCENA[indice], opciones: OPCIONES_ASPECTO, mirarIzquierda, animacion: 'quieto', tiempo: tiempo + desfase, movimientoReducido });
      },
    });
  });

  return piezas.sort((a, b) => a.profundidad - b.profundidad);
}

function pintarEscena(ctx, { ancho, alto, tiempo, movimientoReducido }) {
  const anchoBaldosa = Math.floor(Math.min(ancho / ANCHO_MAXIMO_RELATIVO, alto / ALTO_MAXIMO_RELATIVO));
  if (anchoBaldosa < ANCHO_BALDOSA_MINIMO) return;
  const origenX = ancho / 2;
  const origenY = (alto - ALTO_CONTENIDO_RELATIVO * anchoBaldosa) / 2 + MARGEN_SUPERIOR_RELATIVO * anchoBaldosa;
  const proyectar = crearProyector(anchoBaldosa, origenX, origenY);
  const contorno = Math.max(1, Math.round(anchoBaldosa / 50));

  dibujarPlataforma(ctx, proyectar, contorno);
  crearPiezas(ctx, proyectar, contorno, anchoBaldosa, tiempo, movimientoReducido).forEach((pieza) => pieza.dibujar());
}

function pintarSaludo(ctx, { ancho, alto, tiempo, movimientoReducido }) {
  const escala = Math.floor((alto - MARGEN_PIES_SALUDO) / ALTURA_RELATIVA);
  const x = ancho / 2;
  const y = alto - MARGEN_PIES_SALUDO;
  ctx.fillStyle = COLORES.sombra;
  ctx.beginPath();
  ctx.ellipse(x, y, RADIO_SOMBRA.x * escala, RADIO_SOMBRA.y * escala, 0, 0, Math.PI * 2);
  ctx.fill();
  dibujarPersonaje(ctx, { x, y, escala, aspecto: ASPECTO_SALUDO, opciones: OPCIONES_ASPECTO, animacion: 'quieto', tiempo, movimientoReducido });
}

export function iniciarEscena(lienzo) {
  animarLienzo(lienzo, pintarEscena);
}

export function iniciarSaludo(lienzo) {
  animarLienzo(lienzo, pintarSaludo);
}
