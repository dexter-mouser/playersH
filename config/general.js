// Constantes globales del proyecto
export const general = {
  nombreJuego: 'playersH',
  puerto: Number(process.env.PUERTO) || 3000,

  // Rutas públicas de cada vista
  rutas: {
    anfitrion: '/anfitrion',
    control: '/control',
  },

  // Reglas de la sala
  sala: {
    maxJugadores: 4,
    longitudCodigo: 4,
    letrasCodigo: 'ABCDEFGHJKLMNPQRSTUVWXYZ', // Sin I ni O para no confundir con 1 y 0
    longitudMaxNombre: 12,
    segundosCuenta: 5,
    segundosReconexion: 30, // Tiempo que un desconectado conserva su puesto
    intentosCodigo: 50, // Intentos de hallar un código libre antes de rendirse
  },

  // Límites contra abuso
  limites: {
    maxPaquetesBytes: 4096, // Tamaño máximo de un mensaje de Socket.IO
    maxSocketsPorIp: 8,
    eventosPorVentana: 10, // Eventos con acuse permitidos por socket en cada ventana
    ventanaEventosMs: 1000,
    eventosLimitados: ['sala:crear', 'sala:consultar', 'sala:unirse', 'sala:reconectar', 'jugador:listo', 'sala:expulsar'],
  },

  // Detección de desconexión de Socket.IO (latido)
  conexion: {
    intervaloLatidoMs: 5000,
    esperaLatidoMs: 5000,
  },

  // Colores que puede elegir cada jugador
  colores: [
    { id: 'rojo', nombre: 'Rojo', hex: '#e5484d' },
    { id: 'azul', nombre: 'Azul', hex: '#3e8ef7' },
    { id: 'verde', nombre: 'Verde', hex: '#30a46c' },
    { id: 'amarillo', nombre: 'Amarillo', hex: '#f5d90a' },
  ],

  // Colores del personaje (sprites del usuario recoloreados): el jugador elige un índice de cada lista.
  // El primero de cada lista es el color original del sprite
  aspecto: {
    tonosPiel: ['#f0b47c', '#d99a6c', '#a86b45', '#6e4529'],
    coloresPelo: ['#3a2622', '#1c1716', '#7a4a2c', '#c98d3e', '#e3d9c9', '#7d3c98'],
    coloresCamisa: ['#1c1c1e', '#ececec', '#c0392b', '#2e6bd1', '#2f9e44', '#e8b923', '#8e44ad', '#e67e22'],
    coloresPantalon: ['#c8c8c8', '#2c3e50', '#1d1f24', '#7b4b2a', '#3949ab', '#c9b99a'],
    coloresZapatos: ['#f4f4f4', '#1a1a1a', '#7b4b2a', '#c0392b', '#2e6bd1', '#9e9e9e'],
  },

  // Entrada del mando: el celular envía unas 30 veces por segundo; se descarta lo que llegue más rápido
  mando: {
    intervaloMinimoMs: 15,
  },

  // Mundo isométrico; distancias en baldosas
  mundo: {
    baldosas: 8,
    velocidad: 2.5, // baldosas por segundo al andar
    velocidadCorrer: 4, // baldosas por segundo al correr
    umbralCorrer: 0.9, // Inclinación del joystick a partir de la que se corre
    radioPersonaje: 0.3,
    ticksPorSegundo: 60,
    envioPorSegundo: 20,

    // Salto; las alturas (z) van en la misma unidad que el suelo (baldosas)
    velocidadSalto: 4.2, // velocidad vertical inicial
    gravedad: 11, // aceleración hacia abajo
    margenEscalon: 0.05, // tolerancia para subirse a un bloque

    // Escalera de bloques grises junto a la pared del fondo derecha: x, y = esquina; alto en z
    bloques: [
      { x: 5, y: 0, ancho: 1, fondo: 1, alto: 0.5 },
      { x: 6, y: 0, ancho: 1, fondo: 1, alto: 1 },
      { x: 7, y: 0, ancho: 1, fondo: 1, alto: 1.5 },
    ],

    // Empujar con B: alcance delante del personaje, impulso al empujado y tiempos
    alcanceEmpuje: 0.9, // baldosas desde el centro del que empuja
    anguloEmpuje: 70, // grados a cada lado de hacia donde mira
    fuerzaEmpuje: 5, // baldosas por segundo de impulso inicial
    frenadoEmpuje: 9, // pérdida de impulso por segundo
    segundosEmpujar: 0.45,
    segundosHerido: 0.6,
    segundosEntreEmpujes: 0.6,

    // Gestos y mensajes
    segundosBurbuja: 3,
    umbralRueda: 0.5, // Inclinación mínima del joystick para elegir un mensaje
  },

  // Módulos del servidor que se cargan al arrancar (nombre de carpeta en servidor/modulos)
  modulosActivos: ['salas', 'mando', 'mundo'],
};
