# HANDOFF · KAN-303 prototipo mobile

Prototipo local de diseño. No es la implementación KAN-305. Datos mock, sin API ni variables de entorno.

## Cómo correrlo

```bash
npm run proto:kan-303
```

- Flujo: `http://localhost:5174/?escenario=mi-club-admin`
- Galería: `http://localhost:5174/?vista=galeria`
- Captura embebida: `?escenario=<id>&embed=1`

Viewport del teléfono: **402 × 874**.

## Fuentes

1. Confluence PC · Administración del Club · sección «Equipo y staff del club» (página 3538945)
2. Confluence PC · Modelo de Negocio (página 3342353) · `MAX_STAFF_USERS`
3. Confluence PC · Acceso a la Plataforma (página 3506177)
4. Contrato backend KAN-304 (`docs/club-staff-api.md` del servicio)
5. Jira KAN-302 / KAN-303
6. Figma `6ChpVD5gKDoC3kRXoGdVdK` · wireframe `2309:9318` · notas upsell `2309:9236` · UI kit

## Decisiones aplicadas

- Mi Club de staff muestra solo **Equipo**.
- **Dejar el club** es una **propuesta**: acción destructiva al pie de Equipo, con confirmación. Alternativa abierta: pantalla de cuenta/perfil.
- Link reemplazado: «Te mandamos una invitación nueva, revisá tu correo».
- Downgrade por encima del límite: uso tipo «3 de 1 usuarios staff», miembros conservan acceso, invitaciones nuevas bloqueadas.
- Aviso Warning desde 80% hasta antes del límite. ELITE / ilimitado no muestra porcentaje ni ese aviso.
- Link vencido o cancelado: pedir al administrador que reenvíe.
- «Continuar con Google» aparece en aceptación. En el prototipo es un botón visual; no carga Google Identity Services ni usa client id.

## Pantallas y escenarios

