# Categoría junto al nombre en el buscador de jugadores de las inscripciones

Playwright WebKit con API simulada, mobile 390 px y desktop 1280 px (la misma corrida en Chromium dio igual): 32 de 32 chequeos en `development` (formato anterior) y 32 de 32 con esta rama (formato nuevo).

- `comparacion-club-busqueda-webkit-*.png` — inscripción del club («Nueva inscripción», Jugador 2, búsqueda `06`). A la izquierda `development` (solo el nombre); a la derecha esta rama: `Prueba 6ta Cab 06 - Cab 6ta`, `Prueba 6ta Dam 06 - Dam 6ta`, sin categoría solo el nombre y sin sexo `Prueba Otro Sexo 06 - 5ta`.
- `comparacion-jugador-busqueda-webkit-*.png` — inscripción del propio jugador (buscador de compañero), mismo formato.
- `comparacion-club-elegido-webkit-mobile390.png` y `comparacion-jugador-elegido-webkit-mobile390.png` — tarjeta del jugador ya elegido: el nombre y, debajo, «Cab 6ta».

Es una simulación en navegadores de escritorio, no un iPhone real: falta confirmar en Safari de iOS.
