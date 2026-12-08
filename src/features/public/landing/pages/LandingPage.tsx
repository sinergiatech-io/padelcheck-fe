import { useEffect, useId, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import chevronDown from '@/assets/landing/chevron.svg'
import chevronUp from '@/assets/landing/chevron-up.svg'
import registrations from '@/assets/landing/tournament-registrations.webp'
import standings from '@/assets/landing/tournament-standings.webp'
import mobileStandings from '@/assets/landing/tournament-standings-mobile.webp'
import bracket from '@/assets/landing/tournament-bracket.webp'
import result from '@/assets/landing/tournament-result.webp'
import { Button } from '@/components/ui/button'
import { HOME_QUESTIONS_ID, ROUTES } from '@/lib/constants'
import { OFFER_CODES } from '@/features/public/pricing/pricing-model'
import './landing.css'

const planRows = [
  ['Torneos activos', '1', '4', 'Sin límite'],
  ['Parejas confirmadas', '24', '120', 'Sin límite'],
  ['Categorías por torneo', '2', '5', 'Sin límite'],
  ['Usuarios staff', '1', '5', 'Sin límite'],
  ['Soporte prioritario', 'No incluido', 'No incluido', 'Incluido'],
]

const questions = [
  { question: '¿Puedo empezar gratis?', answer: 'Sí. Podés empezar con FREE, dentro de sus límites. Consultá la comparación completa en Planes.' },
  { question: '¿Los planes son para clubes o jugadores?', answer: 'Los planes corresponden al club u organizador.' },
  { question: '¿Padel Check cobra las inscripciones al torneo?', answer: 'En esta primera etapa, el club gestiona ese cobro por fuera de la plataforma.' },
]

function ClubRegistrationLink() {
  return (
    <Button asChild className="landing-club-cta min-h-12 whitespace-normal rounded-lg px-6 py-2.5 text-center leading-[21px]">
      <Link to={ROUTES.registerClub}>Empezar gratis con mi club</Link>
    </Button>
  )
}

function HomeQuestion({ question, answer }: (typeof questions)[number]) {
  const id = useId()
  const [expanded, setExpanded] = useState(false)

  return (
    <li className="landing-question">
      <h3>
        <button
          type="button"
          id={`${id}-question`}
          aria-controls={`${id}-answer`}
          aria-expanded={expanded}
          onClick={() => setExpanded(current => !current)}
          className="flex min-h-[72px] w-full items-center justify-between gap-4 py-5 text-left text-base font-semibold"
        >
          {question}
          <img src={expanded ? chevronUp : chevronDown} alt="" width="20" height="20" className="shrink-0" />
        </button>
      </h3>
      <div id={`${id}-answer`} role="region" aria-labelledby={`${id}-question`} hidden={!expanded}>
        <p className="pb-4 text-body text-[#605E64]">{answer}</p>
      </div>
    </li>
  )
}

function TournamentScenes() {
  return (
    <section className="landing-scenes" aria-labelledby="landing-scenes-title">
      <div className="public-site-container">
        <h2 id="landing-scenes-title">Del armado del torneo al resultado final.</h2>
        <p className="landing-event-caption">Copa Padel Check · Caballeros 5ta</p>
        <article className="landing-scene landing-preparation">
          <div className="landing-scene-copy">
            <p className="landing-scene-label">Preparación</p>
            <h3>Gestioná las inscripciones</h3>
            <p>Reuní las parejas por categoría y revisá quiénes van a jugar antes de cerrar la inscripción.</p>
          </div>
          <img className="landing-crop landing-crop-registrations" src={registrations} width={740} height={346} loading="lazy" decoding="async" alt="Pareja número uno de Caballeros 5ta: Julián Ríos y Tomás Luna." />
        </article>
        <article className="landing-competition">
          <div className="landing-scene-copy">
            <p className="landing-scene-label">Competencia</p>
            <h3>Armá zonas y cruces en una sola acción.</h3>
            <p>Cerrá las inscripciones y elegí Generar torneo. Padel Check arma las zonas, los partidos y el cuadro eliminatorio.</p>
          </div>
          <figure className="landing-standings">
            <picture>
              <source media="(width < 768px)" srcSet={mobileStandings} />
              <img className="landing-crop landing-crop-standings" src={standings} width={740} height={634} loading="lazy" decoding="async" alt="Manuel Paz y Pablo Ruiz lideran la Zona A con dos partidos ganados, cuatro sets a favor y ninguno en contra." />
            </picture>
            <figcaption>Clasificatoria de zona</figcaption>
          </figure>
          <figure className="landing-bracket">
            <img className="landing-crop landing-crop-bracket" src={bracket} width={754} height={884} loading="lazy" decoding="async" alt="Cuartos de final en Cancha 1. Las parejas de Manuel Paz y Lucas Arias ganaron sus partidos 6–4 y 7–5." />
            <figcaption>Cuartos de final · recorte</figcaption>
          </figure>
        </article>
        <article className="landing-scene landing-results">
          <div className="landing-scene-copy">
            <p className="landing-scene-label">Resultados</p>
            <h3>Compartí los resultados</h3>
            <p>Cargá el resultado y dejá que las parejas consulten sus marcadores por set en el torneo público.</p>
          </div>
          <img className="landing-crop landing-crop-results" src={result} width={596} height={464} loading="lazy" decoding="async" alt="Manuel Paz y Pablo Ruiz ganaron 6–4 y 7–5 a Marcos Blanco y Gonzalo Rosales. Zona A, 5 de diciembre, 8 h, Cancha 1." />
        </article>
      </div>
    </section>
  )
}

function PlanMatrix() {
  return (
    <section className="landing-plans" aria-labelledby="landing-plans-title">
      <div className="public-site-container">
        <h2 id="landing-plans-title">Un plan para cada etapa de tu club.</h2>
        <p id="landing-plans-note">Los límites de parejas y categorías son por torneo.</p>
        <table aria-labelledby="landing-plans-title" aria-describedby="landing-plans-note">
          <colgroup><col className="landing-plan-features" /><col span={3} /></colgroup>
          <thead>
            <tr>
              <td />
              {OFFER_CODES.map(code => <th key={code} scope="col">{code}</th>)}
            </tr>
          </thead>
          <tbody>
            {planRows.map(([feature, ...values]) => (
              <tr key={feature}>
                <th scope="row">{feature}</th>
                {values.map((value, index) => (
                  <td key={OFFER_CODES[index]} className={value === 'No incluido' ? 'landing-plan-excluded' : undefined}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <Link className="landing-compare" to={ROUTES.pricing}>Comparar planes</Link>
      </div>
    </section>
  )
}

export function LandingPage() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash === `#${HOME_QUESTIONS_ID}`) {
      const questionsSection = document.getElementById(HOME_QUESTIONS_ID)
      questionsSection?.focus({ preventScroll: true })
      questionsSection?.scrollIntoView()
    }
  }, [hash])

  return (
    <div className="landing-page">
      <section className="landing-hero" aria-labelledby="landing-hero-title">
        <div className="landing-hero-photo" aria-hidden="true" />
        <div className="public-site-container landing-hero-content">
          <div>
            <h1 id="landing-hero-title">Organizá tus torneos de pádel en un solo lugar.</h1>
            <p>Gestioná inscripciones, coordiná partidos y publicá fixtures y resultados para tus jugadores.</p>
            <ClubRegistrationLink />
          </div>
        </div>
      </section>

      <TournamentScenes />
      <PlanMatrix />

      <section id={HOME_QUESTIONS_ID} className="landing-faq" aria-labelledby="home-questions-heading" tabIndex={-1}>
        <div className="public-site-container landing-faq-content">
          <h2 id="home-questions-heading">Antes de empezar.</h2>
          <div>
            <ul>{questions.map(question => <HomeQuestion key={question.question} {...question} />)}</ul>
            <button type="button" className="landing-all-questions" disabled>Ver todas las preguntas</button>
          </div>
        </div>
      </section>

      <section className="landing-close" aria-labelledby="landing-close-title">
        <div className="public-site-container">
          <div className="landing-court-line" aria-hidden="true" />
          <div className="landing-close-content">
            <h2 id="landing-close-title">Empezá a organizar tu próximo torneo.</h2>
            <div className="landing-close-actions">
              <ClubRegistrationLink />
              <Link className="landing-player-cta" to={ROUTES.registerPlayer}>Soy jugador</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
