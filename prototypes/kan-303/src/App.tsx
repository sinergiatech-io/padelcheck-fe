import { useEffect, useMemo, useState } from 'react'
import { PhoneFrame } from './chrome'
import { PrototypeScreen } from './screens'
import { DEFAULT_SCENARIO, SCENARIO_BY_ID, SCENARIOS, type ScenarioGroup } from './scenarios'
import {
  confirmCancel,
  confirmLeave,
  confirmRemove,
  confirmResend,
  finishAccept,
  loginInvitee,
  registerInvitee,
  submitInvite,
} from './mock/store'
import type { PrototypeState, Screen } from './mock/types'

function readParams() {
  const params = new URLSearchParams(window.location.search)
  return {
    scenario: params.get('escenario') || DEFAULT_SCENARIO,
    gallery: params.get('vista') === 'galeria',
    embed: params.get('embed') === '1',
  }
}

function writeParams(scenario: string, gallery: boolean) {
  const params = new URLSearchParams()
  if (gallery) params.set('vista', 'galeria')
  else params.set('escenario', scenario)
  const next = `${window.location.pathname}?${params.toString()}`
  window.history.replaceState(null, '', next)
}

export function App() {
  const initial = readParams()
  const [gallery, setGallery] = useState(initial.gallery)
  const [scenarioId, setScenarioId] = useState(SCENARIO_BY_ID[initial.scenario] ? initial.scenario : DEFAULT_SCENARIO)
  const scenario = SCENARIO_BY_ID[scenarioId] ?? SCENARIO_BY_ID[DEFAULT_SCENARIO]
  const [state, setState] = useState<PrototypeState>(() => scenario.build())

  useEffect(() => {
    const onPop = () => {
      const next = readParams()
      setGallery(next.gallery)
      const id = SCENARIO_BY_ID[next.scenario] ? next.scenario : DEFAULT_SCENARIO
      setScenarioId(id)
      setState(SCENARIO_BY_ID[id].build())
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const applyScenario = (id: string) => {
    const next = SCENARIO_BY_ID[id] ?? SCENARIO_BY_ID[DEFAULT_SCENARIO]
    setGallery(false)
    setScenarioId(next.id)
    setState(next.build())
    writeParams(next.id, false)
  }

  const patch = (partial: Partial<PrototypeState>) => setState((current) => ({ ...current, ...partial }))

  const go = (screen: Screen) => {
    setState((current) => {
      if (screen === 'invitar' && current.clubStatus === 'INACTIVE') return current
      if (screen === 'invitar' && current.role !== 'admin') return current
      return { ...current, screen, notice: screen === current.screen ? current.notice : current.notice }
    })
  }

  const actions = {
    go,
    patch,
    invite: () => {
      setState((current) => ({ ...current, inviteSending: true, inviteBanner: null, inviteFieldError: null }))
      window.setTimeout(() => setState((current) => submitInvite({ ...current, inviteSending: true })), 700)
    },
    resend: (id: string) => setState((current) => confirmResend(current, id)),
    cancelInvite: (id: string) => setState((current) => confirmCancel(current, id)),
    remove: (id: string) => setState((current) => confirmRemove(current, id)),
    leave: () => setState((current) => confirmLeave(current)),
    retryLoad: () => setState((current) => ({ ...current, load: 'ready' })),
    accept: () => {
      setState((current) => ({ ...current, acceptBusy: true }))
      window.setTimeout(() => {
        setState((current) => {
          if (current.inspect?.clubStatus === 'INACTIVE' || current.clubStatus === 'INACTIVE') {
            return { ...current, acceptBusy: false, acceptView: 'club-inactive' }
          }
          if (current.session?.belongsToOtherClub) return { ...current, acceptBusy: false, acceptView: 'other-club' }
          if (current.session && current.inspect?.email && current.session.email !== current.inspect.email) {
            return { ...current, acceptBusy: false, acceptView: 'email-mismatch' }
          }
          return finishAccept(current)
        })
      }, 400)
    },
    login: () => setState((current) => loginInvitee(current, current.loginEmail)),
    register: () => setState((current) => registerInvitee(current)),
    google: (kind: 'same' | 'other' | 'unproven') => {
      setState((current) => {
        if (kind === 'unproven') return { ...current, acceptView: 'google-unproven' }
        if (kind === 'other') {
          return {
            ...current,
            session: { email: 'otra.cuenta@mail.example', firstName: 'Otra', lastName: 'Cuenta', role: null, belongsToOtherClub: false },
            acceptView: 'email-mismatch',
          }
        }
        if (current.inspect?.clubStatus === 'INACTIVE') {
          return {
            ...current,
            session: {
              email: current.inspect.email ?? current.loginEmail,
              firstName: 'Camila',
              lastName: 'Fernández',
              role: null,
              belongsToOtherClub: false,
            },
            acceptView: 'club-inactive',
          }
        }
        if (current.acceptView === 'register') return finishAccept(current)
        return loginInvitee(current, current.inspect?.email ?? current.loginEmail)
      })
    },
    switchAccount: () =>
      setState((current) => ({
        ...current,
        session: null,
        acceptView: current.inspect?.accountExists === false ? 'register' : 'existing-login',
        loginEmail: current.inspect?.email ?? current.loginEmail,
      })),
  }

  useEffect(() => {
    if (state.screen !== 'aceptar' || state.acceptView !== 'loading') return
    if (state.scenarioId !== 'aceptar-cargando') return
    if (readParams().embed) return
    const timer = window.setTimeout(() => {
      setState((current) =>
        current.acceptView === 'loading'
          ? {
              ...current,
              acceptView: 'existing-login',
              inspect: current.inspect ?? {
                status: 'PENDING',
                email: 'camila.fernandez@mail.example',
                clubId: current.clubId,
                clubName: current.clubName,
                clubStatus: current.clubStatus,
                accountExists: true,
              },
            }
          : current,
      )
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [state.screen, state.acceptView, state.scenarioId])

  if (readParams().embed) {
    return (
      <div className="flex h-[874px] w-[402px] flex-col overflow-hidden bg-[#f7f7f7]">
        <PhoneFrame embed>
          <PrototypeScreen state={state} actions={actions} />
        </PhoneFrame>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col gap-6 p-6 text-[#f4f1ea] lg:flex-row">
      <ScenarioPanel
        scenarioId={scenarioId}
        gallery={gallery}
        onSelect={applyScenario}
        onGallery={() => {
          setGallery(true)
          writeParams(scenarioId, true)
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col items-center gap-4">
        <div className="flex w-full max-w-[1100px] items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-[#c9cf38]">KAN-303 · prototipo mobile</p>
            <h1 className="text-xl font-semibold">{gallery ? 'Galería de pantallas' : scenario.title}</h1>
          </div>
          <p className="text-xs text-white/60">402 × 874 · datos mock · sin API</p>
        </div>
        {gallery ? <Gallery /> : (
          <PhoneFrame>
            <PrototypeScreen state={state} actions={actions} />
          </PhoneFrame>
        )}
      </div>
    </div>
  )
}

function ScenarioPanel({
  scenarioId,
  gallery,
  onSelect,
  onGallery,
}: {
  scenarioId: string
  gallery: boolean
  onSelect: (id: string) => void
  onGallery: () => void
}) {
  const groups = useMemo(() => {
    const map = new Map<ScenarioGroup, typeof SCENARIOS>()
    for (const item of SCENARIOS) {
      const list = map.get(item.group) ?? []
      list.push(item)
      map.set(item.group, list)
    }
    return [...map.entries()]
  }, [])

  return (
    <aside className="w-full shrink-0 rounded-2xl bg-[#120f18] p-4 lg:w-[320px] lg:max-h-[calc(100vh-48px)] lg:overflow-y-auto">
      <p className="text-sm font-semibold text-white">Escenarios</p>
      <p className="mt-1 text-xs leading-4 text-white/60">Elegí un estado o recorré el flujo desde Mi Club. El panel queda fuera del teléfono.</p>
      <button
        type="button"
        onClick={onGallery}
        className={`mt-4 flex h-11 w-full items-center justify-center rounded-lg text-sm font-medium ${gallery ? 'bg-[#c9cf38] text-[#120f18]' : 'bg-white/10 text-white'}`}
      >
        Galería
      </button>
      {groups.map(([group, items]) => (
        <section key={group} className="mt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[#c9cf38]">{group}</h2>
          <div className="mt-2 flex flex-col gap-1">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className={`rounded-lg px-3 py-2 text-left text-sm ${!gallery && item.id === scenarioId ? 'bg-[#c9cf38] text-[#120f18]' : 'bg-white/5 text-white hover:bg-white/10'}`}
              >
                <span className="mr-2 text-xs opacity-70">{item.n}</span>
                {item.title}
              </button>
            ))}
          </div>
        </section>
      ))}
    </aside>
  )
}

function Gallery() {
  return (
    <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {SCENARIOS.map((item) => (
        <figure key={item.id} className="flex flex-col gap-2">
          <figcaption className="text-sm text-white">
            <span className="text-[#c9cf38]">{item.n}</span> {item.title}
          </figcaption>
          <div className="overflow-hidden rounded-2xl bg-black" style={{ height: 437, width: 201 }}>
            <iframe
              title={item.title}
              src={`?escenario=${encodeURIComponent(item.id)}&embed=1`}
              className="origin-top-left scale-50 border-0"
              style={{ height: 874, width: 402 }}
            />
          </div>
          <a className="text-xs text-[#c9cf38] underline" href={`?escenario=${encodeURIComponent(item.id)}`}>
            Abrir escenario
          </a>
        </figure>
      ))}
    </div>
  )
}
