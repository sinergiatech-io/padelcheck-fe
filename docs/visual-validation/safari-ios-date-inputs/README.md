# Campos de fecha y hora en Safari iOS

Verificado con Playwright WebKit y Chromium (API simulada). WebKit en Linux no aplica el ajuste de tema de iOS a los
campos nativos de fecha y hora, así que se simuló forzando `box-sizing: content-box` en los `input` de fecha/hora cuyo
`appearance` no es `none`. **No es un iPhone real.**

Capturas: `comparacion-*.png` (izquierda antes, en `development`; derecha después, en esta rama), WebKit 428 px con la simulación.

| Pantalla (WebKit 428 px, simulación iOS) | Antes: fecha/hora | Después: fecha/hora | Selects / texto vecinos |
| --- | --- | --- | --- |
| Asignar horario | 60 × 317 px, +22 px fuera del contenedor | 42 × 295 px, dentro | 42 × 295 px |
| Reprogramar partido | 60 × 317 px, +22 px fuera | 42 × 295 px, dentro | 42 × 295 px |
| Facturación del dueño (5 campos de fecha) | 54 × 372 px, +26 px fuera | 36 × 346 px, dentro | 36 × 346 px |
| Editar evento, paso 1 | 56 y 44 px, dentro | sin cambios | sin cambios |

Sin simulación (WebKit 428 y 1280 px, Chromium 390 y 1280 px) las capturas de antes y después son idénticas píxel a píxel
en las cuatro pantallas. Con la simulación y Chromium 390 px los números son los mismos que en WebKit.
