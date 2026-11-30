# Eventos

## Socket.IO (servidor ↔ vistas)

Todas las peticiones usan acuse (`emitWithAck`) y responden `{ ok: true, ... }` o `{ ok: false, error }`.

| Evento | Quién lo envía | Datos | Respuesta correcta |
|---|---|---|---|
| `sala:crear` | anfitrión | `{}` | `{ codigo, urlControl, qr, maxJugadores, colores, baldosas, bloques, aspecto }` |
| `sala:consultar` | control | `{ codigo }` | `{ codigo, colores, coloresLibres, aspecto }` |
| `sala:unirse` | control | `{ codigo, nombre, color, aspecto }` | `{ codigo, jugador, token, colores, aspecto, estado }` |
| `sala:reconectar` | control | `{ codigo, token }` | igual que `sala:unirse` |
| `jugador:listo` | control (botón Y antes de empezar) | `{ listo }` | `{ listo }` |
| `sala:expulsar` | anfitrión (solo antes de empezar) | `{ id }` | `{}` |
| `sala:salir` | control («Salir de la sala» en los ajustes del mando) | `{}` | `{}` |

`jugador` son los datos públicos `{ id, nombre, color, aspecto, listo, conectado }`. El `token` solo lo recibe su propio celular, que lo guarda en `localStorage` para reconectar.

`aspecto` en las respuestas de `sala:crear` y `sala:consultar` son las listas de colores de `config/general.js` (tonos de piel y colores de pelo, camiseta, pantalón y zapatos; el primero de cada lista es el color original del sprite). El aspecto de un jugador son índices de esas listas: `{ piel, colorPelo, colorCamisa, colorPantalon, colorZapatos }`; el servidor pone a 0 cualquier índice inválido.

Avisos del servidor (sin acuse), al canal de la sala:

| Evento | Datos | Cuándo |
|---|---|---|
| `sala:actualizada` | `{ estado, jugadores, coloresLibres }` | Entra, sale, se desconecta o vuelve un jugador, o cambia su Listo |
| `sala:cuenta` | `{ segundos }` | Todos los jugadores están conectados y listos |
| `sala:cuenta-cancelada` | — | Alguien quita Listo, entra, sale o se desconecta durante la cuenta |
| `sala:empieza` | — | Termina la cuenta: el anfitrión pasa a la sala isométrica |
| `sala:cerrada` | — | Se desconecta el anfitrión |
| `sala:expulsado` | — | Solo al celular expulsado: vuelve al formulario y su dispositivo (IP) no puede volver a esa sala. Si estaba desconectado, al reconectar recibe el error `expulsado` |

Estados de la sala: `espera` → `cuenta` → `jugando`. En `jugando` ya no se usa Listo (`ya-empezo`) y quien entra aparece directo en el mundo.

### Reconexión
- El servidor detecta la desconexión con un latido de 5 s (`config/general.js` → `conexion`).
- El jugador desconectado conserva su puesto, nombre y color durante 30 s (`sala.segundosReconexion`); el PC lo muestra en gris.
- El celular reconecta solo (Socket.IO) o al recargar la página, con `sala:reconectar`. Si el servidor aún no había notado la caída, la conexión nueva sustituye a la vieja. Pasado el plazo sale de la sala (`sesion-perdida`).
- El token cambia en cada reconexión con éxito: el anterior deja de servir.
- Tras reconectar, el control emite en su bus `entrada:reconectado { estado, jugador }` para que el mando recupere su modo (Listo o juego).

### Límites
- Mensajes de Socket.IO de 4 KB como máximo, 8 conexiones por IP y 10 peticiones con acuse por segundo y socket (si se superan, se desconecta). Valores en `config/general.js` → `limites`.
- Solo se aceptan conexiones del mismo origen; las respuestas HTTP llevan CSP, `nosniff` y `Referrer-Policy`.

### Mando (volátil: si se pierde un paquete no se reenvía)

| Evento | Sentido | Datos |
|---|---|---|
| `control:entrada` | control → servidor | `{ x, y, botones: { a, b, x, y } }` |
| `jugador:entrada` | servidor → anfitrión | `{ id, x, y, botones }` |
| `control:mensaje` | control → servidor (no volátil, sin acuse) | `{ indice }` |

