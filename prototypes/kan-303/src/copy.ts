/** UI copy. Unapproved strings are listed in HANDOFF.md as [texto provisorio]. */

export const COPY = {
  teamTitle: 'Equipo del club',
  staffUsers: 'Usuarios staff',
  invite: 'Invitar usuario',
  viewPlan: 'Ver plan',
  leaveClub: 'Dejar el club',
  remove: 'Quitar',
  resend: 'Reenviar',
  cancelInvite: 'Cancelar',
  pending: 'Pendiente',
  expired: 'Vencida',
  accessActive: 'Staff · Acceso vigente',
  adminRole: 'Administrador',
  unlimited: 'Sin límite',
  limitTitle: 'Límite de usuarios staff',
  warningTitle: 'Te acercás al límite de usuarios staff',
  inactiveInviteTitle: 'Club inactivo',
  inactiveInviteDetail: 'Con el club inactivo no se pueden enviar invitaciones.',
  staffPlanNote: 'El administrador del club gestiona el cambio de plan.',
  replaced: 'Te mandamos una invitación nueva, revisá tu correo',
  askAdminResend: 'Pedile al administrador del club que reenvíe la invitación.',
  google: 'Continuar con Google',
  accept: 'Aceptar invitación',
  switchAccount: 'Cambiar de cuenta',
} as const

export function usageLine(used: number, limit: number | null, unlimited: boolean, plan: string): string {
  if (unlimited) return `${used} ${used === 1 ? 'usuario staff' : 'usuarios staff'} · ${COPY.unlimited}`
  const noun = limit === 1 && used === 1 ? 'usuario staff' : 'usuarios staff'
  return `${used} de ${limit} ${noun} · Plan ${plan}`
}

export function limitDetail(plan: string, limit: number | null): string {
  if (limit == null) return ''
  const noun = limit === 1 ? 'usuario staff' : 'usuarios staff'
  return `${plan} permite ${limit} ${noun} por club. El usuario existente conserva su acceso.`
}

export function warningDetail(used: number, limit: number): string {
  const percent = Math.round((used / limit) * 100)
  return `${used} de ${limit} usuarios staff (${percent}%). Podés seguir invitando.`
}

export function inviteErrorCopy(code: string): { title: string; detail: string } {
  switch (code) {
    case 'STAFF_ALREADY_ACTIVE':
      return { title: 'Esa persona ya es staff del club', detail: 'El email corresponde a un miembro activo. No se creó otra invitación.' }
    case 'STAFF_INVITATION_ALREADY_PENDING':
      return { title: 'Ya hay una invitación pendiente', detail: 'Ese email ya tiene una invitación pendiente. Podés reenviarla y el link anterior deja de funcionar.' }
    case 'STAFF_INVITATION_OWN_ADMIN':
      return { title: 'Ese email es el del administrador', detail: 'No podés invitarte a vos mismo como staff.' }
    case 'STAFF_INVITATION_OTHER_CLUB':
      return { title: 'Esa cuenta ya pertenece a otro club', detail: 'Cada persona puede estar en un solo club. No se envió la invitación.' }
    case 'PLAN_STAFF_LIMIT_EXCEEDED':
      return { title: COPY.limitTitle, detail: 'El cupo de usuarios staff está completo. No se envió la invitación.' }
    case 'CLUB_INACTIVE':
      return { title: COPY.inactiveInviteTitle, detail: COPY.inactiveInviteDetail }
    default:
      return { title: 'No pudimos enviar la invitación', detail: 'Revisá el email e intentá de nuevo.' }
  }
}
