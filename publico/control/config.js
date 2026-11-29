// Configuración de la vista control (celular)
export const configuracion = {
  modulosActivos: ['entrada'],
  longitudCodigo: 4,
  longitudMaxNombre: 12,
  textos: {
    titulo: 'Entrar a la sala',
    etiquetaCodigo: 'Código de sala',
    etiquetaNombre: 'Tu nombre',
    leyendaColor: 'Elige tu color',
    entrar: 'Entrar',
    entrando: 'Entrando…',
    tituloDentro: 'Ya estás dentro',
    mensajeDentro: 'Mira la pantalla del anfitrión.',
    errores: {
      'codigo-incompleto': 'Escribe las 4 letras del código.',
      'no-existe': 'No hay ninguna sala con ese código.',
      llena: 'La sala está llena.',
      'nombre-invalido': 'Escribe un nombre de 1 a 12 caracteres.',
      'color-invalido': 'Elige un color.',
      'color-ocupado': 'Ese color ya lo tiene otro jugador. Elige otro.',
      'ya-en-sala': 'Ya estás dentro de una sala.',
      'sin-conexion': 'No hay conexión con el servidor. Inténtalo de nuevo.',
      'sala-cerrada': 'El anfitrión cerró la sala.',
      interno: 'Algo falló. Inténtalo de nuevo.',
    },
  },
};