- `x` e `y` van de -1 a 1 (`y` negativa hacia arriba), con zona muerta del 12 %. Cada botón indica si está pulsado.
- El control envía 30 veces por segundo mientras hay entrada y un último estado en reposo al soltar.
- El servidor solo acepta entrada de jugadores dentro de una sala, la limita a un mensaje cada 15 ms, recorta los ejes a [-1, 1] con 2 decimales y la pasa al mundo y al anfitrión (canal `anfitrion:<código>`).
- `control:mensaje`: el jugador elige un mensaje prescrito en el celular. Solo se acepta de jugadores en una sala, con `indice` entero entre 0 y `totalMensajes - 1` (`config/general.js` → `mundo`) y como mucho uno por segundo por celular; el personaje muestra la burbuja 3 s.

### Mundo (volátil)

| Evento | Sentido | Datos |
|---|---|---|
| `mundo:estado` | servidor → anfitrión, 20 veces por segundo | `{ t, jugadores: [{ id, x, y, z, accion, corriendo, burbuja }] }` |
| `mundo:golpe` | servidor → celular del jugador empujado (no volátil) | — |

- `z`: altura sobre el suelo en baldosas. `accion`: `null`, `'empujar'`, `'herido'` o `'bailar'`. `corriendo`: si se mueve con X mantenido. `burbuja`: `null` o el índice del mensaje.
- `mundo:golpe` va al canal propio del jugador (`jugador:<código>:<id>`), al que entra su socket al unirse o reconectar; el celular vibra con su propio patrón y destella el borde del mando.
- El servidor calcula todo 60 veces por segundo (`servidor/modulos/mundo`). El anfitrión dibuja 100 ms en el pasado, interpolando entre los dos estados que rodean ese instante.

Controles en la sala:

| Botón | Acción |
|---|---|
| Joystick | Andar, más rápido cuanto más se inclina (dirección en pantalla convertida a ejes isométricos) |
| A | Saltar; sirve para subir la escalera de bloques |
| B | Empujar al jugador que tengas delante: sale despedido y queda herido un momento, sin poder moverse (con espera entre empujes) |
| Y | Antes de empezar: Listo. En la sala: bailar mientras se mantiene |
| X | Correr mientras se mantiene (con el joystick movido) |
| Mensajes | Botón bajo el personaje del mando: lista de mensajes prescritos; al elegir uno sale la burbuja |

Mensajes, por índice (textos en `publico/anfitrion/config.js` y `publico/control/config.js`, en el mismo orden): 0 «¡Hola!», 1 «¡Vamos!», 2 «Jaja», 3 «Adiós».

Errores posibles: `no-existe`, `llena`, `nombre-invalido`, `color-invalido`, `color-ocupado`, `ya-en-sala`, `ya-empezo`, `sesion-perdida`, `expulsado`, `interno`. El cliente añade `sin-conexion` si no hay respuesta en 5 s.

El servidor valida todo lo que recibe: el código (4 letras de `config/general.js`, sin I ni O), el nombre (sin caracteres de control, 1 a 12), el color (uno de la lista), el token y la entrada del mando.

## Bus interno del navegador

| Evento | Vista | Lo emite | Datos |
|---|---|---|---|
| `inicio:crear-sala` | anfitrión | inicio | — |
| `sala:error-crear` | anfitrión | sala | código de error |
| `sala:creada` | anfitrión | sala | `{ codigo }` |
| `sala:jugadores` | anfitrión | sala | `{ jugadores }` |
| `sala:empezada` | anfitrión | sala | `{ codigo, qr, colores, baldosas, bloques, opcionesAspecto, jugadores }` |
| `entrada:unido` | control | entrada | `{ codigo, jugador, color, estado }` |
| `entrada:salido` | control | entrada | — (sala cerrada, expulsión o sesión perdida: el mando deja de enviar) |
| `entrada:reconectado` | control | entrada | `{ estado, jugador }` |

## Bus interno del servidor

Los módulos del servidor reciben `eventos` (un `EventEmitter`) en `iniciar` y no se importan entre sí.

| Evento | Lo emite | Datos |
|---|---|---|
| `sala:empezada` | salas | `{ codigo, jugadores }` |
| `jugador:entra` | salas (solo en `jugando`) | `{ codigo, jugador }` |
| `jugador:desconectado` | salas | `{ codigo, id }` |
| `jugador:sale` | salas | `{ codigo, id }` |
| `sala:cerrada` | salas | `{ codigo }` |
| `mando:entrada` | mando | `{ codigo, id, entrada }` |
| `mando:mensaje` | mando | `{ codigo, id, indice }` |
