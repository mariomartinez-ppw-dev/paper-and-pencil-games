# Plan para incorporar Hex

## Propósito

Añadir Hex como tercer juego de la colección, conservando el flujo, la estética de papel y
lápiz, los jugadores compartidos, la persistencia y las pantallas enfrentadas.

La primera versión ofrecerá tableros de 7×7 y 9×9 y mostrará siempre el tablero completo,
sin zoom ni desplazamiento interno.

También se unificará la presentación de «Cómo jugar» en los tres juegos: una descripción
breve del objetivo seguida de tres o cuatro reglas ilustradas, sin historia ni consejos
estratégicos.

## Experiencia de Hex

### Catálogo y menú

- Título: **Hex**.
- Subtítulo: **Conecta tus lados / Connect your sides**.
- Frase del menú: **Un camino. Dos lados. / One path. Two sides.**
- Elementos del menú:
  - Continuar partida, cuando exista una partida activa.
  - Nueva partida.
  - Jugadores y puntuaciones.
  - Cómo jugar.
  - Volver a los juegos.

### Configuración de la partida

- Reutilizar la selección existente de jugador, nombre y color.
- Sugerir rojo y azul como colores iniciales, sin hacerlos obligatorios.
- Impedir que ambos jugadores utilicen el mismo color.
- Después de confirmar al jugador 2, mostrar una pantalla equivalente a la selección de
  página de Dots & Boxes:
  - Título: **Elige un tablero / Choose a board**.
  - **Partida rápida · 7×7 / Quick Game · 7×7**.
  - **Partida clásica · 9×9 / Classic Game · 9×9**.
  - **Atrás / Back** regresa a la configuración del jugador 2 sin perder su nombre o color.
- Reanudar una partida omitirá la configuración.
- Una revancha conservará el tamaño anterior.

### Tablero y partida

- Renderizar un tablero SVG romboidal, completo y responsive.
- Identificar los dos bordes opuestos de cada jugador con su color.
- En cada turno se ocupa una única casilla vacía.
- Las fichas colocadas no se mueven ni se eliminan.
- Detectar una cadena continua entre los dos bordes asignados al jugador.
- Hex no admite empates.
- Resaltar discretamente la última jugada.
- Al terminar, resaltar el camino ganador completo.
- Mantener los paneles enfrentados, cambio de color durante la partida, pausa, reinicio con
  confirmación, tablero final y revancha.
- Cambiar el color actualizará las fichas, los bordes y el camino resaltado, pero no alterará
  turnos, lados ni propiedad de las casillas.

### Regla de intercambio

- Después de la primera jugada, el segundo jugador elegirá entre **Intercambiar lados** y
  **Mantener lados**.
- El intercambio transferirá al segundo jugador los lados y la primera ficha.
- Las identidades y el historial de los jugadores permanecerán intactos.
- La decisión aparecerá una sola vez y se conservará al recargar la aplicación.

## Jugadores, resultados y persistencia

- Compartir el catálogo global de jugadores con los juegos existentes.
- Guardar por partida:
  - Jugadores y colores.
  - Tamaño del tablero.
  - Estado de todas las casillas.
  - Turno actual.
  - Lados asignados.
  - Estado y decisión de intercambio.
  - Ganador y camino ganador.
  - Fecha.
- «Jugadores y puntuaciones» mostrará nombre, color habitual, victorias, partidas y porcentaje
  de victorias.
- El detalle de un jugador mostrará victorias, derrotas e historial reciente con rival,
  resultado y tamaño del tablero.
- El resultado final reutilizará el diálogo compartido con victoria o derrota, revancha,
  tablero final y menú. No mostrará un marcador numérico.
- Continuar, recargar, abandonar, reiniciar y reemplazar una partida pendiente seguirán el
  comportamiento de los otros juegos.

## Cómo jugar

Cada juego tendrá una introducción breve y una guía ilustrada centrada únicamente en las
reglas.

### Hex

> Hex es un juego de conexión para dos jugadores. Conecta los dos lados de tu color antes que
> tu rival.

1. **Coloca una ficha.** Túrnense para ocupar una casilla vacía con su color.
2. **Conecta tus lados.** Las fichas que se tocan por cualquiera de sus seis lados forman una
   conexión.
