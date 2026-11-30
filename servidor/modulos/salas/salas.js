import { randomInt, randomUUID } from 'node:crypto';

// Datos de un jugador que pueden verse en otras vistas (nunca el token)
export const datosPublicos = ({ id, nombre, color, aspecto, listo, conectado }) => ({ id, nombre, color, aspecto, listo, conectado });

// Registro de salas en memoria: lógica pura, sin sockets
export function crearRegistroSalas(config) {
  const salas = new Map();
  const { longitudCodigo, letrasCodigo, maxJugadores, intentosCodigo } = config.sala;

  // Devuelve null si no encuentra un código libre tras los intentos permitidos
  function generarCodigo() {
    for (let intento = 0; intento < intentosCodigo; intento += 1) {
      const codigo = Array.from({ length: longitudCodigo }, () => letrasCodigo[randomInt(letrasCodigo.length)]).join('');
      if (!salas.has(codigo)) return codigo;
    }
    return null;
  }

  function crear(idAnfitrion) {
    const codigo = generarCodigo();
    if (!codigo) return null;
    const sala = { codigo, idAnfitrion, estado: 'espera', temporizadorCuenta: null, jugadores: new Map(), bloqueadas: new Set(), tokensExpulsados: new Set() };
    salas.set(sala.codigo, sala);
    return sala;
  }

  function coloresLibres(sala) {
    const usados = new Set([...sala.jugadores.values()].map((jugador) => jugador.color));
    return config.colores.filter((color) => !usados.has(color.id)).map((color) => color.id);
  }

  // Los desconectados siguen ocupando su puesto mientras dura la espera de reconexión
  function estaLlena(sala) {
    return sala.jugadores.size >= maxJugadores;
  }

  function unir(sala, { nombre, color, aspecto }) {
    if (estaLlena(sala)) return { error: 'llena' };
    if (!coloresLibres(sala).includes(color)) return { error: 'color-ocupado' };
    const jugador = {
      id: randomUUID(),
      token: randomUUID(), // Permite volver a entrar con el mismo puesto
      nombre,
      color,
      aspecto,
      listo: false,
      conectado: true,
      temporizadorSalida: null,
    };
    sala.jugadores.set(jugador.id, jugador);
    return { jugador };
  }

  function buscarPorToken(sala, token) {
    return [...sala.jugadores.values()].find((jugador) => jugador.token === token);
  }

  // Un token nuevo en cada reconexión: el anterior deja de servir
  function rotarToken(jugador) {
    jugador.token = randomUUID();
  }

  function cerrar(codigo) {
    const sala = salas.get(codigo);
    sala?.jugadores.forEach((jugador) => clearTimeout(jugador.temporizadorSalida));
    salas.delete(codigo);
  }

  return {
    crear,
    unir,
    cerrar,
    coloresLibres,
    estaLlena,
    buscarPorToken,
    rotarToken,
    obtener: (codigo) => salas.get(codigo),
    quitar: (sala, id) => sala.jugadores.delete(id),
    listarJugadores: (sala) => [...sala.jugadores.values()].map(datosPublicos),
  };
}
