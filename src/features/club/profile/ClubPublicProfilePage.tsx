import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ArrowBackIcon } from '@/components/icons/NavigationIcons'
import { useAuth } from '@/context/AuthContext'
import { AppBottomNav } from '@/features/app/layout/components/AppBottomNav'
import { publicApiClient } from '@/lib/api-client'
import { API_BASE } from '@/lib/constants'
import { ClubBottomNav } from '../category-policy/ClubBottomNav'
import { absoluteMedia, framedMediaStyle, parsePublic, type ClubPublicProfile } from './club-profile-model'
import { ClubTournamentGroups } from '@/features/public-tournaments/PublicTournamentsPage'
import infoIcon from '@/assets/venues/info.svg'

function whatsappHref(phone: string) {
  const digits = phone.replace(/\D/g, '')
  return digits ? `https://wa.me/${digits}` : null
}

export function ClubPublicProfilePage({ preview = false }: { preview?: boolean }) {
  const { clubId: routeClubId } = useParams()
  const { user, destination } = useAuth()
  const playerNav = !preview && Boolean(user && destination?.kind === 'player')
  const navigate = useNavigate()
  const context = destination?.kind === 'club'
    ? user?.accessContexts?.find(c => c.activity === 'CLUB' && c.clubId === destination.clubId) : null
  const clubId = preview ? context?.clubId ?? null : routeClubId ?? null
  const [profile, setProfile] = useState<ClubPublicProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    if (!clubId) return
    setLoading(true)
    setError(false)
    try {
      const value = await publicApiClient.get<unknown>(`/clubs/${encodeURIComponent(clubId)}/public`, { timeoutMs: 15000 })
      setProfile(parsePublic(value))
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [clubId])

  useEffect(() => { void load() }, [load])

  const back = () => preview ? navigate('/club/settings/info') : window.history.state?.idx > 0 ? navigate(-1) : navigate('/tournaments', { replace: true })
  const cover = absoluteMedia(profile?.coverPhotoUrl, API_BASE)
  const logo = absoluteMedia(profile?.logoUrl, API_BASE)
  const hasContact = Boolean(profile?.contactPhone || profile?.contactEmail)
  const hasSocial = Boolean(profile?.instagramUrl || profile?.facebookUrl)
  const wa = profile?.contactPhone ? whatsappHref(profile.contactPhone) : null
  const locationLabel = [...new Set([profile?.city, profile?.countryDivision].filter(Boolean))].join(', ')

  return (
    <div className="flex h-dvh flex-col bg-[#f7f7f7] text-[#120f18]">
      <header className="flex h-14 shrink-0 items-center bg-[#100e16] px-4 text-white">
        <button type="button" aria-label="Volver" className="flex size-11 items-center justify-center" onClick={back}><ArrowBackIcon /></button>
        <h1 className="text-xl font-bold">{preview ? 'Vista previa del club' : 'Perfil del club'}</h1>
      </header>
      <main className={`min-h-0 flex-1 overflow-y-auto ${preview ? 'pb-20' : playerNav ? 'pb-16 md:pb-0' : ''}`}>
        <div className="mx-auto max-w-xl px-4 py-5">
          {preview && <div role="status" className="mb-6 flex min-h-[78px] items-center gap-3 rounded-lg border border-[#c2d8fc] bg-[#ebf3fe] p-3">
            <img src={infoIcon} alt="" className="h-6 w-6 shrink-0" />
            <div><p className="text-sm font-semibold">Vista previa</p><p className="text-xs text-[#605e64]">Mostramos los datos guardados.</p></div>
          </div>}
          {loading ? <p role="status">Cargando perfil…</p>
            : error ? <div className="space-y-3"><p role="alert">No pudimos cargar el perfil.</p><Button onClick={() => void load()}>Reintentar</Button></div>
              : profile && (
                <div className="flex flex-col gap-6">
                  <section className="overflow-hidden rounded-xl bg-white shadow-sm">
                    {cover ? (
                      <div className="aspect-[370/184] w-full overflow-hidden bg-[#e7e7e8]">
                        <img src={cover} alt="" className="h-full w-full" style={framedMediaStyle(profile.coverFraming, 'cover')} />
                      </div>
                    ) : null}
                    <div className="flex items-center gap-3 p-4">
                      {logo ? (
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#100e16]">
                          <img src={logo} alt="" style={framedMediaStyle(profile.logoFraming, 'contain')} />
                        </div>
                      ) : null}
                      <div className="min-w-0">
                        <h2 className="truncate text-xl font-bold leading-7">{profile.name}</h2>
                        {locationLabel && (
                          <p className="text-sm text-[#605e64]">{locationLabel}</p>
                        )}
                      </div>
                    </div>
                  </section>

                  {!preview && clubId && <Button asChild className="my-2 h-11 rounded-lg">
                    <Link to={'/clubs/' + encodeURIComponent(clubId) + '/ranking'} state={{ fromClub: true }}>Ver ranking</Link>
                  </Button>}

                  {profile.status === 'INACTIVE' && (
                    <div role="status" className="rounded-lg border border-[#f6de8d] bg-[#fff8e1] p-3 text-sm">
                      Este club está inactivo. No admite nuevas inscripciones.
                    </div>
                  )}

                  {profile.description ? (
                    <section className="flex flex-col gap-2">
                      <h3 className="text-base font-semibold">Sobre el club</h3>
                      <p className="text-sm leading-6 text-[#413f46]">{profile.description}</p>
                    </section>
                  ) : null}

                  {hasContact ? (
                    <section className="flex flex-col gap-2">
                      <h3 className="text-base font-semibold">Contacto</h3>
                      <div className="flex flex-col gap-2">
                        {profile.contactPhone ? (
                          wa ? (
                            <a
                              href={wa}
                              target="_blank"
                              rel="noreferrer"
                              className="flex min-h-12 items-center rounded-lg bg-[#e7e7e8] px-4 text-sm font-medium text-[#120f18]"
                            >
                              WhatsApp · {profile.contactPhone}
                            </a>
                          ) : (
                            <div className="flex min-h-12 items-center rounded-lg bg-[#e7e7e8] px-4 text-sm font-medium">
                              {profile.contactPhone}
                            </div>
                          )
                        ) : null}
                        {profile.contactEmail ? (
                          <a
                            href={`mailto:${profile.contactEmail}`}
                            className="flex min-h-12 items-center rounded-lg bg-[#e7e7e8] px-4 text-sm font-medium text-[#120f18]"
                          >
                            {profile.contactEmail}
                          </a>
                        ) : null}
                      </div>
                    </section>
                  ) : null}

                  <section className="grid gap-4">
                    <h2 className="text-xl font-bold">Torneos</h2>
                    {profile.tournaments.length ? <ClubTournamentGroups rows={profile.tournaments} /> :
                      <p className="text-sm text-[#605e64]">Este club todavía no tiene torneos públicos.</p>}
                  </section>
                  {hasSocial ? (
                    <section className="flex flex-col gap-2">
                      <h3 className="text-base font-semibold">Redes sociales</h3>
                      <div className="flex flex-wrap gap-4">
                        {profile.instagramUrl ? (
                          <a className="text-sm font-medium text-[#120f18]" href={profile.instagramUrl} target="_blank" rel="noreferrer">Instagram</a>
                        ) : null}
                        {profile.facebookUrl ? (
                          <a className="text-sm font-medium text-[#120f18]" href={profile.facebookUrl} target="_blank" rel="noreferrer">Facebook</a>
                        ) : null}
                      </div>
                    </section>
                  ) : null}
                </div>
              )}
        </div>
      </main>
      {preview ? (
        <ClubBottomNav onDashboard={() => navigate('/app')} onClub={() => navigate('/club/settings')} />
      ) : null}
      {playerNav && <AppBottomNav eventsActive />}
    </div>
  )
}
