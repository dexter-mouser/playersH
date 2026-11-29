// Configuración de la vista control (celular)
export const configuracion = {
  modulosActivos: ['entrada', 'mando'],
  longitudCodigo: 4,
  longitudMaxNombre: 12,
  mando: {
    envioPorSegundo: 30,
    vibracionMs: 20,
    zonaMuerta: 0.12, // Inclinación mínima del joystick para moverse
    recorridoPerilla: 0.6, // Fracción del radio que se desplaza la perilla
    repeticionesReposo: 3, // Veces que se envía el reposo por si se pierde un paquete
  },
  // Reintentos de sala:reconectar (el servidor puede tardar en notar la caída del socket viejo)
  reconexion: {
    reintentos: 3,
    esperaMs: 1000,
  },
  textos: {
    mando: 'Mando',
    joystick: 'Joystick: arrastra para mover',
    girar: 'Gira el celular en horizontal para jugar.',
    botonListo: 'Y: listo',
    botonBailar: 'Y: bailar',
    botonSaltar: 'A: saltar',
    botonSaludar: 'B: saludar',
    botonMensajes: 'X: mensajes (mantén y elige con el joystick)',
    reconectando: 'Reconectando…',
    pulsaListo: 'Pulsa Y cuando estés listo',
    esperandoDemas: 'Listo. Esperando a los demás…',
    empiezaEn: 'Empieza en',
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
      expulsado: 'El anfitrión te sacó de esta sala.',
      'sesion-perdida': 'Pasó demasiado tiempo desconectado. Vuelve a entrar.',
      interno: 'Algo falló. Inténtalo de nuevo.',
    },
  },
};
