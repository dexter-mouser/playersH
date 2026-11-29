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

  // Entrada del mando: el celular envía unas 30 veces por segundo; se descarta lo que llegue más rápido
  mando: {
    intervaloMinimoMs: 15,
  },

  // Mundo isométrico; distancias en baldosas
  mundo: {
    baldosas: 8,
    velocidad: 2.5, // baldosas por segundo con el joystick al máximo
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

    // Gestos y mensajes
    segundosSaludo: 1.5,
    segundosBurbuja: 3,
    umbralRueda: 0.5, // Inclinación mínima del joystick para elegir un mensaje
  },

  // Módulos del servidor que se cargan al arrancar (nombre de carpeta en servidor/modulos)
  modulosActivos: ['salas', 'mando', 'mundo'],
};
