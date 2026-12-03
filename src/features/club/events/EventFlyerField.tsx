import { useRef, useState } from 'react'
import { ImagePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { API_BASE } from '@/lib/constants'
import { absoluteMedia } from '@/features/club/profile/club-profile-model'
import { Notice } from '../venues/ClubVenuesPage'
import { clubEvents } from './event-api'
import { FLYER_TYPES, flyerFileError } from './event-model'
import { danger, secondary } from './EventShell'

/**
 * Optional event flyer in wizard step 1 (KAN-278). The image is uploaded right away (upload-then-reference) and
 * only its key travels with the event, so a flyer chosen while creating is saved with the draft at the end.
 * The preview uses the same franja size and crop as the event cards.
 */
export function EventFlyerField({ clubId, flyerUrl, onUploaded, onRemove, onUploadingChange }: {
  clubId: string
  flyerUrl: string | null
  onUploaded: (media: { mediaKey: string; url: string }) => void
  onRemove: () => void
  onUploadingChange: (uploading: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const preview = absoluteMedia(flyerUrl, API_BASE)

  async function choose(file: File | undefined) {
    if (!file || uploading) return
    const invalid = flyerFileError(file)
    setError(invalid)
    if (invalid) return
    setUploading(true)
    onUploadingChange(true)
    try {
      onUploaded(await clubEvents.uploadFlyer(clubId, file))
    } catch {
      setError('No pudimos subir la imagen. Probá de nuevo.')
    } finally {
      setUploading(false)
      onUploadingChange(false)
    }
  }

  return <fieldset className="flex flex-col gap-3">
    <legend className="mb-1 text-base font-semibold">Flyer del evento (opcional)</legend>
    <p className="text-sm text-[#605e64]">Se muestra en la tarjeta del evento. PNG, JPEG o WebP de hasta 5 MB.</p>
    <div data-testid="flyer-preview" className={'relative h-[111px] overflow-hidden rounded-2xl ' + (preview ? 'bg-[#120F18]' : 'bg-gradient-to-br from-[#e5e8a0] to-[#eef0c1]')}>
      {preview ? <img src={preview} alt="Flyer del evento" className="h-full w-full object-cover object-center" />
        : <span className="flex h-full items-center justify-center gap-2 text-sm font-medium text-dark-900"><ImagePlus size={20} aria-hidden="true" />Sin flyer</span>}
      {uploading && <span role="status" className="absolute inset-0 flex items-center justify-center bg-[#fefefe]/80 text-sm font-medium text-dark-900">Subiendo flyer…</span>}
    </div>
    <input ref={input} type="file" accept={FLYER_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true"
      data-testid="flyer-input" onChange={event => { void choose(event.target.files?.[0]); event.target.value = '' }} />
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="secondary" className={secondary + ' flex-1'} disabled={uploading} onClick={() => input.current?.click()}>
        {preview ? 'Cambiar flyer' : 'Agregar flyer'}
      </Button>
      {preview && <Button type="button" variant="secondary" className={danger + ' flex-1'} disabled={uploading}
        onClick={() => { setError(null); onRemove() }}>Quitar flyer</Button>}
    </div>
    {error && <Notice error>{error}</Notice>}
  </fieldset>
}
