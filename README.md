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
  nucleo/servicios/    Bus de eventos, carga de módulos, conexión Socket.IO, crearElemento y anunciador para lectores de pantalla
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
4. Al entrar, el puesto aparece en el PC con un aro de su color. Máximo 4 jugadores. Antes de empezar, el anfitrión puede expulsar a un jugador con el botón «Expulsar» de su puesto (pide confirmación); ese celular no puede volver a esa sala.
5. **Mando (celular, en horizontal):** el celular es solo un mando: joystick a la izquierda y botones A, B, X y Y a la derecha; en vertical pide girar el celular. Los botones vibran al pulsarse (si el celular lo permite). En la sala de espera, el punto dentro del aro del puesto sigue al joystick.
6. **Listo:** cada jugador pulsa Y. Cuando todos están conectados y listos, el PC y los celulares muestran una cuenta atrás de 5 s; se cancela si alguien quita Listo, entra, sale o se desconecta.
7. **Sala isométrica (PC):** sala de 8 × 8 baldosas a pantalla completa con una escalera de bloques grises (alturas 0,5, 1 y 1,5 baldosas) en una esquina. Cada jugador es un muñeco gris de bloques con un aro de su color en el suelo y su nombre encima. En una esquina quedan el código y un QR pequeño: quien entra ahora aparece directo en la sala.
   - Joystick: caminar. A: saltar (para subir la escalera). B: saludar. Y: bailar mientras se mantiene.
   - X mantenido: rueda de 4 mensajes sobre el muñeco («¡Hola!», «¡Vamos!», «Jaja», «Adiós»); el joystick elige y al soltar aparece la burbuja.
8. **Desconexión:** si un celular pierde la conexión, su jugador queda en gris y conserva el puesto 30 s; al volver (solo o recargando la página) sigue donde estaba. Si el anfitrión se desconecta, la sala se cierra y los celulares vuelven al formulario.

Los eventos entre vistas y servidor están en [docs/eventos.md](docs/eventos.md).
