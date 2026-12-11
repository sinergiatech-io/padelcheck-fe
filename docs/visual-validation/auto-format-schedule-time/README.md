# Formato automático de la hora en «Horario del …» (Configuración de torneos)

Playwright WebKit con API simulada, mobile 390 px y desktop 1280 px (la misma corrida en Chromium dio igual).

- `comparacion-horario-webkit-390.png` — a la izquierda `development` (queda `1900` / `2230` y, al aplicar, «Usá HH:mm (cierre puede ser 24:00)»); a la derecha esta rama (`19:00` / `22:30`, sin error).
- `comparacion-horario-webkit-1280.png` — lo mismo en desktop.

Recorrido: Mi Club → Configuración de torneos → Lunes → tipear `1900` en Apertura y `2230` en Cierre → Aplicar horario. Además se probó backspace, pegar (`1900`, `19:00`, `19.00`, `1900hs`, `9:30`), `930` → `09:30`, Cierre `2400` → `24:00` y `2500` (queda `25:00` y la validación lo rechaza).

Es una simulación en navegadores de escritorio, no un iPhone real: falta confirmar en Safari de iOS.
