import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ApiError, publicApiClient } from '@/lib/api-client'
import { ConsentCheckbox } from './components/PrivacyFields'
import { RegistrationShell } from './components/RegistrationShell'

const path = '/auth/player-publication'
const links = '/autorizacion-publicacion'
let linkProof = ''
if (window.location.pathname === links) {
  const values = new URLSearchParams(window.location.hash.slice(1)).getAll('token')
  linkProof = values.length === 1 ? values[0] : ''
  window.history.replaceState(window.history.state, '', links)
}
type Decision = { authorized: boolean; version: string; text: string }

export function PlayerPublicationPage() {
  const [token] = useState(linkProof)
  useEffect(() => { linkProof = '' }, [])
  const validToken = /^[A-Za-z0-9_-]{43}$/.test(token)
  const [decision, setDecision] = useState<Decision>()
  const [accepted, setAccepted] = useState(false)
  const [notice, setNotice] = useState('')
  const [finished, setFinished] = useState(false)
  const [busy, setBusy] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!validToken) return
    const controller = new AbortController()
    publicApiClient.post<Decision>(path + '/inspect', { token }, { signal: controller.signal, cache: 'no-store' })
      .then(setDecision)
      .catch(error => {
        if (!controller.signal.aborted) setNotice(error instanceof ApiError && error.status === 400
          ? 'Este enlace venció o ya se usó para retirar la autorización.' : 'No pudimos consultar la autorización. Reintentá.')
      })
    return () => controller.abort()
  }, [token, validToken, attempt])
  async function submit() {
    if (!decision || busy || (!decision.authorized && !accepted)) return
    setBusy(true)
    setNotice('')
    try {
      await publicApiClient.post(path + (decision.authorized ? '/withdraw' : '/confirm'),
        decision.authorized ? { token } : { token, version: decision.version }, { cache: 'no-store' })
      if (decision.authorized) setFinished(true)
      else setDecision({ ...decision, authorized: true })
    } catch {
      setNotice('No pudimos guardar el cambio. Revisá el enlace o reintentá.')
    } finally {
      setBusy(false)
    }
  }
  return <RegistrationShell><section className="grid content-start gap-4 px-4 py-6">
    <h1 className="text-xl font-bold">Autorización de publicación</h1>
    {!validToken && <p>Usá el enlace individual que te dio PadelCheck.</p>}
    {validToken && !decision && !notice && <p role="status">Consultando la autorización…</p>}
    {notice && <p role="alert">{notice}</p>}
    {validToken && !decision && notice && <Button onClick={() => { setNotice(''); setAttempt(value => value + 1) }}>Reintentar</Button>}
    {finished && <p role="status">Retiraste la autorización. El nombre completo queda oculto en las consultas públicas.</p>}
    {decision && !finished && <form className="grid gap-4" onSubmit={event => { event.preventDefault(); void submit() }}>
      {decision.authorized
        ? <p role="status">La autorización está vigente. Podés volver a este enlace para retirarla.</p>
        : <ConsentCheckbox checked={accepted} onChange={setAccepted} disabled={busy}>
            <span className="whitespace-pre-line">{decision.text}</span>
          </ConsentCheckbox>}
      <Button type="submit" disabled={busy || (!decision.authorized && !accepted)}>
        {decision.authorized ? 'Retirar autorización' : 'Confirmar autorización'}
      </Button>
    </form>}
    <Link className="underline" to="/privacidad">Política de Privacidad</Link>
  </section></RegistrationShell>
}