| # | Pantalla / estado | Escenario | Captura |
| --- | --- | --- | --- |
| 1 | Mi Club admin con fila Equipo | `?escenario=mi-club-admin` | `screens/01-mi-club-admin.png` |
| 2 | Mi Club staff solo Equipo | `?escenario=mi-club-staff` | `screens/02-mi-club-staff.png` |
| 3 | Equipo admin | `?escenario=equipo-admin` | `screens/03-equipo-admin.png` |
| 4 | Equipo vacío | `?escenario=equipo-vacio` | `screens/04-equipo-vacio.png` |
| 5 | Equipo ELITE sin límite | `?escenario=equipo-elite` | `screens/05-equipo-elite.png` |
| 6 | Downgrade por encima del límite | `?escenario=equipo-downgrade` | `screens/06-equipo-downgrade.png` |
| 7 | Equipo staff solo lectura | `?escenario=equipo-staff` | `screens/07-equipo-staff.png` |
| 8 | Límite alcanzado, admin | `?escenario=equipo-limite-admin` | `screens/08-equipo-limite-admin.png` |
| 9 | Límite alcanzado, staff | `?escenario=equipo-limite-staff` | `screens/09-equipo-limite-staff.png` |
| 10 | Club inactivo | `?escenario=equipo-inactivo` | `screens/10-equipo-inactivo.png` |
| 10b | Aviso 80% | `?escenario=equipo-proximidad` | `screens/10b-equipo-proximidad.png` |
| 11 | Invitar · formulario | `?escenario=invitar-form` | `screens/11-invitar-form.png` |
| 12 | Email inválido | `?escenario=invitar-email-invalido` | `screens/12-invitar-email-invalido.png` |
| 13a | Ya es staff activo | `?escenario=invitar-ya-activo` | `screens/13a-invitar-ya-activo.png` |
| 13b | Ya hay pendiente: banner Info y un solo botón «Reenviar invitación» | `?escenario=invitar-ya-pendiente` | `screens/13b-invitar-ya-pendiente.png` |
| 14 | Email del administrador | `?escenario=invitar-propio-admin` | `screens/14-invitar-propio-admin.png` |
| 15 | Admin/staff de otro club | `?escenario=invitar-otro-club` | `screens/15-invitar-otro-club.png` |
| 16 | Límite al enviar | `?escenario=invitar-limite-submit` | `screens/16-invitar-limite-submit.png` |
| 17 | Enviando | `?escenario=invitar-enviando` | `screens/17-invitar-enviando.png` |
| 18 | Éxito | `?escenario=invitar-exito` | `screens/18-invitar-exito.png` |
| 19 | Confirmar reenvío pendiente | `?escenario=reenviar-pendiente` | `screens/19-reenviar-pendiente.png` |
| 20 | Confirmar reenvío vencida | `?escenario=reenviar-vencida` | `screens/20-reenviar-vencida.png` |
| 21 | Reenviar vencida con límite | `?escenario=reenviar-vencida-limite` | `screens/21-reenviar-vencida-limite.png` |
| 22 | Cancelar pendiente | `?escenario=cancelar-invitacion` | `screens/22-cancelar-invitacion.png` |
| 22b | Cancelar vencida | `?escenario=cancelar-vencida` | `screens/22b-cancelar-vencida.png` |
| 23 | Confirmar quitar miembro | `?escenario=quitar-miembro` | `screens/23-quitar-miembro.png` |
| 23b | Resultado de quitar | `?escenario=quitar-resultado` | `screens/23b-quitar-resultado.png` |
| 24 | Staff deja el club | `?escenario=dejar-club` | `screens/24-dejar-club.png` |
| 25 | Inspección en carga | `?escenario=aceptar-cargando` | `screens/25-aceptar-cargando.png` |
| 26 | Cuenta existente, sin sesión | `?escenario=aceptar-cuenta-existente` | `screens/26-aceptar-cuenta-existente.png` |
| 27 | Sesión con el mismo email | `?escenario=aceptar-sesion-mismo-email` | `screens/27-aceptar-sesion-mismo-email.png` |
| 28 | Cuenta nueva | `?escenario=aceptar-cuenta-nueva` | `screens/28-aceptar-cuenta-nueva.png` |
| 29 | Aceptada, entra al club | `?escenario=aceptar-exito` | `screens/29-aceptar-exito.png` |
| 30 | Link vencido | `?escenario=aceptar-vencida` | `screens/30-aceptar-vencida.png` |
| 31 | Link cancelado | `?escenario=aceptar-cancelada` | `screens/31-aceptar-cancelada.png` |
| 32 | Link reemplazado | `?escenario=aceptar-reemplazada` | `screens/32-aceptar-reemplazada.png` |
| 33 | Link ya usado | `?escenario=aceptar-usada` | `screens/33-aceptar-usada.png` |
| 34 | Link inválido | `?escenario=aceptar-invalida` | `screens/34-aceptar-invalida.png` |
| 35 | Club inactivo al aceptar | `?escenario=aceptar-club-inactivo` | `screens/35-aceptar-club-inactivo.png` |
| 36 | Sesión de otro email | `?escenario=aceptar-email-distinto` | `screens/36-aceptar-email-distinto.png` |
| 37 | Google no acredita el email | `?escenario=aceptar-google-no-acredita` | `screens/37-aceptar-google-no-acredita.png` |
| 38 | Ya pertenece a otro club | `?escenario=aceptar-otro-club` | `screens/38-aceptar-otro-club.png` |
| 39a | Demasiados intentos | `?escenario=aceptar-rate-limit` | `screens/39a-aceptar-rate-limit.png` |
| 39b | Servicio no disponible | `?escenario=aceptar-no-disponible` | `screens/39b-aceptar-no-disponible.png` |
| 40 | Jugadores vinculados · staff | `?escenario=jugadores-staff` | `screens/40-jugadores-staff.png` |
| 41a | Equipo · carga | `?escenario=equipo-cargando` | `screens/41a-equipo-cargando.png` |
| 41b | Equipo · error de red | `?escenario=equipo-error` | `screens/41b-equipo-error.png` |

El wireframe de referencia del bloqueo es Figma `2309:9318`. El resto de frames todavía no tiene `node-id` de diseño final: este prototipo es la base para importarlos.

## Texto provisorio

Estos textos no tienen copy aprobado. En la UI se muestran limpios; acá quedan marcados:

- [texto provisorio] «Equipo» / «Usuarios staff e invitaciones» en Mi Club admin
- [texto provisorio] «Consultá el equipo del club.»
- [texto provisorio] «Todavía no hay usuarios staff»
- [texto provisorio] «Invitación enviada. Vence en 7 días.»
- [texto provisorio] «Reenviamos la invitación. El link anterior ya no sirve.»
- [texto provisorio] «Cancelamos la invitación. El cupo quedó libre.»
- [texto provisorio] confirmaciones de reenviar, cancelar, quitar y dejar el club
- [texto provisorio] «Te acercás al límite de usuarios staff»
- [texto provisorio] «Con el club inactivo no se pueden enviar invitaciones.»
- [texto provisorio] errores de invitación (`STAFF_ALREADY_ACTIVE`, propio admin, otro club)
- [texto provisorio] estados de aceptación: vencido, cancelado, usado, inválido, club inactivo, otro email, Google no acreditado, otro club, rate limit, no disponible
- [texto provisorio] «Dejaste el club»
- [texto provisorio] pantalla mock de Plan del club y de Dashboard/Eventos

