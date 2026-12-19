# Fase opcional de lápiz para Hex y Sprouts

## Estado y contexto

Esta es la fase 5 del trabajo de animación y sonido. Queda pendiente de aprobación. Hex y Sprouts
siguen usando su presentación actual. Si se retoma, empezar por Hex, mostrar capturas o un video
corto y esperar la aprobación antes de pasar a Sprouts.

Las cuatro fases previas establecieron que el movimiento representa la acción recién aceptada y que
el sonido empieza con el trazo. Dots & Boxes revela la arista elegida. X/O dibuja cada marca y la línea
ganadora. Hangman dibuja las partes añadidas por un error. Sea Battle dibuja las marcas de disparo y
hundimiento. Hex y Sprouts todavía llaman a `audio.playMove` para su sonido de jugada.

La opción de dejar ambos juegos como están sigue siendo válida. El prototipo aporta valor si hace más
claro qué acaba de cambiar en el tablero sin dificultar el siguiente turno.

## Base compartida

- Reutilizar `animateStroke`, `animateStrokeSequence` y los atributos de lápiz de 6 unidades SVG con
  extremos redondos. Aplicarlos a los trazos nuevos, conservando el grosor de la cuadrícula de Hex y
  las curvas existentes de Sprouts. [Utilidad de trazo](src/game/stroke.js)
- Iniciar el efecto desde la jugada aceptada, después de guardar el estado. Mantener las zonas
  interactivas y las etiquetas accesibles actualizadas desde el primer momento. Usar `show()` y
  `clearBoardStrokeEffects()` para completar el dibujo anterior y cancelar sonidos pendientes al
  reemplazar el tablero o salir. [Flujo de jugadas](src/main.js)
- Usar `playPencilStroke` con el ajuste general y el del juego. Aprovechar la selección y variación
  de las muestras existentes y separar los tonos de victoria mediante `playScoreTone`. Si el audio
  aún no está listo, mostrar el efecto visual a tiempo. Con movimiento reducido, mostrar la ficha o
  el punto completos de inmediato y conservar el sonido que corresponda. [Servicio de audio](src/services/audio.js)
- Al recargar, reanudar o ver una repetición o resultado, mostrar la ficha o el punto completos.
  Mantener las reglas, el modelo y las partidas guardadas compatibles.

## Hex · sombreado de la ficha nueva

**Propuesta.** Rellenar solo la ficha recién colocada con un sombreado de lápiz de unos **150 ms**.
Probar un recorrido corto de ida y vuelta, recortado a la silueta circular que ya usa el tablero.
El sombreado usa el color del jugador y empieza con una sola muestra de lápiz. Al terminar se ve la
ficha sólida habitual. El resto del tablero y el indicador de última jugada conservan su aspecto.

**Dónde retomar.** `moveHex(cell)` recibe el resultado de `hexGame.play(cell)`. `renderHexBoard`
renderiza las fichas como círculos `.hex-stone`, mientras que `data-hex-cell` identifica los controles
interactivos y puede faltar en una ficha ocupada. Añadir una referencia de vista para la ficha nueva
que permita animarla después de guardar y renderizar. [Vista de Hex](src/games/hex/view.js)

**Casos a resolver.** `result.swapped` indica un intercambio de lados y de la primera ficha. Mantener
su confirmación actual y animar el sombreado únicamente cuando se ocupa una casilla nueva. En una
victoria, dejar que el sombreado termine antes de llamar a `playHexWinningTrace()` y conservar la
secuencia existente del camino ganador. Ajustar el momento de abrir el resultado si el sombreado
consume parte del tiempo reservado al camino. [Modelo de Hex](src/games/hex/Game.js)

## Sprouts · toque de lápiz para el punto nuevo

**Propuesta.** Al aceptar una curva, mostrarla completa y revelar solo el punto nuevo con un toque
de lápiz de unos **80 ms** y un sonido breve. Conservar la silueta orgánica, el tamaño y la posición
del punto final. El trazo aplica tanto al dibujo libre como a la curva generada al conectar dos puntos
con ratón, toque o teclado. La curva mantiene el comportamiento que tiene hoy en ambos casos.

**Dónde retomar.** `moveSprouts(startId, endId, points)` ya pasa por `prepareMove` y `play`. El
resultado aceptado incluye `newSpot.id`. Usar ese identificador para localizar únicamente su marca
SVG, separada del botón de la capa interactiva. Mantener visibles y correctos los contadores de vidas,
la previsualización y la selección de extremos. [Vista de Sprouts](src/games/sprouts/view.js)

**Casos a resolver.** Las curvas rechazadas conservan su aviso actual. El punto nuevo debe quedar
disponible para el siguiente turno desde que se guarda la jugada, incluso mientras se dibuja. Si la
curva termina la partida, conservar el aviso y sonido de victoria existentes después del toque. El
problema de detección de jugadas legales se sigue por separado y debe tenerse en cuenta al elegir la
posición de prueba para una victoria. [Plan de jugadas legales de Sprouts](SPROUTS_LEGAL_MOVE_PLAN.md)

## Validación para cerrar cada juego

- Hex en **7×7 y 9×9**. Probar primera ficha, intercambio, conservación de lados, respuesta rápida,
  ficha ganadora, camino completo y resultado. Ejecutar `npm run qa:hex` cuando esté disponible su
  navegador autorizado. El script puede instalar Chromium. Para comprobaciones locales usar
  Firefox y respetar las indicaciones del repositorio antes de instalar otro navegador. [QA de Hex](README.md#hex-browser-qa)
- Sprouts con **2 y 3 puntos iniciales**. Probar conexión por selección y trazado libre, un lazo
  válido, una curva rechazada, punto recién creado, vidas agotadas y un final legítimo.
- Ambos juegos en claro y oscuro, escritorio y móvil, con ratón, toque y teclado. Probar sonidos
  generales e individuales, movimiento reducido, jugadas rápidas, salida durante el trazo,
  reanudación, revancha y repetición. Ejecutar `npm test`, `npm run lint`, `npm run format:check` y
  `npm run build`.
- Guardar capturas o un video corto en `output/playwright/`. Sigue pendiente comprobar la sincronía
  audible en Chrome para Android y Safari para iOS con dispositivos disponibles. Si aparece un
  retraso perceptible, informarlo en la revisión antes de pasar al otro juego.
