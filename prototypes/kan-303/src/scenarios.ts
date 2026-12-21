import {
  ADMIN_EMAIL,
  EXISTING_INVITEE,
  EXPIRED_EMAIL,
  NEW_INVITEE,
  OTHER_CLUB_EMAIL,
  OTHER_SESSION_EMAIL,
  PENDING_EMAIL,
  STAFF_EMAIL,
  baseState,
  extraStaff,
  inspectPending,
  lucia,
  pendingInvite,
} from './mock/seed'
import type { PrototypeState } from './mock/types'

export type ScenarioGroup =
  | 'Mi Club'
  | 'Equipo'
  | 'Invitar'
  | 'Reenviar y cancelar'
  | 'Quitar y dejar'
  | 'Aceptar invitación'
  | 'Jugadores'
  | 'Carga'

export type Scenario = {
  id: string
  n: string
  title: string
  group: ScenarioGroup
  screenshot: string
  build: () => PrototypeState
}

const pending = pendingInvite('inv-pending', PENDING_EMAIL)
const expired = pendingInvite('inv-expired', EXPIRED_EMAIL, true)

function adminTeam(partial: Partial<PrototypeState> & { scenarioId: string }): PrototypeState {
  return baseState({
    role: 'admin',
    screen: 'equipo',
    members: [lucia],
    invitations: [pending, expired],
    ...partial,
  })
}