Copy tomado de fuentes existentes:

- «Usuarios staff», «1 de 1 usuario staff · Plan FREE», «Lucía García», «Staff · Acceso vigente», «Invitar usuario», «Límite de usuarios staff», «FREE permite 1 usuario staff por club. El usuario existente conserva su acceso.», «Ver plan» — Figma `2309:9318`
- «El administrador del club gestiona el cambio de plan.» — notas `2309:9236` / `LimitBanner`
- «Continuar con Google» — producción / Acceso a la Plataforma
- «Te mandamos una invitación nueva, revisá tu correo» — decisión de producto
- Pantalla 13b: banner Info «Ya hay una invitación pendiente» / «Ese email ya tiene una invitación pendiente. Podés reenviarla y el link anterior deja de funcionar.» y un solo botón principal «Reenviar invitación», que abre la misma confirmación que la pantalla 19. Si el email cambia, el botón vuelve a «Enviar invitación» y el banner desaparece. Copy aprobado en la revisión del prototipo.

## Banners

El banner compartido del prototipo usa un ícono de información (círculo con i) en el tono Info. El check queda solo para Success. Aplica a 04 (equipo vacío), 13b (invitación pendiente) y 32 (link reemplazado).

## Botones principales

Cada pantalla muestra un solo botón primario a la vez.

- 13b: se quitó el «Reenviar invitación» de arriba del campo. El único primario queda abajo.
- 16: había dos primarios, «Ver plan» y «Enviar invitación». «Ver plan» queda primario y «Enviar invitación» pasa a secundario mientras el banner de límite sigue visible. Si se edita el email, el banner desaparece y «Enviar invitación» vuelve a primario.
- 8: «Invitar usuario» está deshabilitado y «Ver plan» es el único primario activo, como en el wireframe `2309:9318`.

## Supuestos

- Club mock: **Club Norte**. Admin: Martín Suárez. Staff: Lucía García.
- El uso cuenta staff activo + invitaciones pendientes no vencidas. El administrador no cuenta.
- FREE = 1, PRO = 5, ELITE ilimitado. El aviso de 80% en FREE no aparece antes del límite, porque 1 de 1 ya es el límite. El escenario de proximidad usa PRO con 4 de 5.
- Una invitación vencida sigue listada y se puede reenviar o cancelar; no reserva cupo.
- Reenviar una pendiente no vuelve a controlar el cupo. Reenviar una vencida sí.
- Cancelar una vencida no cambia el uso, porque ya no reservaba cupo. El mensaje igual confirma la cancelación.
- El admin no puede quitarse. Staff no ve acciones de gestión.
- Aceptar no recontrola el límite, como el contrato.
- Club inactivo bloquea invitar, reenviar y aceptar; la aceptación no consume el link.
- Login mock: cualquier contraseña no vacía con el email invitado inicia sesión. El prototipo no valida credenciales reales.
- Registro mock exige nombre, apellido, contraseña de 8+, confirmación y términos. No crea perfil de jugador.
- Google en el prototipo asume el email invitado. Los estados de otro email y email no acreditado se abren desde el panel de escenarios.
- «Ver plan» abre una pantalla mock de plan, no `/club/plan` de producción.
- Dashboard, Eventos y el alta real de jugador no están diseñados en este ticket; hay placeholders para no romper la navegación inferior.
- Deep link `padelcheck://staff-invitation` y ruta web `/staff-invitation` se representan con la pantalla de aceptación; el prototipo no registra el scheme nativo.
- Emails de invitación y aviso de aceptación quedan fuera de la UI, según KAN-307.
- No se inventaron roles, multi-club ni transferencia de administración.

## Preguntas abiertas

- Ubicación definitiva de «Dejar el club»: propuesta en Equipo vs cuenta/perfil.
- Copy final de todos los [texto provisorio].
- Si Equipo admin debe mostrar el email del administrador en la tarjeta, o solo nombre y rol.
- Si el botón deshabilitado necesita la línea corta de motivo además del banner Blocked. El prototipo muestra ambas porque en mobile el motivo debe verse sin tooltip.
- Diseño desktop: KAN-308.
