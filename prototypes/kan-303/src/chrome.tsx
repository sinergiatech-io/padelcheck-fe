import { useRef, type ReactNode } from 'react'
import { ClubBottomNav } from '@/features/club/category-policy/ClubBottomNav'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Banner as ClubBanner } from '@/features/club/events/division-ui'
import { Info } from 'lucide-react'
import { useModalDialog } from '@/lib/modal-dialog'
import backIcon from '@/assets/venues/back.svg'
import arrowIcon from '@/assets/venues/arrow.svg'
import closeIcon from '@/assets/venues/close.svg'
import googleG from '@/assets/auth/google-g.png'
import court from '@/assets/auth/court.svg?url'
import logo from '@/assets/auth/logo.png'
import addIcon from '@/assets/club-linked-players/add.svg'
import type { Screen } from './mock/types'

export function PhoneFrame({ children, embed }: { children: ReactNode; embed?: boolean }) {
  return (
    <div
      data-phone-frame
      style={{ width: 402, height: 874 }}
      className={`relative flex flex-col overflow-hidden bg-[#f7f7f7] text-[#120f18] ${embed ? '' : 'rounded-[28px] shadow-[0_24px_80px_rgba(0,0,0,0.45)] ring-1 ring-white/10'}`}
    >
      {children}
    </div>
  )
}

export function ClubHeader({ title, back }: { title: string; back?: () => void }) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 bg-dark-900 px-4 text-white">
      {back && (
        <button type="button" aria-label="Volver" className="flex h-10 w-8 items-center" onClick={back}>
          <img src={backIcon} alt="" />
        </button>
      )}
      <h1 className="truncate text-xl font-bold leading-7">{title}</h1>
    </header>
  )
}

export function ClubShell({
  title,
  back,
  selected,
  onNavigate,
  footer,
  children,
}: {
  title: string
  back?: () => void
  selected: 'Dashboard' | 'Eventos' | 'Jugadores' | 'Mi Club'
  onNavigate: (screen: Screen) => void
  footer?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-[#f7f7f7] text-[#120f18]">
      <ClubHeader title={title} back={back} />
      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 px-4 py-5">{children}</div>
      </main>
      {footer && <footer className="shrink-0 px-4 pb-4 pt-2">{footer}</footer>}
      <ClubBottomNav
        selectedLabel={selected}
        onDashboard={() => onNavigate('dashboard')}
        onEvents={() => onNavigate('eventos')}
        onPlayers={() => onNavigate('jugadores')}
        onClub={() => onNavigate('mi-club')}
      />
    </div>
  )
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-[#120F18]">
      <div className="relative flex h-[148px] shrink-0 items-center justify-center overflow-hidden">
        <img src={court} alt="" className="absolute left-0 top-0 h-[172px] w-full" />
        <img src={logo} alt="Padel Check" className="relative h-[90.695px] w-[92px] object-contain" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-t-3xl bg-[#FEFEFE] px-4 pb-8 pt-6">{children}</div>
    </div>
  )
}

export function RowLink({ label, description, onClick }: { label: string; description?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex min-h-[52px] w-full items-stretch gap-4 text-left text-sm leading-5">
      <span className="flex min-w-0 flex-1 flex-col justify-center border-b border-[#dedde0] py-2.5 group-last:border-transparent">
        <span className="font-medium">{label}</span>
        {description && <span className="text-[#605e64]">{description}</span>}
      </span>
      <span className="flex shrink-0 items-center">
        <img src={arrowIcon} alt="" />
      </span>
    </button>
  )
}

export function MemberCard({
  name,
  detail,
  action,
}: {
  name: string
  detail: string
  action?: ReactNode
}) {
  return (
    <article className="flex items-start justify-between gap-3 rounded-xl bg-[#fefefe] p-4">
      <div className="min-w-0">
        <p className="text-base font-semibold leading-6">{name}</p>
        <p className="text-xs leading-4 text-[#605e64]">{detail}</p>
      </div>
      {action}
    </article>
  )
}

export function StatusChip({ label, tone }: { label: string; tone: 'pending' | 'expired' | 'ok' }) {
  const cls =
    tone === 'expired'
      ? 'bg-[#fdecec] text-[#aa3030]'
      : tone === 'pending'
        ? 'bg-[#fff8ee] text-[#7a4e00]'
        : 'bg-[#e9f9ef] text-[#078332]'
  return <span className={`rounded-full px-2 py-1 text-xs font-medium ${cls}`}>{label}</span>
}

export function DisabledInvite({ reason }: { reason: string }) {
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled
        className="flex h-12 w-full items-center justify-center rounded-lg bg-[#eef0c1] text-sm font-medium text-[#605e64]"
      >
        Invitar usuario
      </button>
      <p className="text-xs leading-4 text-[#605e64]">{reason}</p>
    </div>
  )
}

export function GoogleButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-10 w-full items-center justify-center gap-3 rounded border border-[#dadce0] bg-white text-sm font-medium text-[#1f1f1f]"
    >
      <img src={googleG} alt="" width={18} height={18} />
      Continuar con Google
    </button>
  )
}