export const SCENARIOS: Scenario[] = [
  { id: 'mi-club-admin', n: '1', title: 'Mi Club · administrador con Equipo', group: 'Mi Club', screenshot: '01-mi-club-admin', build: () => baseState({ scenarioId: 'mi-club-admin', role: 'admin', screen: 'mi-club' }) },
  { id: 'mi-club-staff', n: '2', title: 'Mi Club · staff solo ve Equipo', group: 'Mi Club', screenshot: '02-mi-club-staff', build: () => baseState({ scenarioId: 'mi-club-staff', role: 'staff', screen: 'mi-club', members: [lucia] }) },
  { id: 'equipo-admin', n: '3', title: 'Equipo · administrador', group: 'Equipo', screenshot: '03-equipo-admin', build: () => adminTeam({ scenarioId: 'equipo-admin', plan: 'PRO' }) },
  { id: 'equipo-vacio', n: '4', title: 'Equipo · vacío (solo admin)', group: 'Equipo', screenshot: '04-equipo-vacio', build: () => adminTeam({ scenarioId: 'equipo-vacio', members: [], invitations: [] }) },
  { id: 'equipo-elite', n: '5', title: 'Equipo · ELITE sin límite', group: 'Equipo', screenshot: '05-equipo-elite', build: () => adminTeam({ scenarioId: 'equipo-elite', plan: 'ELITE', members: [lucia, ...extraStaff] }) },
  { id: 'equipo-downgrade', n: '6', title: 'Equipo · downgrade por encima del límite', group: 'Equipo', screenshot: '06-equipo-downgrade', build: () => adminTeam({ scenarioId: 'equipo-downgrade', plan: 'FREE', members: [lucia, extraStaff[0], extraStaff[1]], invitations: [] }) },
  { id: 'equipo-staff', n: '7', title: 'Equipo · staff solo lectura', group: 'Equipo', screenshot: '07-equipo-staff', build: () => baseState({ scenarioId: 'equipo-staff', role: 'staff', plan: 'PRO', screen: 'equipo', members: [lucia], invitations: [pending, expired] }) },
  { id: 'equipo-limite-admin', n: '8', title: 'Equipo · límite alcanzado, admin', group: 'Equipo', screenshot: '08-equipo-limite-admin', build: () => adminTeam({ scenarioId: 'equipo-limite-admin', invitations: [] }) },
  { id: 'equipo-limite-staff', n: '9', title: 'Equipo · límite alcanzado, staff', group: 'Equipo', screenshot: '09-equipo-limite-staff', build: () => baseState({ scenarioId: 'equipo-limite-staff', role: 'staff', screen: 'equipo', members: [lucia], invitations: [] }) },
  { id: 'equipo-inactivo', n: '10', title: 'Equipo · club inactivo', group: 'Equipo', screenshot: '10-equipo-inactivo', build: () => adminTeam({ scenarioId: 'equipo-inactivo', clubStatus: 'INACTIVE', invitations: [] , members: [] }) },
  { id: 'equipo-proximidad', n: '10b', title: 'Equipo · aviso al 80%', group: 'Equipo', screenshot: '10b-equipo-proximidad', build: () => adminTeam({ scenarioId: 'equipo-proximidad', plan: 'PRO', members: [lucia, extraStaff[0], extraStaff[1], extraStaff[2]], invitations: [] }) },
  { id: 'invitar-form', n: '11', title: 'Invitar · formulario', group: 'Invitar', screenshot: '11-invitar-form', build: () => adminTeam({ scenarioId: 'invitar-form', screen: 'invitar', members: [], invitations: [] }) },
  { id: 'invitar-email-invalido', n: '12', title: 'Invitar · email inválido', group: 'Invitar', screenshot: '12-invitar-email-invalido', build: () => adminTeam({ scenarioId: 'invitar-email-invalido', screen: 'invitar', members: [], invitations: [], inviteEmail: 'correo-invalido', inviteFieldError: 'Ingresá un email válido.' }) },
  { id: 'invitar-ya-activo', n: '13a', title: 'Invitar · ya es staff activo', group: 'Invitar', screenshot: '13a-invitar-ya-activo', build: () => adminTeam({ scenarioId: 'invitar-ya-activo', screen: 'invitar', inviteEmail: STAFF_EMAIL, inviteBanner: { code: 'STAFF_ALREADY_ACTIVE', title: 'Esa persona ya es staff del club', detail: 'El email corresponde a un miembro activo. No se creó otra invitación.' } }) },
  { id: 'invitar-ya-pendiente', n: '13b', title: 'Invitar · ya hay pendiente', group: 'Invitar', screenshot: '13b-invitar-ya-pendiente', build: () => adminTeam({ scenarioId: 'invitar-ya-pendiente', screen: 'invitar', plan: 'PRO', inviteEmail: PENDING_EMAIL, inviteBanner: { code: 'STAFF_INVITATION_ALREADY_PENDING', title: 'Ya hay una invitación pendiente', detail: 'Ese email ya tiene una invitación pendiente. Podés reenviarla y el link anterior deja de funcionar.', invitationId: pending.id } }) },
  { id: 'invitar-propio-admin', n: '14', title: 'Invitar · email del administrador', group: 'Invitar', screenshot: '14-invitar-propio-admin', build: () => adminTeam({ scenarioId: 'invitar-propio-admin', screen: 'invitar', members: [], invitations: [], inviteEmail: ADMIN_EMAIL, inviteBanner: { code: 'STAFF_INVITATION_OWN_ADMIN', title: 'Ese email es el del administrador', detail: 'No podés invitarte a vos mismo como staff.' } }) },
  { id: 'invitar-otro-club', n: '15', title: 'Invitar · admin o staff de otro club', group: 'Invitar', screenshot: '15-invitar-otro-club', build: () => adminTeam({ scenarioId: 'invitar-otro-club', screen: 'invitar', members: [], invitations: [], inviteEmail: OTHER_CLUB_EMAIL, inviteBanner: { code: 'STAFF_INVITATION_OTHER_CLUB', title: 'Esa cuenta ya pertenece a otro club', detail: 'Cada persona puede estar en un solo club. No se envió la invitación.' } }) },
  { id: 'invitar-limite-submit', n: '16', title: 'Invitar · límite al enviar', group: 'Invitar', screenshot: '16-invitar-limite-submit', build: () => adminTeam({ scenarioId: 'invitar-limite-submit', screen: 'invitar', invitations: [], inviteEmail: NEW_INVITEE, inviteBanner: { code: 'PLAN_STAFF_LIMIT_EXCEEDED', title: 'Límite de usuarios staff', detail: 'El cupo de usuarios staff está completo. No se envió la invitación.' } }) },
  { id: 'invitar-enviando', n: '17', title: 'Invitar · enviando', group: 'Invitar', screenshot: '17-invitar-enviando', build: () => adminTeam({ scenarioId: 'invitar-enviando', screen: 'invitar', members: [], invitations: [], inviteEmail: NEW_INVITEE, inviteSending: true }) },
  { id: 'invitar-exito', n: '18', title: 'Invitar · éxito', group: 'Invitar', screenshot: '18-invitar-exito', build: () => adminTeam({ scenarioId: 'invitar-exito', members: [], invitations: [pendingInvite('inv-new', NEW_INVITEE)], notice: 'Invitación enviada. Vence en 7 días.' }) },
  { id: 'reenviar-pendiente', n: '19', title: 'Reenviar invitación pendiente', group: 'Reenviar y cancelar', screenshot: '19-reenviar-pendiente', build: () => adminTeam({ scenarioId: 'reenviar-pendiente', plan: 'PRO', dialog: { type: 'resend', invitationId: pending.id, expired: false } }) },
  { id: 'reenviar-vencida', n: '20', title: 'Reenviar invitación vencida', group: 'Reenviar y cancelar', screenshot: '20-reenviar-vencida', build: () => adminTeam({ scenarioId: 'reenviar-vencida', plan: 'PRO', members: [], invitations: [expired], dialog: { type: 'resend', invitationId: expired.id, expired: true } }) },
  { id: 'reenviar-vencida-limite', n: '21', title: 'Reenviar vencida con límite alcanzado', group: 'Reenviar y cancelar', screenshot: '21-reenviar-vencida-limite', build: () => adminTeam({ scenarioId: 'reenviar-vencida-limite', invitations: [expired], dialog: { type: 'resend-blocked', invitationId: expired.id } }) },
  { id: 'cancelar-invitacion', n: '22', title: 'Cancelar invitación pendiente', group: 'Reenviar y cancelar', screenshot: '22-cancelar-invitacion', build: () => adminTeam({ scenarioId: 'cancelar-invitacion', plan: 'PRO', dialog: { type: 'cancel', invitationId: pending.id, expired: false } }) },
  { id: 'cancelar-vencida', n: '22b', title: 'Cancelar invitación vencida', group: 'Reenviar y cancelar', screenshot: '22b-cancelar-vencida', build: () => adminTeam({ scenarioId: 'cancelar-vencida', plan: 'PRO', members: [], invitations: [expired], dialog: { type: 'cancel', invitationId: expired.id, expired: true } }) },
  { id: 'quitar-miembro', n: '23', title: 'Confirmar quitar miembro', group: 'Quitar y dejar', screenshot: '23-quitar-miembro', build: () => adminTeam({ scenarioId: 'quitar-miembro', dialog: { type: 'remove', membershipId: lucia.membershipId, name: 'Lucía García' } }) },
  { id: 'quitar-resultado', n: '23b', title: 'Miembro quitado', group: 'Quitar y dejar', screenshot: '23b-quitar-resultado', build: () => adminTeam({ scenarioId: 'quitar-resultado', members: [], invitations: [pending, expired], notice: 'Lucía García ya no forma parte del equipo. Lo que cargó se conserva.' }) },
  { id: 'dejar-club', n: '24', title: 'Staff deja el club', group: 'Quitar y dejar', screenshot: '24-dejar-club', build: () => baseState({ scenarioId: 'dejar-club', role: 'staff', screen: 'equipo', members: [lucia], invitations: [pending], dialog: { type: 'leave' } }) },
  { id: 'aceptar-cargando', n: '25', title: 'Aceptar · cargando inspección', group: 'Aceptar invitación', screenshot: '25-aceptar-cargando', build: () => baseState({ scenarioId: 'aceptar-cargando', role: 'invitee', screen: 'aceptar', acceptView: 'loading', session: null }) },
  { id: 'aceptar-cuenta-existente', n: '26', title: 'Aceptar · cuenta existente, sin sesión', group: 'Aceptar invitación', screenshot: '26-aceptar-cuenta-existente', build: () => baseState({ scenarioId: 'aceptar-cuenta-existente', role: 'invitee', screen: 'aceptar', acceptView: 'existing-login', session: null, inspect: inspectPending(EXISTING_INVITEE, true), loginEmail: EXISTING_INVITEE }) },
  { id: 'aceptar-sesion-mismo-email', n: '27', title: 'Aceptar · sesión con el mismo email', group: 'Aceptar invitación', screenshot: '27-aceptar-sesion-mismo-email', build: () => baseState({ scenarioId: 'aceptar-sesion-mismo-email', role: 'invitee', screen: 'aceptar', acceptView: 'same-session', inspect: inspectPending(EXISTING_INVITEE, true), session: { email: EXISTING_INVITEE, firstName: 'Camila', lastName: 'Fernández', role: null, belongsToOtherClub: false } }) },
  { id: 'aceptar-cuenta-nueva', n: '28', title: 'Aceptar · cuenta nueva', group: 'Aceptar invitación', screenshot: '28-aceptar-cuenta-nueva', build: () => baseState({ scenarioId: 'aceptar-cuenta-nueva', role: 'invitee', screen: 'aceptar', acceptView: 'register', session: null, inspect: inspectPending(NEW_INVITEE, false) }) },
  { id: 'aceptar-exito', n: '29', title: 'Aceptar · entra al club', group: 'Aceptar invitación', screenshot: '29-aceptar-exito', build: () => baseState({ scenarioId: 'aceptar-exito', role: 'staff', screen: 'club-area', members: [lucia, { membershipId: 'mem-camila', userId: 'user-camila', email: EXISTING_INVITEE, firstName: 'Camila', lastName: 'Fernández', role: 'CLUB_STAFF', status: 'ACTIVE' }], session: { email: EXISTING_INVITEE, firstName: 'Camila', lastName: 'Fernández', role: 'CLUB_STAFF', belongsToOtherClub: false }, notice: 'Ya formás parte de Club Norte.' }) },
  { id: 'aceptar-vencida', n: '30', title: 'Aceptar · link vencido', group: 'Aceptar invitación', screenshot: '30-aceptar-vencida', build: () => baseState({ scenarioId: 'aceptar-vencida', role: 'invitee', screen: 'aceptar', acceptView: 'expired', session: null, inspect: { status: 'EXPIRED', email: EXISTING_INVITEE, clubName: 'Club Norte', clubId: 'club-norte', clubStatus: 'ACTIVE', accountExists: true } }) },
  { id: 'aceptar-cancelada', n: '31', title: 'Aceptar · link cancelado', group: 'Aceptar invitación', screenshot: '31-aceptar-cancelada', build: () => baseState({ scenarioId: 'aceptar-cancelada', role: 'invitee', screen: 'aceptar', acceptView: 'cancelled', session: null, inspect: { status: 'CANCELLED', email: EXISTING_INVITEE, clubName: 'Club Norte' } }) },
  { id: 'aceptar-reemplazada', n: '32', title: 'Aceptar · link reemplazado', group: 'Aceptar invitación', screenshot: '32-aceptar-reemplazada', build: () => baseState({ scenarioId: 'aceptar-reemplazada', role: 'invitee', screen: 'aceptar', acceptView: 'replaced', session: null, inspect: { status: 'REPLACED', email: EXISTING_INVITEE, clubName: 'Club Norte' } }) },
  { id: 'aceptar-usada', n: '33', title: 'Aceptar · link ya usado', group: 'Aceptar invitación', screenshot: '33-aceptar-usada', build: () => baseState({ scenarioId: 'aceptar-usada', role: 'invitee', screen: 'aceptar', acceptView: 'used', session: null, inspect: { status: 'ACCEPTED', email: EXISTING_INVITEE, clubName: 'Club Norte' } }) },
  { id: 'aceptar-invalida', n: '34', title: 'Aceptar · link inválido', group: 'Aceptar invitación', screenshot: '34-aceptar-invalida', build: () => baseState({ scenarioId: 'aceptar-invalida', role: 'invitee', screen: 'aceptar', acceptView: 'invalid', session: null, inspect: { status: 'INVALID' } }) },
  { id: 'aceptar-club-inactivo', n: '35', title: 'Aceptar · club inactivo', group: 'Aceptar invitación', screenshot: '35-aceptar-club-inactivo', build: () => baseState({ scenarioId: 'aceptar-club-inactivo', role: 'invitee', screen: 'aceptar', acceptView: 'club-inactive', clubStatus: 'INACTIVE', session: { email: EXISTING_INVITEE, firstName: 'Camila', lastName: 'Fernández', role: null, belongsToOtherClub: false }, inspect: inspectPending(EXISTING_INVITEE, true, 'INACTIVE') }) },
  { id: 'aceptar-email-distinto', n: '36', title: 'Aceptar · sesión de otro email', group: 'Aceptar invitación', screenshot: '36-aceptar-email-distinto', build: () => baseState({ scenarioId: 'aceptar-email-distinto', role: 'invitee', screen: 'aceptar', acceptView: 'email-mismatch', inspect: inspectPending(EXISTING_INVITEE, true), session: { email: OTHER_SESSION_EMAIL, firstName: 'Otra', lastName: 'Cuenta', role: null, belongsToOtherClub: false } }) },
  { id: 'aceptar-google-no-acredita', n: '37', title: 'Aceptar · Google no acredita el email', group: 'Aceptar invitación', screenshot: '37-aceptar-google-no-acredita', build: () => baseState({ scenarioId: 'aceptar-google-no-acredita', role: 'invitee', screen: 'aceptar', acceptView: 'google-unproven', session: null, inspect: inspectPending(EXISTING_INVITEE, true) }) },
  { id: 'aceptar-otro-club', n: '38', title: 'Aceptar · ya pertenece a otro club', group: 'Aceptar invitación', screenshot: '38-aceptar-otro-club', build: () => baseState({ scenarioId: 'aceptar-otro-club', role: 'invitee', screen: 'aceptar', acceptView: 'other-club', inspect: inspectPending(OTHER_CLUB_EMAIL, true), session: { email: OTHER_CLUB_EMAIL, firstName: 'Sofía', lastName: 'Ruiz', role: 'CLUB_STAFF', belongsToOtherClub: true } }) },
  { id: 'aceptar-rate-limit', n: '39a', title: 'Aceptar · demasiados intentos', group: 'Aceptar invitación', screenshot: '39a-aceptar-rate-limit', build: () => baseState({ scenarioId: 'aceptar-rate-limit', role: 'invitee', screen: 'aceptar', acceptView: 'rate-limited', session: null }) },
  { id: 'aceptar-no-disponible', n: '39b', title: 'Aceptar · servicio no disponible', group: 'Aceptar invitación', screenshot: '39b-aceptar-no-disponible', build: () => baseState({ scenarioId: 'aceptar-no-disponible', role: 'invitee', screen: 'aceptar', acceptView: 'unavailable', session: null }) },
  { id: 'jugadores-staff', n: '40', title: 'Jugadores vinculados · staff', group: 'Jugadores', screenshot: '40-jugadores-staff', build: () => baseState({ scenarioId: 'jugadores-staff', role: 'staff', screen: 'jugadores', members: [lucia] }) },
  { id: 'equipo-cargando', n: '41a', title: 'Equipo · carga', group: 'Carga', screenshot: '41a-equipo-cargando', build: () => adminTeam({ scenarioId: 'equipo-cargando', load: 'loading' }) },
  { id: 'equipo-error', n: '41b', title: 'Equipo · error de red', group: 'Carga', screenshot: '41b-equipo-error', build: () => adminTeam({ scenarioId: 'equipo-error', load: 'error' }) },
]

export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((item) => [item.id, item])) as Record<string, Scenario>

export const DEFAULT_SCENARIO = 'mi-club-admin'
