import { Link } from 'react-router-dom'
import {
  ArrowForwardIcon,
  CalendarTodayIcon,
  LocationOnIcon,
  MoneyIcon,
} from '@/components/icons/TournamentCardIcons'
import { Card, CardContent } from '@/components/ui/card'
import type { Event } from '../types'
import { EventStatusBadge } from './EventStatusBadge'
import { EVENT_HERO_GRADIENT_CSS } from '../event-visual'

type CardEvent = Pick<Event, 'id' | 'title' | 'club' | 'status' | 'locationName' | 'dateLabel'> & { priceLabel?: string }

export function EventCard({ event, detail = false, clubHub = false, href }: { event: CardEvent; detail?: boolean; clubHub?: boolean; href?: string }) {
  const color = detail ? '#C9CF38' : '#605E64'
  const card = (
    <Card className="overflow-hidden rounded-2xl border border-[#e7e7e8] shadow-none">
      <div
        className="relative h-[111px] shrink-0 overflow-hidden rounded-t-2xl"
        style={{ backgroundImage: EVENT_HERO_GRADIENT_CSS }}
      >
        <div className="absolute right-2.5 top-3">
          <EventStatusBadge status={event.status} detail={detail} clubHub={clubHub} className={detail ? 'rounded-[8px] px-2 py-[3px] text-[12px] font-normal leading-4' : 'rounded-lg px-2 py-1 text-caption font-normal'} />
        </div>
      </div>
      <CardContent className="p-0">
        <div className={detail ? 'space-y-2 px-4 py-4' : 'px-4 pt-3'}>
          <p className={detail ? 'break-words text-base font-semibold leading-6 text-dark-900' : 'text-base font-bold leading-7 text-dark-900'}>{event.title}</p>
          {!detail && <p className="text-body-sm font-medium leading-6 text-[#605e64]">{event.club}</p>}
          <div className={detail ? 'flex flex-col gap-3 text-body-sm' : 'flex flex-col pb-2 text-caption'}>
            {(detail || event.locationName) && <p className={detail ? 'flex items-start gap-2 font-medium leading-5 text-[#605e64]' : 'flex items-start gap-2 font-medium leading-6 text-[#605e64]'}>
              <span className="shrink-0"><LocationOnIcon size={24} color={color} /></span>
              {detail ? <span className="min-w-0 max-w-[279px] break-words">{[event.club, event.locationName].filter(Boolean).join(' - ')}</span> : event.locationName}
            </p>}
            <p className="flex min-h-6 items-center gap-2 font-medium leading-6 text-[#605e64]">
              <CalendarTodayIcon size={24} color={color} />
              {event.dateLabel}
            </p>
            {detail && event.priceLabel && <p className="flex min-h-6 items-center gap-2 font-medium leading-5 text-[#605e64]">
              <MoneyIcon size={24} color={color} />
              {event.priceLabel}
            </p>}
          </div>
        </div>
        {!detail && <div className="flex items-center justify-between px-4 pb-2.5 pt-2 text-body-sm font-semibold text-primary-600">
          Ver detalles
          <ArrowForwardIcon size={24} color="#B4BA2F" />
        </div>}
      </CardContent>
    </Card>
  )
  return detail ? card : <Link to={href ?? `/app/events/${event.id}`} className="block">{card}</Link>
}
