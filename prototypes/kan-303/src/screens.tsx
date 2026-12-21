import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ClubBottomNav } from '@/features/club/category-policy/ClubBottomNav'
import { Banner } from '@/features/club/events/division-ui'
import { COPY, limitDetail, usageLine, warningDetail } from './copy'
import {
  AddPlayerButton,
  AuthShell,
  ClubShell,
  ConfirmDialog,
  DisabledInvite,
  GoogleButton,
  MemberCard,
  RowLink,
  StatusChip,
  TeamSkeleton,
} from './chrome'
import { isNearLimit, staffList } from './mock/store'
import type { PrototypeState, Screen } from './mock/types'

const fieldClass =
  'h-14 rounded-lg border-[#929195] bg-[#fefefe] px-4 text-sm font-medium shadow-none'

type Actions = {
  go: (screen: Screen) => void
  patch: (partial: Partial<PrototypeState>) => void
  invite: () => void
  resend: (id: string) => void
  cancelInvite: (id: string) => void
  remove: (id: string) => void
  leave: () => void
  retryLoad: () => void
  accept: () => void
  login: () => void
  register: () => void
  google: (kind: 'same' | 'other' | 'unproven') => void
  switchAccount: () => void
}

export function PrototypeScreen({ state, actions }: { state: PrototypeState; actions: Actions }) {
  if (state.screen === 'aceptar') return <AcceptScreen state={state} actions={actions} />
  if (state.screen === 'left-club') {
    return (
      <AuthShell>
        <h1 className="text-2xl font-semibold leading-8">Dejaste el club</h1>
        <p className="mt-3 text-sm leading-5 text-[#605e64]">Ya no tenés acceso a {state.clubName}. Lo que cargaste se conserva.</p>
      </AuthShell>
    )
  }
  if (state.screen === 'invitar') return <InviteScreen state={state} actions={actions} />
  if (state.screen === 'plan') return <PlanScreen state={state} actions={actions} />
  if (state.screen === 'jugadores') return <PlayersScreen state={state} actions={actions} />
  if (state.screen === 'dashboard' || state.screen === 'eventos' || state.screen === 'club-area') {
    return <ClubHome state={state} actions={actions} />
  }
  if (state.screen === 'equipo') return <TeamScreen state={state} actions={actions} />
  return <MyClubScreen state={state} actions={actions} />
}

