/** Types shaped after padelcheck-service docs/club-staff-api.md (KAN-304). */

export type ClubStatus = 'ACTIVE' | 'INACTIVE'
export type ClubRole = 'CLUB_ADMIN' | 'CLUB_STAFF'
export type PlanCode = 'FREE' | 'PRO' | 'ELITE'
export type InvitationStatus = 'PENDING' | 'EXPIRED' | 'CANCELLED' | 'REPLACED' | 'ACCEPTED' | 'INVALID'
export type InspectStatus = 'PENDING' | 'EXPIRED' | 'CANCELLED' | 'REPLACED' | 'ACCEPTED' | 'INVALID'

export type StaffPerson = {
  membershipId: string
  userId: string
  email: string
  firstName: string
  lastName: string
  role: ClubRole
  status: 'ACTIVE'
}

export type StaffInvitation = {
  id: string
  email: string
  status: 'PENDING'
  expired: boolean
  expiresAt: string
  createdAt: string
}

export type StaffUsage = {
  used: number
  limit: number | null
  unlimited: boolean
  reached: boolean
}

export type StaffListResponse = {
  clubId: string
  clubStatus: ClubStatus
  canManage: boolean
  admin: StaffPerson
  members: StaffPerson[]
  invitations: StaffInvitation[]
  usage: StaffUsage
}

export type InspectResponse = {
  status: InspectStatus
  email?: string
  clubId?: string
  clubName?: string
  clubStatus?: ClubStatus
  accountExists?: boolean
  expiresAt?: string
}

export type StaffErrorCode =
  | 'AUTH_FORBIDDEN'
  | 'PLAN_STAFF_LIMIT_EXCEEDED'
  | 'STAFF_INVITATION_EMAIL_MISMATCH'
  | 'STAFF_INVITATION_GOOGLE_EMAIL_UNPROVEN'
  | 'STAFF_INVITATION_SESSION_REQUIRED'
  | 'STAFF_ALREADY_ACTIVE'
  | 'STAFF_INVITATION_ALREADY_PENDING'
  | 'STAFF_INVITATION_RATE_LIMITED'
  | 'STAFF_INVITATION_UNAVAILABLE'
  | 'STAFF_INVITATION_OWN_ADMIN'
  | 'STAFF_INVITATION_OTHER_CLUB'
  | 'CLUB_INACTIVE'
  | 'STAFF_INVITATION_EXPIRED'
  | 'STAFF_INVITATION_CANCELLED'
  | 'STAFF_INVITATION_USED'
  | 'STAFF_INVITATION_REPLACED'
  | 'STAFF_INVITATION_ACCOUNT_EXISTS'
  | 'STAFF_ADMIN_CANNOT_LEAVE'
  | 'STAFF_CANNOT_REMOVE_ADMIN'
  | 'STAFF_INVITATION_INVALID'

export type ViewerRole = 'admin' | 'staff' | 'invitee'

export type Session = {
  email: string
  firstName: string
  lastName: string
  role: ClubRole | null
  belongsToOtherClub: boolean
} | null

export type DialogKind =
  | null
  | { type: 'resend'; invitationId: string; expired: boolean }
  | { type: 'resend-blocked'; invitationId: string }
  | { type: 'cancel'; invitationId: string; expired: boolean }
  | { type: 'remove'; membershipId: string; name: string }
  | { type: 'leave' }

export type InviteFieldError = string | null

export type InviteBanner = {
  code: StaffErrorCode
  title: string
  detail: string
  invitationId?: string
} | null

export type AcceptView =
  | 'loading'
  | 'existing-login'
  | 'same-session'
  | 'register'
  | 'accepted'
  | 'expired'
  | 'cancelled'
  | 'replaced'
  | 'used'
  | 'invalid'
  | 'club-inactive'
  | 'email-mismatch'
  | 'google-unproven'
  | 'other-club'
  | 'rate-limited'
  | 'unavailable'

export type Screen =
  | 'mi-club'
  | 'equipo'
  | 'invitar'
  | 'plan'
  | 'jugadores'
  | 'aceptar'
  | 'club-area'
  | 'left-club'
  | 'dashboard'
  | 'eventos'

export type LoadState = 'ready' | 'loading' | 'error'

export type PrototypeState = {
  scenarioId: string
  role: ViewerRole
  plan: PlanCode
  clubStatus: ClubStatus
  clubId: string
  clubName: string
  admin: StaffPerson
  members: StaffPerson[]
  invitations: StaffInvitation[]
  session: Session
  screen: Screen
  load: LoadState
  dialog: DialogKind
  inviteEmail: string
  inviteFieldError: InviteFieldError
  inviteBanner: InviteBanner
  inviteSending: boolean
  notice: string | null
  acceptView: AcceptView
  inspect: InspectResponse | null
  acceptBusy: boolean
  loginEmail: string
  loginPassword: string
  registerFirstName: string
  registerLastName: string
  registerPassword: string
  registerConfirm: string
  registerTerms: boolean
  registerError: string | null
  googleChooser: null | 'same' | 'other' | 'unproven'
}
