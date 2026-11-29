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
  general.js           Constantes globales (puerto, rutas, módulos activos)
servidor/
  index.js             Arranque
  nucleo/              Servidor HTTP + Socket.IO, carga de módulos, IP local
  modulos/             Una funcionalidad por carpeta (salas, jugadores…)
publico/
  anfitrion/           Vista del PC: inicio, sala y lobby
  control/             Vista del celular: entrada y mando
  nucleo/servicios/    Código compartido entre las dos vistas
docs/                  Documentación por tema
```

## Cómo funciona
- El servidor Node (Express + Socket.IO) sirve las dos vistas y mantiene el estado del juego.
- Cada módulo del servidor vive en `servidor/modulos/<nombre>/modulo.js` y expone `nombre` e `iniciar({ io, config })`. Solo se cargan los listados en `config/general.js` → `modulosActivos`.
- `GET /estado` responde `{ "estado": "ok" }` para comprobar que el servidor está en marcha. Cualquier ruta desconocida devuelve `publico/404.html`.
- En el navegador, cada vista (`anfitrion`, `control`) tiene su `app.js` (arranque) y su `config.js` (módulos activos y textos). Sus módulos viven en `modulos/<nombre>/modulo.js` y se comunican solo por el bus de eventos de `publico/nucleo/servicios/eventos.js`.

## Vista anfitrión
- **Inicio:** fondo negro, título y menú con «Crear sala». Se maneja con teclado (Tab y Enter) o ratón. Al elegir, emite el evento `inicio:crear-sala`.
