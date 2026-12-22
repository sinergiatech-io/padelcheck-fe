import type {
  ClubStatus,
  PlanCode,
  PrototypeState,
  StaffInvitation,
  StaffPerson,
  ViewerRole,
} from './types'

export const CLUB_ID = 'club-norte'
export const CLUB_NAME = 'Club Norte'
export const ADMIN_EMAIL = 'martin.suarez@clubnorte.example'
export const STAFF_EMAIL = 'lucia.garcia@clubnorte.example'
export const PENDING_EMAIL = 'ana.perez@clubnorte.example'
export const EXPIRED_EMAIL = 'diego.lopez@clubnorte.example'
export const OTHER_CLUB_EMAIL = 'sofia.ruiz@otroclub.example'
export const EXISTING_INVITEE = 'camila.fernandez@mail.example'
export const NEW_INVITEE = 'nuevo.staff@mail.example'
export const OTHER_SESSION_EMAIL = 'otra.cuenta@mail.example'

const DAY = 24 * 60 * 60 * 1000

export function isoFromNow(days: number): string {
  return new Date(Date.now() + days * DAY).toISOString()
}

export const adminPerson: StaffPerson = {
  membershipId: 'mem-admin',
  userId: 'user-admin',
  email: ADMIN_EMAIL,
  firstName: 'Martín',
  lastName: 'Suárez',
  role: 'CLUB_ADMIN',
  status: 'ACTIVE',
}

export const lucia: StaffPerson = {
  membershipId: 'mem-lucia',
  userId: 'user-lucia',
  email: STAFF_EMAIL,
  firstName: 'Lucía',
  lastName: 'García',
  role: 'CLUB_STAFF',
  status: 'ACTIVE',
}

export const extraStaff: StaffPerson[] = [
  {
    membershipId: 'mem-pablo',
    userId: 'user-pablo',
    email: 'pablo.diaz@clubnorte.example',
    firstName: 'Pablo',
    lastName: 'Díaz',
    role: 'CLUB_STAFF',
    status: 'ACTIVE',
  },
  {
    membershipId: 'mem-marina',
    userId: 'user-marina',
    email: 'marina.sosa@clubnorte.example',
    firstName: 'Marina',
    lastName: 'Sosa',
    role: 'CLUB_STAFF',
    status: 'ACTIVE',
  },
  {
    membershipId: 'mem-tomas',
    userId: 'user-tomas',
    email: 'tomas.ruiz@clubnorte.example',
    firstName: 'Tomás',
    lastName: 'Ruiz',
    role: 'CLUB_STAFF',
    status: 'ACTIVE',
  },
]

export function pendingInvite(id: string, email: string, expired = false): StaffInvitation {
  return {
    id,
    email,
    status: 'PENDING',
    expired,
    expiresAt: expired ? isoFromNow(-1) : isoFromNow(6),
    createdAt: isoFromNow(expired ? -8 : -1),
  }
}

export function planLimit(plan: PlanCode): number | null {
  if (plan === 'FREE') return 1
  if (plan === 'PRO') return 5
  return null
}

export function usageOf(members: StaffPerson[], invitations: StaffInvitation[], plan: PlanCode) {
  const used = members.length + invitations.filter((item) => !item.expired).length
  const limit = planLimit(plan)
  const unlimited = limit == null
  return {
    used,
    limit,
    unlimited,
    reached: unlimited ? false : used >= (limit ?? 0),
  }
}

export function baseState(partial: Partial<PrototypeState> & { scenarioId: string; role: ViewerRole }): PrototypeState {
  const plan = partial.plan ?? 'FREE'
  const members = partial.members ?? []
  const invitations = partial.invitations ?? []
  const role = partial.role
  return {
    scenarioId: partial.scenarioId,
    role,
    plan,
    clubStatus: partial.clubStatus ?? 'ACTIVE',
    clubId: CLUB_ID,
    clubName: CLUB_NAME,
    admin: adminPerson,
    members,
    invitations,
    session:
      partial.session !== undefined
        ? partial.session
        : role === 'admin'
          ? { email: ADMIN_EMAIL, firstName: 'Martín', lastName: 'Suárez', role: 'CLUB_ADMIN', belongsToOtherClub: false }
          : role === 'staff'
            ? { email: STAFF_EMAIL, firstName: 'Lucía', lastName: 'García', role: 'CLUB_STAFF', belongsToOtherClub: false }
            : null,
    screen: partial.screen ?? 'mi-club',
    load: partial.load ?? 'ready',
    dialog: partial.dialog ?? null,
    inviteEmail: partial.inviteEmail ?? '',
    inviteFieldError: partial.inviteFieldError ?? null,
    inviteBanner: partial.inviteBanner ?? null,
    inviteSending: partial.inviteSending ?? false,
    notice: partial.notice ?? null,
    acceptView: partial.acceptView ?? 'loading',
    inspect: partial.inspect ?? null,
    acceptBusy: partial.acceptBusy ?? false,
    loginEmail: partial.loginEmail ?? EXISTING_INVITEE,
    loginPassword: partial.loginPassword ?? '',
    registerFirstName: partial.registerFirstName ?? '',
    registerLastName: partial.registerLastName ?? '',
    registerPassword: partial.registerPassword ?? '',
    registerConfirm: partial.registerConfirm ?? '',
    registerTerms: partial.registerTerms ?? false,
    registerError: partial.registerError ?? null,
    googleChooser: partial.googleChooser ?? null,
  }
}

export function inspectPending(email: string, accountExists: boolean, clubStatus: ClubStatus = 'ACTIVE') {
  return {
    status: 'PENDING' as const,
    email,
    clubId: CLUB_ID,
    clubName: CLUB_NAME,
    clubStatus,
    accountExists,
    expiresAt: isoFromNow(6),
  }
}
