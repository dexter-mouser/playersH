# Eventos

## Socket.IO (servidor ↔ vistas)

Todas las peticiones usan acuse (`emitWithAck`) y responden `{ ok: true, ... }` o `{ ok: false, error }`.

| Evento | Quién lo envía | Datos | Respuesta correcta |
|---|---|---|---|
| `sala:crear` | anfitrión | `{}` | `{ codigo, urlControl, qr, maxJugadores, colores, baldosas }` |
| `sala:consultar` | control | `{ codigo }` | `{ codigo, colores, coloresLibres }` |
| `sala:unirse` | control | `{ codigo, nombre, color }` | `{ codigo, jugador, colores, estado }` |
| `jugador:listo` | control (botón Y) | `{ listo }` | `{ listo }` |

Avisos del servidor (sin acuse), al canal de la sala:

| Evento | Datos | Cuándo |
|---|---|---|
| `sala:actualizada` | `{ estado, jugadores, coloresLibres }` | Entra o sale un jugador, o cambia su Listo |
| `sala:cuenta` | `{ segundos }` | Todos los jugadores están listos |
| `sala:cuenta-cancelada` | — | Alguien quita Listo, entra o sale durante la cuenta |
| `sala:empieza` | — | Termina la cuenta: el anfitrión pasa a la sala isométrica |
| `sala:cerrada` | — | Se desconecta el anfitrión |

Estados de la sala: `espera` → `cuenta` → `jugando`. En `jugando` ya no se usa Listo (`ya-empezo`) y quien entra aparece directo en el mundo.

### Mundo (volátil)

| Evento | Sentido | Datos |
|---|---|---|
| `mundo:estado` | servidor → anfitrión, 20 veces por segundo | `{ t, jugadores: [{ id, x, y, a, b }] }` |

El servidor calcula las posiciones 60 veces por segundo (`servidor/modulos/mundo`): sala de 8 × 8 baldosas, velocidad 2,5 baldosas/s, choques entre personajes y con las paredes. El joystick indica dirección en pantalla y se convierte a los ejes isométricos. El anfitrión dibuja 100 ms en el pasado, interpolando entre los dos estados recibidos que rodean ese instante.

### Mando (volátil: si se pierde un paquete no se reenvía)

| Evento | Sentido | Datos |
|---|---|---|
| `control:entrada` | control → servidor | `{ x, y, a, b }` |
| `jugador:entrada` | servidor → anfitrión | `{ id, x, y, a, b }` |

- `x` e `y` van de -1 a 1 (`y` negativa hacia arriba), con zona muerta del 12 %. `a` y `b` indican si el botón está pulsado.
- El control envía 30 veces por segundo mientras hay entrada y un último estado en reposo al soltar.
- El servidor solo acepta entrada de jugadores dentro de una sala, la limita a un mensaje cada 15 ms, recorta los ejes a [-1, 1] con 2 decimales y la reenvía solo al anfitrión (canal `anfitrion:<código>`).

Errores posibles: `no-existe`, `llena`, `nombre-invalido`, `color-invalido`, `color-ocupado`, `ya-en-sala`, `ya-empezo`, `interno`. El cliente añade `sin-conexion` si no hay respuesta en 5 s.

El servidor valida todo lo que recibe: el código (4 letras de `config/general.js`, sin I ni O), el nombre (sin caracteres de control, 1 a 12) y el color (uno de la lista).

## Bus interno del navegador

| Evento | Vista | Lo emite | Datos |
|---|---|---|---|
| `inicio:crear-sala` | anfitrión | inicio | — |
| `sala:error-crear` | anfitrión | sala | código de error |
| `sala:creada` | anfitrión | sala | `{ codigo }` |
| `sala:jugadores` | anfitrión | sala | `{ jugadores }` |
| `sala:empezada` | anfitrión | sala | `{ codigo, qr, colores, baldosas, jugadores }` |
| `entrada:unido` | control | entrada | `{ codigo, jugador, color, estado }` |

## Bus interno del servidor

Los módulos del servidor reciben `eventos` (un `EventEmitter`) en `iniciar` y no se importan entre sí.

| Evento | Lo emite | Datos |
|---|---|---|
| `sala:empezada` | salas | `{ codigo, jugadores }` |
| `jugador:entra` | salas (solo en `jugando`) | `{ codigo, jugador }` |
| `jugador:sale` | salas | `{ codigo, id }` |
| `sala:cerrada` | salas | `{ codigo }` |
| `mando:entrada` | mando | `{ codigo, id, entrada }` |