export function ConfirmDialog({
  title,
  children,
  cancel,
  confirm,
  confirmLabel,
  danger,
}: {
  title: string
  children: ReactNode
  cancel: () => void
  confirm?: () => void
  confirmLabel?: string
  danger?: boolean
}) {
  const element = useRef<HTMLDialogElement>(null)
  useModalDialog(element)
  return (
    <dialog
      ref={element}
      aria-labelledby="proto-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        cancel()
      }}
      className="w-[calc(100%-28px)] max-w-[374px] rounded-2xl bg-[#fefefe] p-0 text-[#120f18] backdrop:bg-black/40"
    >
      <header className="flex h-14 items-center justify-between border-b border-[#e7e7e8] pl-4 pr-2">
        <h2 id="proto-dialog-title" className="text-sm font-semibold">
          {title}
        </h2>
        <button type="button" aria-label="Cerrar" onClick={cancel} className="flex h-9 w-9 items-center justify-center">
          <img src={closeIcon} alt="" />
        </button>
      </header>
      <div className="p-6 text-sm leading-5 text-[#605e64]">{children}</div>
      <div className="mx-6 flex gap-3 border-t border-[#e7e7e8] pb-6 pt-4">
        <Button className="h-11 flex-1 rounded-lg border-0 bg-[#e7e7e8]" variant="secondary" onClick={cancel}>
          {confirm ? 'Cancelar' : 'Entendido'}
        </Button>
        {confirm && (
          <Button
            className={`h-11 flex-1 rounded-lg ${danger ? 'bg-[#fdecec] text-[#d93e3e] hover:bg-[#fac5c5]' : ''}`}
            onClick={confirm}
          >
            {confirmLabel}
          </Button>
        )}
      </div>
    </dialog>
  )
}

export function TeamSkeleton() {
  return (
    <Skeleton role="status" aria-label="Cargando equipo" className="flex flex-col gap-3">
      <div className="h-7 w-40 rounded bg-[#dfdfdf]" />
      <div className="h-5 w-56 rounded bg-[#dfdfdf]" />
      <div className="h-[80px] rounded-xl bg-[#dfdfdf]" />
      <div className="h-[80px] rounded-xl bg-[#dfdfdf]" />
      <div className="h-12 rounded-lg bg-[#dfdfdf]" />
    </Skeleton>
  )
}

export function AddPlayerButton({ onClick }: { onClick: () => void }) {
  return (
    <Button className="h-12 w-full gap-2 rounded-[8px] text-dark-900" onClick={onClick}>
      <img src={addIcon} alt="" width={24} height={24} />
      Agregar jugador
    </Button>
  )
}

type BannerProps = Parameters<typeof ClubBanner>[0]

/** Prototype banner: Info uses a circle-i icon. The check stays reserved for Success. */
export function Banner({ tone, icon, ...props }: BannerProps) {
  const infoIcon = tone === 'info' && icon == null
    ? <Info aria-hidden className="size-5 shrink-0 text-[#3676E0]" strokeWidth={2} />
    : icon
  return <ClubBanner tone={tone} icon={infoIcon} {...props} />
}
