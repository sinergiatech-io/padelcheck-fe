import { Skeleton } from '@/components/ui/skeleton'
import { Link } from 'react-router-dom'
import { ChevronRight, CircleX } from 'lucide-react'
import { SearchFieldIcon } from '@/components/icons/SearchFieldIcon'
import { LocationOnIcon } from '@/components/icons/TournamentCardIcons'
import { Button } from '@/components/ui/button'
import { Input, InputGroup } from '@/components/ui/input'
import { accessError, eventDisplay, useEventZone, useNearbyEvents } from '../api/events.api'
import { EventCard } from '../components/EventCard'

export function EventsListPage() {
  const { account, profile, zone, search, setSearch } = useEventZone()
  const events = useNearbyEvents(account, zone, search)
  const permission = accessError(profile.error) ?? accessError(events.error)
  const loadingZone = !zone && profile.isLoading
  const loading = loadingZone || (!!zone && events.isLoading)
  const searching = !!zone && !loading && (events.typing || events.isFetching)
  const approximate = zone && zone.latitude == null

  return (
    <div className="-mt-4 mx-auto flex w-full max-w-[402px] flex-col gap-4 md:mt-0 md:max-w-3xl">
      <Link to="/app/events/location" className="-mx-4 flex h-[53px] items-center justify-between border-b border-divider bg-surface px-4">
        <div className="flex min-w-0 items-center gap-2 text-body-sm text-dark-900">
          <LocationOnIcon size={20} color="#C9CF38" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{zone?.localityName ?? 'Elegí tu ubicación'}</span>
            {approximate && <span className="block text-caption text-dark-700">Cercanía aproximada</span>}
          </span>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-dark-700" aria-hidden />
      </Link>
      <InputGroup left={<SearchFieldIcon size={24} color="#605E64" />}>
        <Input
          className="h-10 min-h-0 rounded-2xl border border-[#b6b5b7] bg-[#fefefe] py-2 pl-12 text-body-sm text-dark-900 shadow-none placeholder:text-[#605e64] focus-visible:ring-primary-500/40"
          placeholder="Buscar..."
          aria-label="Buscar eventos"
          maxLength={100}
          value={search}
          onChange={event => setSearch(event.target.value)}
          disabled={!zone || !!permission}
        />
      </InputGroup>
      {permission ? <p role="alert" className="rounded-2xl bg-surface p-4 text-sm">{permission}</p> : (
        <div className="grid gap-4" aria-busy={loading || searching}>
          {loading && <Skeleton role="status" aria-label="Cargando eventos" className="grid gap-4">
            <div className="h-[275px] rounded-2xl bg-[#ddd]" />
            <div className="h-[275px] rounded-2xl bg-[#ddd]" />
          </Skeleton>}
          {searching && <div role="status" aria-label="Buscando eventos" className="mx-auto my-4 size-12 rounded-full border-[3px] border-white border-r-[#b6b5b7] border-t-[#b6b5b7] motion-safe:animate-spin" />}
          {!zone && !loadingZone && (
            <div className="rounded-2xl border border-divider bg-surface p-4 text-sm">
              {profile.isError ? (
                <><p role="alert">No pudimos cargar la ubicación de tu perfil.</p>
                  <Button variant="ghost" onClick={() => void profile.refetch()}>Reintentar</Button></>
              ) : <p>Elegí una ubicación para ver eventos cercanos.</p>}
              <Button variant="link" asChild><Link to="/app/events/location">Elegir ubicación</Link></Button>
            </div>
          )}
          {zone && events.isError && (
            <div role="alert" className="rounded-2xl border border-divider bg-surface p-4 text-sm">
              No pudimos cargar los eventos.
              <Button variant="ghost" onClick={() => void events.refresh()}>Reintentar</Button>
            </div>
          )}
          {events.data?.map(event => <EventCard key={event.id} event={eventDisplay(event)} />)}
          {zone && !searching && events.isSuccess && !events.data?.length && (
            <div className="flex min-h-[74px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-[#ddd] bg-surface p-1 text-center text-[#605e64]">
              <CircleX className="mb-1 size-5" aria-hidden />
              <p className="text-sm font-medium">{search.trim() ? 'No se encontraron eventos' : 'Esperando eventos'}</p>
              <p className="text-xs text-[#929195]">{search.trim() ? 'Intentá con otro nombre' : 'Aún no hay eventos en esta zona'}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
