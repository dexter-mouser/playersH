import { randomInt } from 'node:crypto';

// Registro de salas en memoria: lógica pura, sin sockets
export function crearRegistroSalas(config) {
  const salas = new Map();
  const { longitudCodigo, letrasCodigo, maxJugadores } = config.sala;

  function generarCodigo() {
    let codigo;
    do {
      codigo = Array.from({ length: longitudCodigo }, () => letrasCodigo[randomInt(letrasCodigo.length)]).join('');
    } while (salas.has(codigo));
    return codigo;
  }

  function crear(idAnfitrion) {
    const sala = { codigo: generarCodigo(), idAnfitrion, estado: 'espera', temporizadorCuenta: null, jugadores: new Map() };
    salas.set(sala.codigo, sala);
    return sala;
  }

  function coloresLibres(sala) {
    const usados = new Set([...sala.jugadores.values()].map((jugador) => jugador.color));
    return config.colores.filter((color) => !usados.has(color.id)).map((color) => color.id);
  }

  function estaLlena(sala) {
    return sala.jugadores.size >= maxJugadores;
  }

  function unir(sala, id, { nombre, color }) {
    if (estaLlena(sala)) return { error: 'llena' };
    if (!coloresLibres(sala).includes(color)) return { error: 'color-ocupado' };
    const jugador = { id, nombre, color, listo: false };
    sala.jugadores.set(id, jugador);
    return { jugador };
  }

  return {
    crear,
    unir,
    coloresLibres,
    estaLlena,
    obtener: (codigo) => salas.get(codigo),
    cerrar: (codigo) => salas.delete(codigo),
    quitar: (sala, id) => sala.jugadores.delete(id),
    listarJugadores: (sala) => [...sala.jugadores.values()],
  };
}
