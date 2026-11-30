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
    vibracionGolpe: [90, 60, 90], // Patrón (ms) al recibir un empujón
    claveVibracion: 'playersh:vibracion', // localStorage: interruptor de vibración (activa por defecto)
    // Animación del personaje del mando según la entrada local
    figura: {
      duracionSaltoS: 1.25, // 16 fotogramas de saltar a 13 fps
      duracionEmpujeS: 0.45,
      umbralIzquierda: 0.2, // |x| mínima para girar de lado
      umbralEspalda: 0.3, // |y| mínima para mirar de frente o de espaldas
      fraccionAltura: 0.62, // Parte del alto del canvas que ocupa el personaje
      dprMaximo: 2,
      miniatura: { tamano: 36, alturaPersonaje: 92, piesY: 82 }, // piesY: la cara queda en el centro del círculo
      plataforma: {
        cima: '#9aa3b2',
        ladoIzquierdo: '#6f7787',
        ladoDerecho: '#5a6170',
        contorno: '#0b0f1a',
        grosorContorno: 2,
      },
    },
  },
  // Reintentos de sala:reconectar (el servidor puede tardar en notar la caída del socket viejo)
  reconexion: {
    reintentos: 3,
    esperaMs: 1000,
  },
  // Partes del aspecto: clave del índice y lista en `aspecto` de sala:consultar (todas son colores)
  partesAspecto: [
    { clave: 'piel', lista: 'tonosPiel', etiqueta: 'Piel', tipo: 'color' },
    { clave: 'colorPelo', lista: 'coloresPelo', etiqueta: 'Pelo', tipo: 'color' },
    { clave: 'colorCamisa', lista: 'coloresCamisa', etiqueta: 'Camiseta', tipo: 'color' },
    { clave: 'colorPantalon', lista: 'coloresPantalon', etiqueta: 'Pantalón', tipo: 'color' },
    { clave: 'colorZapatos', lista: 'coloresZapatos', etiqueta: 'Zapatos', tipo: 'color' },
  ],
  // Nombre de cada color, en el mismo orden que las listas de config/general.js → aspecto
  nombresColores: {
    tonosPiel: ['Clara', 'Media', 'Morena', 'Oscura'],
    coloresPelo: ['Castaño oscuro', 'Negro', 'Castaño', 'Rubio', 'Canoso', 'Morado'],
    coloresCamisa: ['Negro', 'Blanco', 'Rojo', 'Azul', 'Verde', 'Amarillo', 'Morado', 'Naranja'],
    coloresPantalon: ['Gris claro', 'Azul marino', 'Negro', 'Marrón', 'Añil', 'Beige'],
    coloresZapatos: ['Blanco', 'Negro', 'Marrón', 'Rojo', 'Azul', 'Gris'],
  },
  // Vista previa del personaje (canvas, en px) y colores de dibujo
  previa: {
    ancho: 200,
    alto: 240,
    margenPies: 26,
    fraccionAltura: 0.82, // Parte del alto que ocupa el personaje
    escalaReferencia: 100,
    dprMaximo: 2,
    colorAura: 'rgba(0, 0, 0, 0.35)',
    grosorAro: 5,
    radioAura: { x: 52, y: 18 },
    radioAro: { x: 46, y: 15 },
  },
  textos: {
    mando: 'Mando',
    joystick: 'Joystick: arrastra o usa las flechas o WASD para mover',
    anuncios: { cuenta: 'Empieza en {n}', cancelada: 'Cuenta atrás cancelada' },
    opcionDeTotal: '{n} de {total}',
    girar: 'Gira el celular en horizontal para jugar.',
    pantallaCompleta: 'Pantalla completa',
    botonListo: 'Y: listo',
    botonBailar: 'Y: bailar',
    botonSaltar: 'A: saltar',
    botonEmpujar: 'B: empujar',
    botonCorrer: 'X: correr (mantén pulsado)',
    botonMensajes: 'Mensajes',
    mensajes: ['¡Hola!', '¡Vamos!', 'Jaja', 'Adiós'],
    tituloMensajes: 'Mensajes',
    mensajesSoloEnJuego: 'Los mensajes se activan cuando empieza la partida',
    cerrar: 'Cerrar',
    conectado: 'Conectado',
    ajustes: 'Ajustes',
    tituloAjustes: 'Ajustes',
    vibracion: 'Vibración',
    activada: 'Activada',
    desactivada: 'Desactivada',
    salirSala: 'Salir de la sala',
    confirmarSalir: '¿Seguro? Salir',
    reconectando: 'Reconectando…',
    pulsaListo: 'Pulsa Y cuando estés listo',
    esperandoDemas: 'Listo. Esperando a los demás…',
    empiezaEn: 'Empieza en',
    titulo: 'Entrar a la sala',
    etiquetaCodigo: 'Código de sala',
    etiquetaNombre: 'Tu nombre',
    leyendaColor: 'Elige tu color',
    colorOcupado: 'Ocupado',
    siguiente: 'Siguiente',
    tituloPersonaje: 'Tu personaje',
    vistaPrevia: 'Vista previa de tu personaje',
    volver: 'Volver',
    anterior: 'anterior',
    siguienteOpcion: 'siguiente',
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
