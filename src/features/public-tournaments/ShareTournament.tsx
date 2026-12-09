import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { tournamentUrl } from './api'

export function ShareTournament({ id, title }: { id: string; title: string }) {
  const [feedback, setFeedback] = useState('')
  const [showLink, setShowLink] = useState(false)
  const url = tournamentUrl(id)
  async function share() {
    setFeedback('')
    setShowLink(false)
    try {
      if (navigator.share) await navigator.share({ title, url })
      else {
        await navigator.clipboard.writeText(url)
        setFeedback('Enlace copiado')
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setShowLink(true)
    }
  }

  return <div className="grid gap-2 md:hidden">
    <Button type="button" variant="ghost" onClick={() => void share()}>Compartir</Button>
    {feedback && <p role="status" className="text-center text-sm">{feedback}</p>}
    {showLink && <input aria-label="Enlace público del torneo" className="rounded-lg border p-2 text-sm" value={url} readOnly onFocus={event => event.target.select()} />}
  </div>
}