3. **Completa el camino.** Gana quien conecte primero los dos bordes de su color con un camino
   continuo.
4. **Primera jugada.** Después de la primera ficha, el segundo jugador puede intercambiar
   lados o mantenerlos.

### Dots & Boxes

- Dibuja una línea.
- Cierra una caja.
- Juega otra vez al cerrar una caja.
- Gana quien consiga más cajas.

### Tic-Tac-Toe

- Coloca una marca.
- Alterna turnos.
- Forma tres en línea.
- Si se llena el tablero sin una línea ganadora, la partida termina en empate.

Las guías no incluirán historia, aperturas, tácticas, bloqueos recomendados ni consejos
estratégicos.

## Arquitectura prevista

- Crear un modelo de Hex independiente del DOM, con serialización, hidratación, validación de
  movimientos, intercambio y búsqueda del camino ganador.
- Registrar Hex en el catálogo, rutas, traducciones y almacenamiento.
- Reutilizar `renderPlayerSetup`, el selector de color y el diálogo de resultados.
- Generalizar la pantalla actual de selección de página para configurar tableros de distintos
  juegos.
- Extraer un panel común de jugador configurable para evitar una tercera implementación
  duplicada.
- Mantener el tablero, las reglas ilustradas, las estadísticas y los mensajes específicos
  dentro del módulo de Hex.
- Reducir la ramificación creciente de `src/main.js` mediante un controlador o adaptador común
  para menú, configuración, partida, resultado, reanudación y persistencia.

## Pruebas y criterios de aceptación

### Modelo

- Movimientos válidos e inválidos y alternancia correcta de turnos.
- Conexiones en las seis direcciones.
- Victorias en ambas orientaciones.
- Ausencia de falsos positivos.
- Reconstrucción del camino ganador.

### Intercambio

- Disponible únicamente después de la primera jugada.
- Transferencia correcta de lados y primera ficha.
- Rechazo de intentos posteriores.
- Restauración correcta después de recargar.

### Configuración y persistencia

- Selección de 7×7 y 9×9.
- Regreso al jugador 2 sin pérdida de datos.
- Revancha con el mismo tamaño.
- Reanudación sin repetir la configuración.
- Restauración de partidas activas y terminadas.
- Historial correcto y compatibilidad con los datos guardados por versiones anteriores.

### Interfaz y accesibilidad

- Tablero completo en móvil y escritorio.
- Temas claro y oscuro.
- Colores personalizados y paneles enfrentados.
- Distribución horizontal en pantallas de poca altura.
- Casillas operables por teclado, foco visible y etiquetas con fila, columna y estado.
- Anuncios accesibles de turno, intercambio y victoria.

### Verificación final

- Ejecutar lint, comprobación de formato, pruebas, cobertura y build de producción.
- Verificar manualmente ambos tamaños y los tres juegos en inglés y español.
- Realizar QA visual con Playwright, limpiando el almacenamiento antes de cada flujo.
- Guardar capturas, trazas y demás artefactos bajo `output/playwright/`.

## Decisiones y límites de la primera versión

- No incluir 11×11, inteligencia artificial, juego en línea, temporizador ni análisis
  estratégico.
- Implementar la regla de intercambio desde el inicio.
- Usar rojo y azul como valores sugeridos, no obligatorios.
- Asociar las estadísticas con la identidad del jugador, no con su color o lado.
- Mantener contenido equivalente en inglés y español.
- Priorizar la visibilidad del tablero completo; no incorporar zoom ni desplazamiento interno.

## Prompt para retomar la implementación

```text
Retoma la incorporación de Hex en este proyecto siguiendo HEX_PLAN.md como
especificación principal. Lee primero AGENTS.md y HEX_PLAN.md, inspecciona el
estado actual del repositorio y comprueba que el plan sigue siendo compatible.

Implementa el plan completo por etapas, preservando los cambios existentes.
Añade pruebas unitarias y de rutas, ejecuta lint, format:check, tests, cobertura
y build, y realiza la QA visual indicada con Playwright. No introduzcas
estrategias de Hex ni funciones fuera del alcance documentado. Si encuentras
una contradicción material entre el repositorio y el plan, detente y explícala
antes de cambiar el alcance.
```
