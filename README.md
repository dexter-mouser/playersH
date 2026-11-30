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
  nucleo/base.css      Variables de diseño (tema oscuro, acento, fuentes, espacios)
  nucleo/componentes.css  Panel, botón, campo y aviso de error compartidos
  nucleo/fuentes/      Pixelify Sans y su licencia OFL
  nucleo/servicios/    Bus de eventos, carga de módulos, conexión Socket.IO, crearElemento, iconos y avisos de error, anunciador para lectores de pantalla y dibujo del personaje
  404.html             Página de error
docs/                  Documentación por tema
```

## Cómo funciona
- El servidor Node (Express + Socket.IO) sirve las dos vistas y mantiene el estado del juego.
- Cada módulo del servidor vive en `servidor/modulos/<nombre>/modulo.js` y expone `nombre` e `iniciar({ io, config, eventos })`. Solo se cargan los listados en `config/general.js` → `modulosActivos`. Se comunican por el bus `eventos`, nunca importándose entre sí.
- `GET /estado` responde `{ "estado": "ok" }` para comprobar que el servidor está en marcha. Cualquier ruta desconocida devuelve `publico/404.html`.
- En el navegador, cada vista (`anfitrion`, `control`) tiene su `app.js` (arranque) y su `config.js` (módulos activos y textos). Sus módulos viven en `modulos/<nombre>/modulo.js` y se comunican solo por el bus de eventos de `publico/nucleo/servicios/eventos.js`.

## Flujo de una partida
1. **Inicio (PC):** portada con cielo azul, una escena isométrica con personajes, el logo y el panel «Menú principal» con el botón «Crear sala» (teclado o ratón).
2. **Sala (PC):** muestra un QR, el código de 4 letras, la dirección del control y 4 puestos de jugador.
3. **Entrada (celular):** el QR abre el control con el código ya puesto; si no, se escribe a mano. El jugador escribe su nombre (1 a 12 caracteres) y elige un color libre.
4. **Tu personaje (celular):** el jugador elige el color de piel, pelo, camiseta, pantalón y zapatos, con una vista previa fija. El celular recuerda la elección para la próxima partida.
5. Al entrar, el puesto aparece en el PC con su personaje, y un aro y el nombre en su color. Máximo 4 jugadores. Antes de empezar, el anfitrión puede expulsar a un jugador con el botón «Expulsar» de su puesto (pide confirmación); ese celular no puede volver a esa sala.
6. **Mando (celular, en horizontal):** fondo azul marino con bordes amarillos. Arriba, una barra con la cara del personaje, el nombre, el estado de la conexión («Conectado» o «Reconectando…») y el botón de ajustes (pantalla completa si el navegador la admite, vibración activada o no, y «Salir de la sala» con confirmación). A la izquierda, el joystick; en el centro, el personaje del jugador con su aspecto sobre una baldosa, que se mueve según lo que pulsa (anda, corre, salta, empuja, baila, gira y se pone de espaldas); debajo, el botón «Mensajes». A la derecha, los botones A, X, B e Y con su letra y el icono de su acción (Y pasa de «listo» a «bailar» al empezar). En vertical pide girar el celular. Los botones vibran al pulsarse y, al recibir un empujón, el celular vibra con otro patrón y el borde destella en rojo. En la sala de espera, el punto dentro del aro del puesto sigue al joystick.
7. **Listo:** cada jugador pulsa Y. Cuando todos están conectados y listos, el PC y los celulares muestran una cuenta atrás de 5 s; se cancela si alguien quita Listo, entra, sale o se desconecta.
8. **Sala isométrica (PC):** sala de 8 × 8 baldosas con suelo de madera a pantalla completa y una escalera de bloques de piedra (alturas 0,5, 1 y 1,5 baldosas) en una esquina. Cada jugador se ve con el personaje que eligió, un aro de su color en el suelo y su nombre encima. En una esquina quedan el código y un QR pequeño: quien entra ahora aparece directo en la sala.
   - Joystick: andar. X mantenido: correr. A: saltar (para subir la escalera). B: empujar a quien tengas delante (sale despedido y queda herido un momento, sin poder moverse). Y: bailar mientras se mantiene.
   - «Mensajes» en el celular: lista de 4 mensajes prescritos («¡Hola!», «¡Vamos!», «Jaja», «Adiós»); al elegir uno aparece en una burbuja sobre el personaje durante 3 s.
   - El personaje se ve de frente al bajar por la pantalla y de espaldas al subir, mirando a la izquierda o a la derecha según hacia dónde va.
9. **Desconexión:** si un celular pierde la conexión, su jugador queda en gris y conserva el puesto 30 s; al volver (solo o recargando la página) sigue donde estaba. Si el anfitrión se desconecta, la sala se cierra y los celulares vuelven al formulario.

Los eventos entre vistas y servidor están en [docs/eventos.md](docs/eventos.md).

## Diseño
- Solo tema oscuro, con acento naranja. Variables de diseño en `publico/nucleo/base.css` y componentes compartidos (panel, botón, campo, aviso) en `publico/nucleo/componentes.css`.
- Fuente de píxeles Pixelify Sans (licencia OFL, `publico/nucleo/fuentes/`) en títulos, botones y nombres; el resto en la fuente del sistema.
- Los personajes usan dos hojas de sprites, de frente y de espaldas en tres cuartos: `publico/nucleo/sprites/avatar-frente.png` y `avatar-espalda.png`, cada una con su mapa de fotogramas (`.json`). Tienen 38 fotogramas por vista: quieto (en reposo se usa siempre el primero), andar 12, correr 12, empujar 8, saltar 16 y herido 8. Mirando a la izquierda se dibujan en espejo, así hay 4 diagonales. El arte se dibuja tal cual (solo se quita el fondo, sin reducir píxeles) y con escalado suave; con los colores originales no se toca, y con otros colores de piel, pelo, camiseta, pantalón o zapatos se recolorea por paleta en el navegador. Los dibuja `publico/nucleo/servicios/personaje.js`, que comparten la portada, la sala isométrica, los puestos de la sala de espera, la vista previa del celular y el mando.