function MyClubScreen({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const staff = state.role === 'staff'
  const rows = staff
    ? [{ label: 'Equipo', description: 'Personas que operan el club', screen: 'equipo' as const }]
    : [
        { label: 'Ver ranking del club', description: 'Posiciones y puntos acumulados por categoría', screen: 'dashboard' as const },
        { label: 'Información del club', screen: 'dashboard' as const },
        { label: 'Configuración de torneos', description: 'Valores por defecto para nuevos torneos', screen: 'dashboard' as const },
        { label: 'Configurar ranking y puntuación', description: 'Puntos por instancia y selección del Master', screen: 'dashboard' as const },
        { label: 'Sedes y canchas', screen: 'dashboard' as const },
        { label: 'Reglas de categorías', screen: 'dashboard' as const },
        { label: 'Equipo', description: 'Usuarios staff e invitaciones', screen: 'equipo' as const },
        { label: 'Plan del club', screen: 'plan' as const },
      ]
  return (
    <ClubShell title="Mi Club" selected="Mi Club" onNavigate={actions.go}>
      <p className="text-base leading-6 text-[#605e64]">{staff ? 'Consultá el equipo del club.' : 'Consultá el ranking y administrá tu club.'}</p>
      <nav aria-label="Opciones de Mi Club" className="flex flex-col gap-2">
        {rows.map((row) => (
          <RowLink key={row.label} label={row.label} description={row.description} onClick={() => actions.go(row.screen)} />
        ))}
      </nav>
    </ClubShell>
  )
}

function TeamScreen({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const list = staffList(state)
  const manage = list.canManage
  const usage = list.usage
  const inviteBlocked = state.clubStatus === 'INACTIVE' || usage.reached
  const inviteReason =
    state.clubStatus === 'INACTIVE'
      ? COPY.inactiveInviteDetail
      : usage.reached
        ? 'El cupo de usuarios staff está completo.'
        : ''

  return (
    <ClubShell
      title={COPY.teamTitle}
      back={() => actions.go('mi-club')}
      selected="Mi Club"
      onNavigate={actions.go}
    >
      {state.load === 'loading' && <TeamSkeleton />}
      {state.load === 'error' && (
        <Banner tone="error" title="No pudimos cargar el equipo">
          Revisá tu conexión e intentá de nuevo.{' '}
          <button type="button" className="font-semibold underline" onClick={actions.retryLoad}>
            Reintentar
          </button>
        </Banner>
      )}
      {state.load === 'ready' && (
        <>
          {state.notice && (
            <Banner tone="success" title={state.notice} />
          )}
          <div>
            <h2 className="text-xl font-bold leading-7">{COPY.staffUsers}</h2>
            <p className="mt-2 text-sm font-medium leading-5 text-[#605e64]">{usageLine(usage.used, usage.limit, usage.unlimited, state.plan)}</p>
          </div>
          {state.clubStatus === 'INACTIVE' && (
            <Banner tone="blocked" title={COPY.inactiveInviteTitle}>
              {COPY.inactiveInviteDetail}
            </Banner>
          )}
          {isNearLimit(state) && usage.limit != null && (
            <Banner tone="warning" title={COPY.warningTitle}>
              {warningDetail(usage.used, usage.limit)}
            </Banner>
          )}
          <MemberCard name={`${state.admin.firstName} ${state.admin.lastName}`} detail={`${COPY.adminRole} · ${state.admin.email}`} />
          {state.members.length === 0 && state.invitations.length === 0 && (
            <Banner tone="info" title="Todavía no hay usuarios staff">
              {manage ? 'Invitá a alguien por email para que opere el club.' : 'Cuando el administrador sume staff, vas a verlo acá.'}
            </Banner>
          )}
          {state.members.map((member) => (
            <MemberCard
              key={member.membershipId}
              name={`${member.firstName} ${member.lastName}`}
              detail={COPY.accessActive}
              action={
                manage ? (
                  <button
                    type="button"
                    className="text-sm font-medium text-[#d93e3e]"
                    onClick={() => actions.patch({ dialog: { type: 'remove', membershipId: member.membershipId, name: `${member.firstName} ${member.lastName}` } })}
                  >
                    {COPY.remove}
                  </button>
                ) : undefined
              }
            />
          ))}
          {state.invitations.map((invitation) => (
            <article key={invitation.id} className="rounded-xl bg-[#fefefe] p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold leading-6">{invitation.email}</p>
                  <p className="text-xs leading-4 text-[#605e64]">
                    {invitation.expired ? 'Venció. Ya no reserva cupo.' : 'Pendiente · reserva cupo · vence en 7 días'}
                  </p>
                </div>
                <StatusChip label={invitation.expired ? COPY.expired : COPY.pending} tone={invitation.expired ? 'expired' : 'pending'} />
              </div>
              {manage && (
                <div className="mt-3 flex gap-3">
                  <button
                    type="button"
                    className="text-sm font-medium underline"
                    onClick={() =>
                      invitation.expired && usage.reached
                        ? actions.patch({ dialog: { type: 'resend-blocked', invitationId: invitation.id } })
                        : actions.patch({ dialog: { type: 'resend', invitationId: invitation.id, expired: invitation.expired } })
                    }
                  >
                    {COPY.resend}
                  </button>
                  <button
                    type="button"
                    className="text-sm font-medium underline"
                    onClick={() => actions.patch({ dialog: { type: 'cancel', invitationId: invitation.id, expired: invitation.expired } })}
                  >
                    {COPY.cancelInvite}
                  </button>
                </div>
              )}
            </article>
          ))}
          {manage && !inviteBlocked && (
            <Button className="h-12 w-full rounded-lg" onClick={() => actions.go('invitar')}>
              {COPY.invite}
            </Button>
          )}
          {manage && inviteBlocked && state.clubStatus === 'ACTIVE' && (
            <DisabledInvite reason={inviteReason} />
          )}
          {manage && inviteBlocked && state.clubStatus === 'INACTIVE' && (
            <DisabledInvite reason={COPY.inactiveInviteDetail} />
          )}
          {usage.reached && state.clubStatus === 'ACTIVE' && (
            <Banner tone="blocked" title={COPY.limitTitle}>
              {limitDetail(state.plan, usage.limit)}
              {!manage && ` ${COPY.staffPlanNote}`}
            </Banner>
          )}
          {usage.reached && manage && state.clubStatus === 'ACTIVE' && (
            <Button className="h-12 w-full rounded-lg font-semibold" onClick={() => actions.go('plan')}>
              {COPY.viewPlan}
            </Button>
          )}
          {!manage && (
            <p className="text-xs leading-4 text-[#605e64]">El uso se muestra en modo lectura. Solo el administrador invita o quita staff.</p>
          )}
          {!manage && (
            <button type="button" className="mt-4 min-h-11 text-sm font-medium text-[#d93e3e]" onClick={() => actions.patch({ dialog: { type: 'leave' } })}>
              {COPY.leaveClub}
            </button>
          )}
        </>
      )}
      <TeamDialogs state={state} actions={actions} />
    </ClubShell>
  )
}

function TeamDialogs({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const dialog = state.dialog
  if (!dialog) return null
  if (dialog.type === 'resend') {
    return (
      <ConfirmDialog
        title={dialog.expired ? '¿Reenviar la invitación vencida?' : '¿Reenviar la invitación?'}
        cancel={() => actions.patch({ dialog: null })}
        confirm={() => actions.resend(dialog.invitationId)}
        confirmLabel="Reenviar"
      >
        {dialog.expired
          ? 'Se genera un link nuevo por 7 días y se vuelve a controlar el cupo. El link anterior deja de servir.'
          : 'Se genera un link nuevo por 7 días. El link anterior queda reemplazado y deja de servir.'}
      </ConfirmDialog>
    )
  }
  if (dialog.type === 'resend-blocked') {
    return (
      <ConfirmDialog title="No se puede reenviar" cancel={() => actions.patch({ dialog: null })}>
        El cupo de usuarios staff está completo. Una invitación vencida vuelve a reservar cupo al reenviarse.
      </ConfirmDialog>
    )
  }
  if (dialog.type === 'cancel') {
    return (
      <ConfirmDialog
        title={dialog.expired ? '¿Cancelar la invitación vencida?' : '¿Cancelar la invitación?'}
        cancel={() => actions.patch({ dialog: null })}
        confirm={() => actions.cancelInvite(dialog.invitationId)}
        confirmLabel="Cancelar invitación"
        danger
      >
        El link deja de servir{dialog.expired ? '.' : ' y se libera el cupo que reservaba.'}
      </ConfirmDialog>
    )
  }
  if (dialog.type === 'remove') {
    return (
      <ConfirmDialog
        title={`¿Quitar a ${dialog.name}?`}
        cancel={() => actions.patch({ dialog: null })}
        confirm={() => actions.remove(dialog.membershipId)}
        confirmLabel="Quitar"
        danger
      >
        Pierde el acceso al club. Lo que cargó se conserva. No se envía un email.
      </ConfirmDialog>
    )
  }
  return (
    <ConfirmDialog
      title="¿Dejar el club?"
      cancel={() => actions.patch({ dialog: null })}
      confirm={actions.leave}
      confirmLabel="Dejar el club"
      danger
    >
      Vas a perder el acceso a {state.clubName}. Lo que cargaste se conserva. Para volver, el administrador tiene que invitarte de nuevo.
    </ConfirmDialog>
  )
}

function InviteScreen({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const email = state.inviteEmail.trim().toLowerCase()
  const pendingMatch = state.invitations.find((item) => !item.expired && item.email === email)
  const limitBlocked = state.inviteBanner?.code === 'PLAN_STAFF_LIMIT_EXCEEDED'
  const pendingBanner = state.inviteBanner?.code === 'STAFF_INVITATION_ALREADY_PENDING'
  return (
    <ClubShell title="Invitar usuario" back={() => actions.go('equipo')} selected="Mi Club" onNavigate={actions.go}>
      <p className="text-sm leading-5 text-[#605e64]">La invitación vence a los 7 días y reserva un cupo mientras esté vigente.</p>
      {state.inviteBanner && (
        <Banner tone={pendingBanner ? 'info' : 'error'} title={state.inviteBanner.title}>
          {state.inviteBanner.detail}
        </Banner>
      )}
      {limitBlocked && (
        <Button className="h-12 w-full rounded-lg" onClick={() => actions.go('plan')}>
          {COPY.viewPlan}
        </Button>
      )}
      <label className="flex flex-col gap-2 text-sm font-medium">
        Email
        <Input
          type="email"
          value={state.inviteEmail}
          disabled={state.inviteSending}
          onChange={(event) => actions.patch({ inviteEmail: event.target.value, inviteFieldError: null, inviteBanner: null })}
          className={`${fieldClass} ${state.inviteFieldError ? 'border-[#EF4444]' : ''}`}
          placeholder="nombre@correo.com"
          aria-invalid={Boolean(state.inviteFieldError)}
        />
      </label>
      {state.inviteFieldError && (
        <p role="alert" className="text-sm text-[#aa3030]">
          {state.inviteFieldError}
        </p>
      )}
      {pendingMatch ? (
        <Button
          className="h-12 w-full rounded-lg"
          disabled={state.inviteSending}
          onClick={() => actions.patch({ dialog: { type: 'resend', invitationId: pendingMatch.id, expired: false } })}
        >
          Reenviar invitación
        </Button>
      ) : (
        <Button
          className="h-12 w-full rounded-lg"
          variant={limitBlocked ? 'secondary' : 'primary'}
          loading={state.inviteSending}
          loadingLabel="Enviando invitación…"
          disabled={state.inviteSending}
          onClick={actions.invite}
        >
          Enviar invitación
        </Button>
      )}
      <TeamDialogs state={state} actions={actions} />
    </ClubShell>
  )
}

function PlanScreen({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const usage = staffList(state).usage
  return (
    <ClubShell title="Plan del club" back={() => actions.go('equipo')} selected="Mi Club" onNavigate={actions.go}>
      <section className="rounded-xl bg-[#fefefe] p-4">
        <h2 className="text-2xl font-semibold">{state.plan}</h2>
        <p className="mt-2 text-sm text-[#605e64]">Usuarios staff: {usageLine(usage.used, usage.limit, usage.unlimited, state.plan)}</p>
      </section>
      <p className="text-xs leading-4 text-[#605e64]">Pantalla de plan simulada para el prototipo. El cambio de plan lo gestiona el administrador.</p>
    </ClubShell>
  )
}

function PlayersScreen({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const staff = state.role === 'staff'
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-[#f4f4f4] text-dark-900">
      <header className="flex h-14 shrink-0 items-center bg-dark-900 px-4 text-white">
        <h1 className="text-xl font-bold leading-7">Jugadores</h1>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto p-4">
        <p className="text-sm font-semibold">2 jugadores vinculados</p>
        <p className="mt-1 text-xs text-[#605e64]">Ordenados por nombre · A–Z</p>
        <ul className="mt-3 space-y-3">
          {[
            ['Ana', 'Pérez', '7ma Damas'],
            ['Juan', 'López', '6ta Caballeros'],
          ].map(([first, last, category]) => (
            <li key={first} className="flex items-center gap-3 rounded-2xl border border-divider bg-[#fefefe] p-4">
              <span className="grid size-12 place-content-center rounded-full bg-[#edefbd] text-sm font-semibold">
                {first[0]}
                {last[0]}
              </span>
              <div>
                <p className="text-lg font-semibold leading-6">
                  {first} {last}
                </p>
                <span className="mt-2 inline-block rounded-full bg-[#f8f8e9] px-2 py-1 text-xs font-medium">{category}</span>
              </div>
            </li>
          ))}
        </ul>
      </main>
      {(staff || state.role === 'admin') && (
        <div className="shrink-0 border-t border-divider bg-[#fefefe] p-4">
          <AddPlayerButton onClick={() => actions.patch({ notice: 'El alta de jugador sigue el flujo actual de Jugadores vinculados.' })} />
          {state.notice && <p className="mt-2 text-xs text-[#605e64]">{state.notice}</p>}
        </div>
      )}
      <ClubShellNav selected="Jugadores" onNavigate={actions.go} />
    </div>
  )
}

function ClubHome({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const title = state.screen === 'eventos' ? 'Eventos' : state.screen === 'dashboard' ? 'Dashboard' : 'Club Norte'
  const selected = state.screen === 'eventos' ? 'Eventos' : 'Dashboard'
  return (
    <ClubShell title={title} selected={selected} onNavigate={actions.go}>
      {state.notice && <Banner tone="success" title={state.notice} />}
      <p className="text-sm leading-5 text-[#605e64]">
        {state.session ? `${state.session.firstName} ${state.session.lastName} · ${state.role === 'staff' ? 'Staff' : 'Administrador'}` : state.clubName}
      </p>
      <p className="text-sm leading-5">Área del club. Desde Mi Club podés abrir Equipo.</p>
      <Button className="h-12 w-full rounded-lg" onClick={() => actions.go('mi-club')}>
        Ir a Mi Club
      </Button>
    </ClubShell>
  )
}

function ClubShellNav({
  selected,
  onNavigate,
}: {
  selected: 'Dashboard' | 'Eventos' | 'Jugadores' | 'Mi Club'
  onNavigate: (screen: Screen) => void
}) {
  return (
    <ClubBottomNav
      selectedLabel={selected}
      onDashboard={() => onNavigate('dashboard')}
      onEvents={() => onNavigate('eventos')}
      onPlayers={() => onNavigate('jugadores')}
      onClub={() => onNavigate('mi-club')}
    />
  )
}

function AcceptScreen({ state, actions }: { state: PrototypeState; actions: Actions }) {
  const inspect = state.inspect
  if (state.acceptView === 'loading') {
    return (
      <AuthShell>
        <h1 className="text-2xl font-semibold leading-8">Invitación al club</h1>
        <p className="mt-3 text-sm text-[#605e64]">Estamos revisando el link…</p>
        <TeamSkeleton />
      </AuthShell>
    )
  }

  const terminal: Record<string, { title: string; detail: string }> = {
    expired: { title: 'La invitación venció', detail: COPY.askAdminResend },
    cancelled: { title: 'La invitación fue cancelada', detail: COPY.askAdminResend },
    replaced: { title: COPY.replaced, detail: 'El link anterior ya no sirve.' },
    used: { title: 'Esta invitación ya se usó', detail: 'Si ya aceptaste, iniciá sesión para entrar al club.' },
    invalid: { title: 'El link no es válido', detail: 'Pedile al administrador del club una invitación nueva.' },
    'club-inactive': { title: 'El club está inactivo', detail: 'No se puede aceptar la invitación ahora. El link no se consume.' },
    'rate-limited': { title: 'Demasiados intentos', detail: 'Esperá un momento y volvé a abrir el link.' },
    unavailable: { title: 'No pudimos revisar la invitación', detail: 'El servicio no está disponible. Intentá de nuevo más tarde.' },
    'google-unproven': { title: 'Google no acreditó ese email', detail: 'Usá una cuenta de Google que demuestre el email invitado, o iniciá sesión con contraseña.' },
    'other-club': { title: 'Ya pertenecés a otro club', detail: 'Cada persona puede estar en un solo club. No se aceptó la invitación.' },
  }

  if (state.acceptView === 'email-mismatch') {
    return (
      <AuthShell>
        <h1 className="text-2xl font-semibold leading-8">Esta sesión es de otro email</h1>
        <Banner tone="error" title="El email no coincide">
          La invitación es para {inspect?.email}. Cerrá esta sesión e ingresá con ese email.
        </Banner>
        <Button className="mt-6 h-12 w-full rounded-lg" onClick={actions.switchAccount}>
          {COPY.switchAccount}
        </Button>
      </AuthShell>
    )
  }

  if (terminal[state.acceptView]) {
    const copy = terminal[state.acceptView]
    return (
      <AuthShell>
        <h1 className="text-2xl font-semibold leading-8">{copy.title}</h1>
        <div className="mt-4">
          <Banner tone={state.acceptView === 'replaced' ? 'info' : 'blocked'} title={copy.title}>
            {copy.detail}
          </Banner>
        </div>
      </AuthShell>
    )
  }

  if (state.acceptView === 'same-session') {
    return (
      <AuthShell>
        <h1 className="text-2xl font-semibold leading-8">Invitación a {inspect?.clubName}</h1>
        <p className="mt-3 text-sm leading-5 text-[#605e64]">
          Te invitaron como staff con {inspect?.email}. Ya iniciaste sesión con ese email.
        </p>
        <Button className="mt-6 h-12 w-full rounded-lg" loading={state.acceptBusy} onClick={actions.accept}>
          {COPY.accept}
        </Button>
      </AuthShell>
    )
  }

  if (state.acceptView === 'register') {
    return (
      <AuthShell>
        <h1 className="text-2xl font-semibold leading-8">Creá tu acceso</h1>
        <p className="mt-2 text-sm leading-5 text-[#605e64]">
          {inspect?.clubName} te invitó como staff. El email es {inspect?.email}.
        </p>
        {state.registerError && (
          <p role="alert" className="mt-3 text-sm text-[#aa3030]">
            {state.registerError}
          </p>
        )}
        <div className="mt-4 flex flex-col gap-3">
          <Input className={fieldClass} placeholder="Nombre" value={state.registerFirstName} onChange={(e) => actions.patch({ registerFirstName: e.target.value })} />
          <Input className={fieldClass} placeholder="Apellido" value={state.registerLastName} onChange={(e) => actions.patch({ registerLastName: e.target.value })} />
          <Input className={fieldClass} type="password" placeholder="Contraseña" value={state.registerPassword} onChange={(e) => actions.patch({ registerPassword: e.target.value })} />
          <Input className={fieldClass} type="password" placeholder="Confirmar contraseña" value={state.registerConfirm} onChange={(e) => actions.patch({ registerConfirm: e.target.value })} />
          <label className="flex min-h-11 items-start gap-3 py-2 text-sm leading-5">
            <input type="checkbox" className="mt-1 size-4 accent-[#C9CF38]" checked={state.registerTerms} onChange={(e) => actions.patch({ registerTerms: e.target.checked })} />
            <span>Acepto las Condiciones del Servicio y la Política de Privacidad.</span>
          </label>
          <Button className="h-12 w-full rounded-lg" onClick={actions.register}>
            Crear cuenta y aceptar
          </Button>
          <div className="flex h-6 items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[#B6B5B7]" />
            <span className="text-[#605E64]">o</span>
            <span className="h-px flex-1 bg-[#B6B5B7]" />
          </div>
          <GoogleButton onClick={() => actions.google('same')} />
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <h1 className="text-2xl font-semibold leading-8">Invitación a {inspect?.clubName}</h1>
      <p className="mt-3 text-sm leading-5 text-[#605e64]">Iniciá sesión con {inspect?.email} para aceptar.</p>
      <div className="mt-4 flex flex-col gap-3">
        <Input className={fieldClass} type="email" value={state.loginEmail} onChange={(e) => actions.patch({ loginEmail: e.target.value })} />
        <Input className={fieldClass} type="password" placeholder="Contraseña" value={state.loginPassword} onChange={(e) => actions.patch({ loginPassword: e.target.value })} />
        <Button className="h-12 w-full rounded-lg" onClick={actions.login}>
          Iniciar sesión
        </Button>
        <div className="flex h-6 items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-[#B6B5B7]" />
          <span className="text-[#605E64]">o</span>
          <span className="h-px flex-1 bg-[#B6B5B7]" />
        </div>
        <GoogleButton onClick={() => actions.google('same')} />
      </div>
    </AuthShell>
  )
}
