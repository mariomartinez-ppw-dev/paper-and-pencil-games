# Plan de repetición de la última partida

## Estado

Implementado el 9 de diciembre de 2026.

- Registro cronológico, reconstrucción pura y compatibilidad implementados en los cuatro juegos.
- Controles compartidos, orientación por jugador, velocidades y retorno a resultados implementados.
- Pruebas unitarias, de vistas, lint, formato y build de producción completados.
- La ejecución de QA automatizada en navegador quedó omitida por indicación del usuario.

## Objetivo

Permitir que cualquiera de los dos jugadores reproduzca, de forma automática o paso a paso, la
partida que acaba de terminar en cualquiera de los cuatro juegos:

- Dots & Boxes
- Tres en raya
- Hex
- Sprouts

La repetición estará disponible solamente desde el resultado de la última partida terminada. No se
añadirá un catálogo de repeticiones históricas.

## Decisiones de experiencia de usuario

### Entrada a la repetición

- Añadir `Repetir jugadas` a las acciones de resultado de cada jugador.
- Colocarlo después de `Ver tablero final` y antes de `Revancha` y `Menú`.
- Registrar qué jugador abrió la repetición para orientar los controles hacia su lado del
  dispositivo.
- Cerrar el resultado antes de mostrar la repetición.

### Panel de controles

El panel usará el mismo fondo de papel, borde y lenguaje visual que los resultados y el selector de
color. Visualmente parecerá parte de la misma familia de componentes, pero no será un modal
bloqueante: el tablero debe permanecer despejado y visible.

- Si lo abre el jugador 1, colocar el panel debajo del tablero y orientarlo hacia ese jugador.
- Si lo abre el jugador 2, colocarlo al lado opuesto del tablero y rotarlo hacia ese jugador.
- No oscurecer el tablero ni cubrir las jugadas.
- Mantener áreas táctiles de al menos 44 × 44 píxeles.

Controles, de izquierda a derecha:

1. `|◀` — volver al inicio.
2. `‹` — mostrar la jugada anterior.
3. `▶` / `‖` — reproducir o pausar.
4. `›` — mostrar la jugada siguiente.
5. `1×` — cambiar la velocidad.

El panel también mostrará:

- `Inicio · 0 de N` antes de la primera jugada.
- `Jugada X de N` durante la reproducción.
- `Final · N de N` al terminar.
- Una línea de progreso con una representación clara de la posición actual.
- `← Resultados` para abandonar la repetición.

Cada icono tendrá un nombre accesible aunque no muestre texto permanentemente.

### Comportamiento

- La reproducción comenzará automáticamente unos 600 ms después de pulsar `Repetir jugadas`.
- Con `prefers-reduced-motion: reduce`, comenzará pausada.
- Pulsar anterior o siguiente pausará la reproducción y mostrará exactamente ese estado.
- Pulsar reproducir continuará desde la posición actual.
- Al llegar al final, la reproducción quedará pausada mostrando el tablero final.
- No se abrirán automáticamente los resultados al terminar; el usuario decidirá cuándo volver.
- `← Resultados` restaurará el tablero final, reabrirá el resultado del mismo jugador y devolverá
  el foco al botón `Repetir jugadas`.
- Cambiar de ruta, iniciar una revancha o comenzar una partida nueva cancelará cualquier temporizador
  de reproducción.

### Velocidades

Ofrecer tres velocidades, recorridas cíclicamente desde un solo control:

- `0.5×` — revisión detallada.
- `1×` — velocidad inicial y recomendada.
- `2×` — revisión rápida.

Como referencia, `1×` dejará cerca de un segundo entre jugadas. Sprouts puede usar una transición
algo más larga para hacer visible el recorrido de cada curva.

## Alcance funcional

### Incluido

- Repetición de la partida recién terminada.
- Inicio automático, pausa y reanudación.
- Navegación hacia delante y hacia atrás, jugada por jugada.
- Regreso inmediato al comienzo.
- Tres velocidades.
- Orientación del panel según el jugador que lo abrió.
- Persistencia suficiente para repetir después de refrescar la pantalla de resultado.
- Compatibilidad con teclado, lectores de pantalla, temas claro y oscuro y movimiento reducido.

