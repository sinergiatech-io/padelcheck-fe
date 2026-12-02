import { useId, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import chevronDown from '@/assets/landing/chevron.svg'
import chevronUp from '@/assets/landing/chevron-up.svg'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { HOME_QUESTIONS_ID, ROUTES } from '@/lib/constants'
import './landing.css'

const benefits = [
  { number: '01', title: 'Torneos e inscripciones', description: 'Organizá tus torneos y gestioná las inscripciones de las parejas.' },
  { number: '02', title: 'Canchas y horarios', description: 'Coordiná los partidos, las canchas y los horarios.' },
  { number: '03', title: 'Fixtures y resultados', description: 'Publicá fixtures y resultados para que tus jugadores puedan consultarlos.' },
]

const plans = [
  { code: 'FREE', title: 'Para empezar.', description: 'Hasta 1 torneo activo · 24 parejas por torneo · 2 categorías · 1 usuario staff' },
  { code: 'PRO', title: 'Para clubes con mayor actividad.', description: 'Hasta 4 torneos activos · 120 parejas por torneo · 5 categorías · 5 usuarios staff' },
  { code: 'ELITE', title: 'Para mayor volumen y múltiples sedes.', description: 'Sin límites operativos · soporte prioritario' },
]

const questions = [
  { question: '¿Puedo empezar gratis?', answer: 'Sí. Podés empezar con FREE, dentro de sus límites. Consultá la comparación completa en Planes.' },
  { question: '¿Los planes son para clubes o jugadores?', answer: 'Los planes corresponden al club u organizador.' },
  { question: '¿Padel Check cobra las inscripciones al torneo?', answer: 'En esta primera etapa, el club gestiona ese cobro por fuera de la plataforma.' },
]

const sectionPadding = 'px-4 py-16 md:px-8'
const darkLinkFocus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500'

function ClubRegistrationLink() {
  return (
    <Button asChild className={`min-h-12 w-full whitespace-normal rounded-lg px-6 py-2.5 text-center leading-[21px] ${darkLinkFocus}`}>
      <a href={ROUTES.registerClub}>Empezar gratis con mi club</a>
    </Button>
  )
}

function HomeQuestion({ question, answer }: (typeof questions)[number]) {
  const id = useId()
  const [expanded, setExpanded] = useState(false)

  return (
    <li className="shadow-[inset_0_-1px_#929195]">
      <h3>
        <button
          type="button"
          id={`${id}-question`}
          aria-controls={`${id}-answer`}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="flex min-h-[72px] w-full items-center justify-between gap-4 py-[18px] text-left text-base font-semibold leading-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dark-900"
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

function ResponsiveLanding() {
  const questionsSection = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const section = questionsSection.current
    if (window.location.hash === `#${HOME_QUESTIONS_ID}` && section?.getClientRects().length) {
      section.scrollIntoView()
    }
  }, [])

  return (
    <div className="landing-responsive text-[#17141D] lg:hidden">
      <section className="landing-hero bg-dark-900 text-[#FEFEFE]">
        <div className="landing-hero-photo" aria-hidden="true" />
        <div className="flex flex-col gap-6 px-4 pb-8 pt-6 md:w-[47.916667%] md:pl-8 md:pt-14">
          <div className="space-y-4">
            <h1 className="break-words text-[42px] font-semibold leading-[48px]">Organizá tus torneos de pádel en un solo lugar.</h1>
            <p className="text-body text-[#F7F7F7]">Gestioná inscripciones, coordiná partidos y publicá fixtures y resultados para tus jugadores.</p>
          </div>
          <ClubRegistrationLink />
        </div>
      </section>

      <section className={`space-y-10 bg-[#FEFEFE] ${sectionPadding}`}>
        <h2 className="text-h2">Todo lo que necesitás para organizar tu torneo.</h2>
        <ul className="grid items-start gap-8 md:grid-cols-3 md:gap-6">
          {benefits.map(({ number, title, description }) => (
            <li key={number} className="space-y-4 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-[#DFDFDF] [&:not(:last-child)]:pb-8">
              <div aria-hidden="true" className="flex items-end justify-between gap-2">
                <span className="text-[44px] font-bold leading-[44px] text-[#B7BC33]">{number}</span>
                <span className="h-1 w-8 shrink-0 bg-primary-500" />
              </div>
              <h3 className="text-lg font-semibold leading-6">{title}</h3>
              <p className="text-body text-[#605E64]">{description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={`space-y-8 bg-[#0A080D] text-[#FEFEFE] ${sectionPadding}`}>
        <h2 className="text-h2">Un plan para cada etapa de tu club.</h2>
        <ul className="grid items-start gap-4 md:grid-cols-3">
          {plans.map(({ code, title, description }) => (
            <li key={code} className="space-y-3 rounded-xl border border-[#413F46] p-6">
              <h3 className="flex items-center justify-between gap-2 text-xs font-medium leading-4 text-primary-500">
                {code}
                <span aria-hidden="true" className="h-[3px] w-6 shrink-0 bg-primary-500" />
              </h3>
              <p className="text-lg font-semibold leading-6">{title}</p>
              <p className="text-body text-[#B6B5B7]">{description}</p>
            </li>
          ))}
        </ul>
        <a href={ROUTES.pricing} className={`inline-flex min-h-10 items-center rounded-lg px-6 text-sm font-semibold text-primary-500 hover:underline ${darkLinkFocus}`}>
          Comparar planes
        </a>
      </section>

      <section
        ref={questionsSection}
        id={HOME_QUESTIONS_ID}
        aria-labelledby="home-questions-heading"
        tabIndex={-1}
        className="space-y-8 bg-[#FCFCFC] px-4 py-16 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dark-900 md:px-16"
      >
        <h2 id="home-questions-heading" className="text-h2">Antes de empezar.</h2>
        <ul>
          {questions.map(({ question, answer }) => <HomeQuestion key={question} question={question} answer={answer} />)}
        </ul>
      </section>

      <section className={`flex flex-col items-start gap-6 bg-[#08060A] text-[#FEFEFE] ${sectionPadding}`}>
        <div aria-hidden="true" className="flex w-full gap-2">
          <span className="h-0.5 flex-1 bg-[#413F46]" />
          <span className="h-0.5 w-20 bg-primary-500" />
        </div>
        <h2 className="text-[32px] font-bold leading-[38px]">Empezá a organizar tu próximo torneo.</h2>
        <ClubRegistrationLink />
        <a href={ROUTES.registerPlayer} className={`inline-flex min-h-10 items-center self-center rounded-lg px-6 text-sm font-semibold hover:underline ${darkLinkFocus}`}>
          Soy jugador
        </a>
      </section>
    </div>
  )
}

export function LandingPage() {
  return (
    <>
      <ResponsiveLanding />
      <DesktopLanding />
    </>
  )
}
function DesktopLanding() {
  return (
    <div className="hidden w-full px-10 py-24 lg:block">
      <section className="mx-auto flex max-w-6xl flex-col items-center text-center">
        <h1 className="max-w-4xl text-display text-dark-900 md:text-[2.5rem] md:leading-[3rem]">
          Gestioná tus torneos de pádel en un solo lugar
        </h1>
        <p className="mt-4 max-w-3xl text-body text-dark-700">
          Padel Check es la plataforma para clubes que quieren organizar torneos, jugadores,
          parejas y partidos de forma simple y profesional.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Button size="lg" asChild>
            <Link to={ROUTES.register}>Crear cuenta gratis</Link>
          </Button>
          <Button size="lg" variant="secondary" asChild>
            <Link to={ROUTES.login}>Iniciar sesión</Link>
          </Button>
        </div>
      </section>
      <section className="mx-auto mt-16 max-w-6xl md:mt-24">
        <h2 className="text-center text-h2 text-dark-900">Beneficios</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-h4">Torneos organizados</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-body-sm text-dark-700">
                Creá categorías, fixtures y cargá resultados desde una sola pantalla.
              </CardDescription>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-h4">Jugadores y parejas</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-body-sm text-dark-700">
                Mantené el padrón de jugadores y armá parejas para cada torneo.
              </CardDescription>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-h4">Canchas y partidos</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-body-sm text-dark-700">
                Asigná canchas, horarios y seguí el estado de cada partido.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  )
}
