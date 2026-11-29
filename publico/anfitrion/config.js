// Configuración de la vista anfitrión
export const configuracion = {
  nombreJuego: 'playersH',
  modulosActivos: ['inicio', 'sala', 'mundo'],
  textos: {
    crearSala: 'Crear sala',
    creandoSala: 'Creando sala…',
    errorCrearSala: 'No se pudo crear la sala. Revisa que el servidor siga en marcha.',
    tituloSala: 'Únete a la sala',
    etiquetaCodigo: 'Código',
    instruccionesSala: 'Escanea el QR con el celular o abre la dirección y escribe el código.',
    jugadores: 'Jugadores',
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
    // Mensajes pre hechos, en el orden de la rueda: arriba, derecha, abajo, izquierda
    mensajes: ['¡Hola!', '¡Vamos!', 'Jaja', 'Adiós'],
    tituloMundo: 'Sala',
    etiquetaUnirse: 'Únete con',
    menuPrincipal: 'Menú principal',
    esquinaUnirse: 'Código para unirse a la sala',
    anuncios: {
      entro: '{nombre} entró',
      listo: '{nombre} está listo',
      desconectado: '{nombre} se desconectó',
      volvio: '{nombre} volvió',
      dice: '{nombre} dice: {mensaje}',
      cuenta: 'Empieza en {segundos}',
      cuentaCancelada: 'Cuenta atrás cancelada',
    },
  },
  // Suavizado del movimiento recibido: retraso de dibujo (ms) y estados guardados
  interpolacion: { retrasoMs: 100, maximoEstados: 30 },
  // Tamaños de los códigos QR en píxeles
  tamanoQr: { sala: 240, esquina: 96 },
  // Pasos: radianes por segundo, movimiento mínimo para contar como caminar y salto máximo entre cuadros
  pasos: { velocidadFase: 12, movimientoMinimo: 0.0005, segundosMaximosCuadro: 0.1 },
};