### Fuera de alcance

- Biblioteca o historial de repeticiones.
- Compartir o exportar una repetición.
- Editar, ramificar o continuar una partida desde un estado reproducido.
- Barra de tiempo con arrastre en la primera versión.
- Reproducir partidas antiguas que no tengan un registro cronológico de jugadas.

## Diseño técnico

### Registro cronológico

Cada modelo guardará una lista explícita e inmutable de acciones reproducibles. La lista será parte
de la partida activa y de `completed`, pero el resumen estadístico de `history` continuará siendo
pequeño y no almacenará la repetición completa.

Formato conceptual:

```js
game.moves = [
  // Una acción serializable por jugada.
];
```

Acciones por juego:

- **Dots & Boxes:** identificador de la arista seleccionada.
- **Tres en raya:** índice de la casilla.
- **Hex:** acción explícita de colocar o intercambiar y la casilla implicada. Registrar el intercambio
  como acción evita depender de inferencias durante la reproducción.
- **Sprouts:** `startId`, `endId` y todos los puntos de la curva original. La curva no debe volver a
  generarse porque podría tomar una ruta visual diferente.

También se conservará la configuración inicial necesaria para reconstruir el tablero:

- Jugadores y jugador inicial.
- Tamaño de tablero cuando corresponda.
- Jugador que usa X en Tres en raya.
- Posiciones iniciales exactas de Sprouts.

### Reconstrucción de un fotograma

La repetición nunca modificará el objeto de la partida terminada. Para mostrar la jugada `X`:

1. Crear un modelo limpio con la configuración inicial.
2. Aplicar las primeras `X` acciones mediante las reglas normales del juego.
3. Renderizar ese modelo como tablero no interactivo.

Para retroceder también se reconstruirá desde el inicio. Los tableros son pequeños, por lo que esta
estrategia es suficientemente rápida y mucho más simple y segura que intentar deshacer movimientos.

El proceso de reproducción no debe:

- Añadir estadísticas.
- Alterar `active`, `completed` o `history`.
- Lanzar nuevamente el flujo de finalización de partida.
- Cambiar preferencias o perfiles de jugadores.

### Controlador compartido

Crear un controlador de repetición independiente de los juegos con un estado aproximado a:

```js
{
  sourceGame,
  frameGame,
  moveIndex,
  totalMoves,
  playing,
  speed,
  viewerSide,
}
```

Responsabilidades:

- Entrar y salir del modo repetición.
- Programar y cancelar el siguiente paso.
- Reconstruir el fotograma solicitado.
- Pausar al navegar manualmente.
- Mantener la orientación y el retorno al resultado correcto.
- Limpiar temporizadores durante navegación, revancha o nueva partida.

### Vista compartida

Crear un renderer compartido para la barra de reproducción. Las pantallas de cada juego continuarán
renderizando su propio tablero, pero recibirán el modelo reconstruido y una indicación de que están
en modo de solo lectura.

Los botones usarán acciones comunes, por ejemplo:

- `replay-start`
- `replay-previous`
- `replay-toggle`
- `replay-next`
- `replay-speed`
- `replay-results`

### Persistencia y compatibilidad

- Incorporar `moves` a la serialización e hidratación de los cuatro modelos.
- Validar la forma de cada acción antes de aceptar una partida guardada.
- Las partidas nuevas siempre tendrán un registro explícito.
- Para datos antiguos sin `moves`, ocultar `Repetir jugadas` en vez de inventar un orden incorrecto.
- No aumentar el historial estadístico con geometría o tableros completos.
- Revisar si el cambio requiere incrementar la versión del almacenamiento y documentar la migración.

## Fases de implementación

### Fase 1: contrato y registro de movimientos

