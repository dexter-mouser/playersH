// Configuración de la vista anfitrión
export const configuracion = {
  nombreJuego: 'playersH',
  modulosActivos: ['inicio', 'sala', 'mundo'],
  textos: {
    crearSala: 'Crear sala',
    creandoSala: 'Creando sala…',
    errorCrearSala: 'No se pudo crear la sala. Revisa que el servidor siga en marcha.',
    tituloSala: 'Únete',
    ayudaInicio: 'Usa Enter o haz clic',
    bienvenidaTitulo: '¡Bienvenido a playersH!',
    bienvenidaTexto: 'Crea una sala y únete con tu celular.',
    etiquetaCodigo: 'Código',
    instruccionesSala: 'Escanea el QR con el celular o abre la dirección y escribe el código.',
    jugadores: 'Jugadores',
    contadorJugadores: '{cantidad} de {maximo} jugadores',
    puestoLibre: 'Libre',
    altQr: 'Código QR para entrar a la sala',
    avisoListo: 'Cuando todos pulsen Y en el celular, empieza la sala.',
    empiezaEn: 'Empieza en',
    listo: 'Listo',
    esperando: 'Esperando',
    desconectado: 'Desconectado',
    expulsar: 'Expulsar',
    confirmarExpulsar: '¿Seguro? Expulsar',
    etiquetaExpulsar: 'Expulsar a {nombre}',
    // Mensajes prescritos: el celular envía el índice (mismo orden que publico/control/config.js)
    mensajes: ['¡Hola!', '¡Vamos!', 'Jaja', 'Adiós'],
    tituloMundo: 'Sala',
    etiquetaUnirse: 'Únete con',
    menuPrincipal: 'Menú principal',
    esquinaUnirse: 'Código para unirse a la sala',
    anuncios: {
      entro: '{nombre} entró',
      listo: '{nombre} marcó Listo',
      desconectado: '{nombre} se desconectó',
      volvio: '{nombre} volvió',
      dice: '{nombre} dice: {mensaje}',
      confirmarExpulsar: '¿Seguro? Expulsar a {nombre}',
      cuenta: 'Empieza en {segundos}',
      cuentaCancelada: 'Cuenta atrás cancelada',
    },
  },
  // Tiempo (ms) que espera la confirmación de «Expulsar» antes de cancelarse
  esperaConfirmacionExpulsarMs: 8000,
  // Suavizado del movimiento recibido: retraso de dibujo (ms) y estados guardados
  interpolacion: { retrasoMs: 100, maximoEstados: 30 },
  // Tamaños de los códigos QR en píxeles
  tamanoQr: { sala: 240, esquina: 96 },
  // Vista previa del personaje en cada puesto (px): lienzo, ancho de baldosa y margen bajo los pies
  vistaPrevia: { ancho: 120, alto: 144, escala: 100, margenPies: 16 },
  // Movimiento mínimo (baldosas por cuadro) para considerar que un personaje camina
  pasos: { movimientoMinimo: 0.0005 },
};
