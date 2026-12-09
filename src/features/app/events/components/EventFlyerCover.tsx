import { useState, type CSSProperties, type ReactNode } from 'react'
import { API_BASE } from '@/lib/constants'
import { FullscreenImageViewer } from '@/components/media/FullscreenImageViewer'
import { absoluteMedia } from '@/features/club/profile/club-profile-model'

type EventFlyerCoverProps = {
  flyerUrl?: string | null
  flyerPositionY?: number | null
  title: string
  /** Size and shape of the franja, e.g. `h-[111px] rounded-t-2xl`. Heights stay as they were before the flyer. */
  className: string
  /** Lime gradient shown when the event has no flyer (or it fails to load). */
  gradientClassName?: string
  gradientStyle?: CSSProperties
  /** Layout of the badges drawn over the franja. */
  overlayClassName: string
  children?: ReactNode
}

/**
 * Top franja of an event card (KAN-278): the club's flyer cropped to fill it, or the lime gradient
 * when there is none. Tapping the flyer opens it whole in the fullscreen viewer. The badges stay on top with a
 * soft dark scrim so they remain legible over any image.
 */
export function EventFlyerCover({ flyerUrl, flyerPositionY, title, className, gradientClassName = '', gradientStyle, overlayClassName, children }: EventFlyerCoverProps) {
  const url = absoluteMedia(flyerUrl, API_BASE) ?? undefined
  const [failedUrl, setFailedUrl] = useState<string>()
  const [viewing, setViewing] = useState(false)
  const flyer = url && failedUrl !== url ? url : undefined
  return <div data-flyer={flyer ? 'image' : 'gradient'}
    className={'relative shrink-0 overflow-hidden ' + className + (flyer ? ' bg-[#120F18]' : ' ' + gradientClassName)}
    style={flyer ? undefined : gradientStyle}>
    {flyer && <button type="button" aria-label={'Ver flyer de ' + title}
      className="absolute inset-0 z-[1] block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-dark-900"
      onClick={event => { event.preventDefault(); event.stopPropagation(); setViewing(true) }}>
      <img src={flyer} alt="" draggable={false} onError={() => setFailedUrl(flyer)}
        className="h-full w-full select-none object-cover object-center"
        style={{ objectPosition: 'center ' + (flyerPositionY ?? 50) + '%' }} />
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#120F18]/40 to-transparent" />
    </button>}
    <div className={'pointer-events-none absolute inset-0 z-[2] ' + overlayClassName}>{children}</div>
    {viewing && flyer && <FullscreenImageViewer url={flyer} label={'Flyer de ' + title} closeLabel="Cerrar flyer" onClosed={() => setViewing(false)} />}
  </div>
}