- Definir el formato compartido de una repetición.
- Añadir y validar `moves` en cada modelo.
- Registrar correctamente turnos adicionales, empates, victorias e intercambio de Hex.
- Añadir pruebas unitarias de serialización e hidratación.

### Fase 2: reconstrucción pura

- Implementar una función que genere el estado de cada juego para un índice dado.
- Confirmar que el último fotograma coincide con el tablero terminado original.
- Confirmar que reconstruir no cambia estadísticas ni almacenamiento.

### Fase 3: controles compartidos

- Crear el panel con el mismo lenguaje visual de los componentes existentes.
- Implementar controles, progreso, velocidades y orientación por jugador.
- Añadir etiquetas accesibles y orden de foco coherente.

### Fase 4: integración con resultados

- Añadir `Repetir jugadas` a ambas caras del resultado de los cuatro juegos.
- Recordar el jugador que lo abrió.
- Implementar entrada, retorno a resultados y restauración del foco.
- Cancelar correctamente los temporizadores al navegar.

### Fase 5: animación y sonido

- Reutilizar las señales visuales de última jugada cuando aporten claridad.
- Respetar las preferencias existentes de sonido.
- Evitar sonidos de victoria repetidos y cualquier efecto que parezca una partida nueva.
- Aplicar el comportamiento especial de movimiento reducido.

### Fase 6: pruebas de interfaz

- Probar flujo completo en los cuatro juegos.
- Verificar orientación desde ambos jugadores.
- Probar controles con ratón, táctil y teclado.
- Verificar temas claro y oscuro.
- Probar viewport móvil y escritorio.
- Refrescar la ruta de resultado y confirmar que la repetición sigue disponible.
- Confirmar que revancha, menú y nueva partida limpian el modo repetición.

## Estrategia de pruebas

### Pruebas unitarias

- Cada jugada válida añade exactamente una acción.
- Una jugada inválida no añade acciones.
- La lista se hidrata sin perder orden ni datos.
- Cada índice produce el tablero esperado.
- El fotograma final equivale a la partida completada.
- El intercambio de Hex se reproduce como intercambio.
- Las curvas de Sprouts conservan exactamente sus coordenadas.
- Las partidas antiguas sin acciones siguen cargando sin ofrecer una repetición incorrecta.

### Pruebas de vista

- La acción aparece para ambos jugadores cuando existe una repetición válida.
- El panel usa el lado y orientación correctos.
- Los botones deshabilitan inicio/anterior o siguiente según corresponda.
- Las etiquetas de progreso son correctas en inicio, mitad y final.
- Todas las acciones tienen nombres accesibles.

### Pruebas de navegador

- Resultado → repetición automática → pausa → anterior → siguiente → reproducir → final.
- Cambio entre `0.5×`, `1×` y `2×`.
- Retorno al resultado del jugador que inició la repetición.
- Navegación con teclado y restauración de foco.
- Movimiento reducido inicia en pausa.
- Validación visual en móvil, escritorio, tema claro y tema oscuro.

## Criterios de aceptación

La funcionalidad estará completa cuando:

1. Los cuatro juegos puedan reproducir una partida nueva recién terminada.
2. El tablero reconstruido en el último paso sea equivalente al tablero final original.
3. Se pueda avanzar y retroceder una jugada sin modificar la partida guardada.
4. La reproducción automática comience en `1×`, excepto con movimiento reducido.
5. Existan las velocidades `0.5×`, `1×` y `2×`.
6. El panel aparezca al pie y orientado hacia el jugador que lo abrió.
7. `← Resultados` vuelva a la cara correcta y restaure el foco.
8. La repetición no duplique estadísticas ni resultados.
9. La repetición continúe disponible después de refrescar el resultado.
10. Pruebas, lint, formato y build de producción terminen correctamente.

## Dificultad estimada

Dificultad global: **media (5/10)**.

La interfaz y el controlador son compartibles. Los principales cuidados son reproducir el
intercambio de Hex de forma explícita y conservar exactamente las curvas de Sprouts. No se anticipa
una reestructuración grande de la aplicación.
