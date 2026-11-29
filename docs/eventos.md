# Eventos

## Socket.IO (servidor ↔ vistas)

Todas las peticiones usan acuse (`emitWithAck`) y responden `{ ok: true, ... }` o `{ ok: false, error }`.

| Evento | Quién lo envía | Datos | Respuesta correcta |
|---|---|---|---|
| `sala:crear` | anfitrión | `{}` | `{ codigo, urlControl, qr, maxJugadores, colores }` |
| `sala:consultar` | control | `{ codigo }` | `{ codigo, colores, coloresLibres }` |
| `sala:unirse` | control | `{ codigo, nombre, color }` | `{ codigo, jugador, colores }` |

Avisos del servidor (sin acuse), al canal de la sala:

| Evento | Datos | Cuándo |
|---|---|---|
| `sala:actualizada` | `{ jugadores, coloresLibres }` | Entra o sale un jugador |
| `sala:cerrada` | — | Se desconecta el anfitrión |

### Mando (volátil: si se pierde un paquete no se reenvía)

| Evento | Sentido | Datos |
|---|---|---|
| `control:entrada` | control → servidor | `{ x, y, a, b }` |
| `jugador:entrada` | servidor → anfitrión | `{ id, x, y, a, b }` |

- `x` e `y` van de -1 a 1 (`y` negativa hacia arriba), con zona muerta del 12 %. `a` y `b` indican si el botón está pulsado.
- El control envía 30 veces por segundo mientras hay entrada y un último estado en reposo al soltar.
- El servidor solo acepta entrada de jugadores dentro de una sala, la limita a un mensaje cada 15 ms, recorta los ejes a [-1, 1] con 2 decimales y la reenvía solo al anfitrión (canal `anfitrion:<código>`).

Errores posibles: `no-existe`, `llena`, `nombre-invalido`, `color-invalido`, `color-ocupado`, `ya-en-sala`, `interno`. El cliente añade `sin-conexion` si no hay respuesta en 5 s.

El servidor valida todo lo que recibe: el código (4 letras de `config/general.js`, sin I ni O), el nombre (sin caracteres de control, 1 a 12) y el color (uno de la lista).

## Bus interno del navegador

| Evento | Vista | Lo emite | Datos |
|---|---|---|---|
| `inicio:crear-sala` | anfitrión | inicio | — |
| `sala:error-crear` | anfitrión | sala | código de error |
| `sala:creada` | anfitrión | sala | `{ codigo }` |
| `entrada:unido` | control | entrada | `{ codigo, jugador, color }` |
