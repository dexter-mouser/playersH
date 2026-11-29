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
  },

  // Módulos del servidor que se cargan al arrancar (nombre de carpeta en servidor/modulos)
  modulosActivos: ['salas', 'mando', 'mundo'],
};
