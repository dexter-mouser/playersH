# playersH

Juego de sala social en 2.5D isométrico. El PC muestra la sala (vista **anfitrión**, que se puede duplicar en una pantalla grande) y cada jugador usa su **celular como control**. Todo funciona en el navegador, en la misma red WiFi.

## Requisitos
- Node.js 20 o superior.
- PC y celulares conectados a la misma red.

## Instalar y ejecutar
```bash
npm install
npm start      # o npm run dev para reiniciar al guardar
```

Al arrancar, la consola muestra las direcciones:
- **Anfitrión (PC):** `http://<IP-local>:3000/anfitrion`
- **Control (celular):** `http://<IP-local>:3000/control`

El puerto se cambia con la variable de entorno `PUERTO`.

## Estructura
```
config/
  general.js           Constantes globales (puerto, rutas, reglas de sala, colores, módulos activos)
servidor/
  index.js             Arranque
  nucleo/              Servidor HTTP + Socket.IO, carga de módulos, IP local
  modulos/salas/       Crear salas, código y QR, entrada de jugadores, validación
  modulos/mando/       Recibe la entrada del celular y la pasa al mundo y al anfitrión
  modulos/mundo/       Física autoritativa de la sala isométrica (posiciones y choques)
publico/
  anfitrion/           Vista del PC: inicio, sala de espera y sala isométrica (Canvas 2D)
  control/             Vista del celular: entrada y mando
  nucleo/base.css      Estilos base compartidos
  nucleo/servicios/    Bus de eventos, carga de módulos y conexión Socket.IO
  404.html             Página de error
docs/                  Documentación por tema
```

## Cómo funciona
- El servidor Node (Express + Socket.IO) sirve las dos vistas y mantiene el estado del juego.
- Cada módulo del servidor vive en `servidor/modulos/<nombre>/modulo.js` y expone `nombre` e `iniciar({ io, config, eventos })`. Solo se cargan los listados en `config/general.js` → `modulosActivos`. Se comunican por el bus `eventos`, nunca importándose entre sí.
- `GET /estado` responde `{ "estado": "ok" }` para comprobar que el servidor está en marcha. Cualquier ruta desconocida devuelve `publico/404.html`.
- En el navegador, cada vista (`anfitrion`, `control`) tiene su `app.js` (arranque) y su `config.js` (módulos activos y textos). Sus módulos viven en `modulos/<nombre>/modulo.js` y se comunican solo por el bus de eventos de `publico/nucleo/servicios/eventos.js`.

## Flujo de una partida
1. **Inicio (PC):** fondo negro, título y menú «Crear sala», con teclado (Tab y Enter) o ratón.
2. **Sala (PC):** muestra un QR, el código de 4 letras, la dirección del control y 4 puestos de jugador.
3. **Entrada (celular):** el QR abre el control con el código ya puesto; si no, se escribe a mano. El jugador escribe su nombre (1 a 12 caracteres) y elige un color libre.
4. Al entrar, el puesto aparece en el PC con un aro de su color. Máximo 4 jugadores.
5. **Mando (celular, en horizontal):** joystick a la izquierda y botones A, B y Y a la derecha; en vertical pide girar el celular. A y B vibran al pulsarse (si el celular lo permite). En la sala de espera, el punto dentro del aro del puesto sigue al joystick.
6. **Listo:** cada jugador pulsa Y. Cuando todos están listos, el PC y los celulares muestran una cuenta atrás de 5 s; se cancela si alguien quita Listo, entra o sale.
7. **Sala isométrica (PC):** sala de 8 × 8 baldosas a pantalla completa. Cada jugador es un muñeco gris de bloques con un aro de su color en el suelo y su nombre encima; se mueve libremente con el joystick y el aro se rellena al pulsar A o B. En una esquina quedan el código y un QR pequeño: quien entra ahora aparece directo en la sala.
8. Si un jugador se desconecta, sale de la sala. Si el anfitrión se desconecta, la sala se cierra y los celulares vuelven al formulario.

Los eventos entre vistas y servidor están en [docs/eventos.md](docs/eventos.md).
