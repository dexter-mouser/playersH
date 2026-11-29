// Constantes globales del proyecto
export const general = {
  nombreJuego: 'playersH',
  puerto: Number(process.env.PUERTO) || 3000,

  // Rutas públicas de cada vista
  rutas: {
    anfitrion: '/anfitrion',
    control: '/control',
  },

  // Módulos del servidor que se cargan al arrancar (nombre de carpeta en servidor/modulos)
  modulosActivos: [],
};
