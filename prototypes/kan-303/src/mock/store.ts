import { usageOf, pendingInvite, OTHER_CLUB_EMAIL, ADMIN_EMAIL, STAFF_EMAIL, EXISTING_INVITEE, NEW_INVITEE, isoFromNow } from './seed'
import type { PrototypeState, StaffErrorCode, StaffListResponse } from './types'
import { inviteErrorCopy } from '../copy'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function staffList(state: PrototypeState): StaffListResponse {
  return {
    clubId: state.clubId,
    clubStatus: state.clubStatus,
    canManage: state.role === 'admin',
    admin: state.admin,
    members: state.members,
    invitations: state.invitations,
    usage: usageOf(state.members, state.invitations, state.plan),
  }
}

export function isNearLimit(state: PrototypeState): boolean {
  const usage = usageOf(state.members, state.invitations, state.plan)
  if (usage.unlimited || usage.limit == null || usage.limit <= 0) return false
  if (usage.reached) return false
  return usage.used / usage.limit >= 0.8
}

function failInvite(state: PrototypeState, code: StaffErrorCode, invitationId?: string): PrototypeState {
  const copy = inviteErrorCopy(code)
  return { ...state, inviteSending: false, inviteBanner: { code, ...copy, invitationId }, inviteFieldError: null }
}

export function submitInvite(state: PrototypeState): PrototypeState {
  const email = state.inviteEmail.trim().toLowerCase()
  if (!EMAIL_RE.test(email)) {
    return { ...state, inviteFieldError: 'Ingresá un email válido.', inviteBanner: null, inviteSending: false }
  }
  if (state.clubStatus === 'INACTIVE') return failInvite(state, 'CLUB_INACTIVE')
  if (email === ADMIN_EMAIL) return failInvite(state, 'STAFF_INVITATION_OWN_ADMIN')
  if (state.members.some((member) => member.email === email) || email === STAFF_EMAIL && state.members.some((m) => m.email === STAFF_EMAIL)) {
    if (state.members.some((member) => member.email === email)) return failInvite(state, 'STAFF_ALREADY_ACTIVE')
  }
  const pending = state.invitations.find((item) => item.email === email && !item.expired)
  if (pending) return failInvite(state, 'STAFF_INVITATION_ALREADY_PENDING', pending.id)
  if (email === OTHER_CLUB_EMAIL) return failInvite(state, 'STAFF_INVITATION_OTHER_CLUB')
  const usage = usageOf(state.members, state.invitations, state.plan)
  if (usage.reached) return failInvite(state, 'PLAN_STAFF_LIMIT_EXCEEDED')
  const invitation = pendingInvite(`inv-${Date.now()}`, email)
  return {
    ...state,
    invitations: [invitation, ...state.invitations.filter((item) => item.email !== email)],
    inviteSending: false,
    inviteEmail: '',
    inviteBanner: null,
    inviteFieldError: null,
    screen: 'equipo',
    notice: 'Invitación enviada. Vence en 7 días.',
  }
}

export function confirmResend(state: PrototypeState, invitationId: string): PrototypeState {
  const invitation = state.invitations.find((item) => item.id === invitationId)
  if (!invitation) return { ...state, dialog: null }
  if (state.clubStatus === 'INACTIVE') {
    return { ...state, dialog: null, notice: 'Con el club inactivo no se pueden reenviar invitaciones.' }
  }
  if (invitation.expired) {
    const usage = usageOf(state.members, state.invitations, state.plan)
    if (usage.reached) return { ...state, dialog: { type: 'resend-blocked', invitationId } }
  }
  const next = pendingInvite(`inv-${Date.now()}`, invitation.email)
  return {
    ...state,
    invitations: [next, ...state.invitations.filter((item) => item.id !== invitationId)],
    dialog: null,
    screen: 'equipo',
    inviteBanner: null,
    notice: 'Reenviamos la invitación. El link anterior ya no sirve.',
  }
}

export function confirmCancel(state: PrototypeState, invitationId: string): PrototypeState {
  return {
    ...state,
    invitations: state.invitations.filter((item) => item.id !== invitationId),
    dialog: null,
    notice: 'Cancelamos la invitación. El cupo quedó libre.',
  }
}

export function confirmRemove(state: PrototypeState, membershipId: string): PrototypeState {
  const member = state.members.find((item) => item.membershipId === membershipId)
  return {
    ...state,
    members: state.members.filter((item) => item.membershipId !== membershipId),
    dialog: null,
    notice: member ? `${member.firstName} ${member.lastName} ya no forma parte del equipo. Lo que cargó se conserva.` : state.notice,
  }
}

export function confirmLeave(state: PrototypeState): PrototypeState {
  return {
    ...state,
    members: state.members.filter((item) => item.email !== state.session?.email),
    dialog: null,
    session: null,
    screen: 'left-club',
    role: 'invitee',
  }
}

export function finishAccept(state: PrototypeState): PrototypeState {
  const email = state.inspect?.email ?? state.session?.email ?? EXISTING_INVITEE
  const firstName = state.session?.firstName || state.registerFirstName || 'Camila'
  const lastName = state.session?.lastName || state.registerLastName || 'Fernández'
  const already = state.members.some((item) => item.email === email)
  const members = already
    ? state.members
    : [...state.members, { membershipId: `mem-${email}`, userId: `user-${email}`, email, firstName, lastName, role: 'CLUB_STAFF' as const, status: 'ACTIVE' as const }]
  return {
    ...state,
    members,
    invitations: state.invitations.filter((item) => item.email !== email),
    session: { email, firstName, lastName, role: 'CLUB_STAFF', belongsToOtherClub: false },
    role: 'staff',
    screen: 'club-area',
    acceptView: 'accepted',
    acceptBusy: false,
    notice: `Ya formás parte de ${state.clubName}.`,
  }
}

export function loginInvitee(state: PrototypeState, email: string): PrototypeState {
  const invited = state.inspect?.email
  if (invited && email.trim().toLowerCase() !== invited.toLowerCase()) {
    return {
      ...state,
      session: { email: email.trim().toLowerCase(), firstName: 'Otra', lastName: 'Cuenta', role: null, belongsToOtherClub: false },
      acceptView: 'email-mismatch',
    }
  }
  if (email.trim().toLowerCase() === OTHER_CLUB_EMAIL) {
    return {
      ...state,
      session: { email: OTHER_CLUB_EMAIL, firstName: 'Sofía', lastName: 'Ruiz', role: 'CLUB_STAFF', belongsToOtherClub: true },
      acceptView: 'other-club',
    }
  }
  return {
    ...state,
    session: { email: invited ?? email, firstName: 'Camila', lastName: 'Fernández', role: null, belongsToOtherClub: false },
    acceptView: state.inspect?.clubStatus === 'INACTIVE' ? 'club-inactive' : 'same-session',
    loginPassword: '',
  }
}

export function registerInvitee(state: PrototypeState): PrototypeState {
  if (!state.registerFirstName.trim() || !state.registerLastName.trim()) {
    return { ...state, registerError: 'Completá nombre y apellido.' }
  }
  if (state.registerPassword.length < 8) return { ...state, registerError: 'La contraseña debe tener al menos 8 caracteres.' }
  if (state.registerPassword !== state.registerConfirm) return { ...state, registerError: 'Las contraseñas no coinciden.' }
  if (!state.registerTerms) return { ...state, registerError: 'Tenés que aceptar las condiciones del servicio.' }
  if (state.inspect?.clubStatus === 'INACTIVE') return { ...state, acceptView: 'club-inactive', registerError: null }
  return finishAccept({
    ...state,
    session: {
      email: state.inspect?.email ?? NEW_INVITEE,
      firstName: state.registerFirstName.trim(),
      lastName: state.registerLastName.trim(),
      role: null,
      belongsToOtherClub: false,
    },
    registerError: null,
  })
}

export { isoFromNow }
