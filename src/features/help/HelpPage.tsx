import { CircleHelp, MapPin, Mail, MessageSquareWarning } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { version } from '../../../package.json'
import { clubPublicPath } from '@/features/public-tournaments/api'
import { address, diagnostic, hint, questions, topics, useClubs, useReport } from './support'
import { NativeSelect } from '@/components/ui/native-select'

const icons = new Map([
  ['Preguntas frecuentes', CircleHelp], ['Contactar al club', MapPin],
  ['Contactar a PadelCheck', Mail], ['Reportar un problema', MessageSquareWarning],
])
function SectionIcon({ title }: { title: string }) {
  const Icon = icons.get(title)
  return Icon ? <span className="mr-3 rounded-full bg-[#eef0c1] p-2"><Icon size={18} aria-hidden /></span> : null
}

function Clubs() {
  const { search, setSearch, status, rows, global } = useClubs()
  return <div className="grid gap-3">
    <p>Para cambios, resultados o pagos de inscripción, buscá el torneo y abrí el contacto de su organizador.</p>
    <Input maxLength={100} aria-label="Nombre del torneo" placeholder="Nombre del torneo" value={search} onChange={e => setSearch(e.target.value)} />
    <p role="status">{status}</p>
    {rows.map(event => <Link key={event.id} className="rounded-lg border p-3 underline" to={clubPublicPath(event.club.id)}>
      {event.title} · {event.club.name}
    </Link>)}
    {global.isError ? <Button onClick={() => void global.refetch()}>Reintentar</Button> :
      global.hasNextPage && <Button disabled={global.isFetching} onClick={() => void global.fetchNextPage()}>Ver más</Button>}
    <p>Si el club no publicó sus datos, escribinos con el nombre del torneo.</p>
  </div>
}

export function HelpPage({ failure = false }: { failure?: boolean }) {
  const navigate = useNavigate()
  return <HelpContent failure={failure} back={() => window.history.state?.idx ? navigate(-1) : navigate('/', { replace: true })} />
}

export function HelpContent({ failure, back, dismissible }: { failure: boolean; back: () => void; dismissible?: boolean }) {
  const [details] = useState(() => failure ? diagnostic(version, window.matchMedia('(pointer: coarse)').matches ? 'Web tactil' : 'Web escritorio', location.pathname) : '')
  const [section, setSection] = useState(failure ? 'Reportar un problema' : '')
  const report = useReport(details)
  const [files, setFiles] = useState<File[]>([])
  const contact = <a className="break-all font-medium underline" href={'mailto:' + address}>{address}</a>
  return <main className={'bg-[#f6f6f6] px-5 py-6 text-[#120f18]' + (dismissible ? '' : ' min-h-dvh')}>
    <div className="mx-auto grid max-w-xl gap-5">
      <button className="justify-self-start py-2 font-medium" onClick={back}>← {failure && !dismissible ? 'Reintentar' : 'Volver'}</button>
      <h1 className="text-2xl font-bold">Ayuda y soporte</h1>
      {failure && <p role="alert">Algo salió mal. Podés reintentar o contarnos qué pasó.</p>}
      {(failure ? ['Reportar un problema'] : ['Preguntas frecuentes', 'Contactar al club', 'Contactar a PadelCheck', 'Reportar un problema']).map(title =>
        <section className="rounded-xl bg-white" key={title}>
          <button aria-expanded={section === title} className="flex w-full items-center justify-between px-5 py-4 text-left font-semibold" onClick={() => setSection(section === title ? '' : title)}>
            <SectionIcon title={title} /><span className="flex-1">{title}</span><span aria-hidden>{section === title ? '−' : '+'}</span>
          </button>
          {section === title && <div className="grid gap-4 px-5 pb-5 text-sm leading-6">
            {title === 'Preguntas frecuentes' && questions.map(([topic, question, answer]) =>
              <details key={topic}><summary className="cursor-pointer font-medium">{topic} · {question}</summary><p className="pt-2">{answer}</p></details>)}
            {title === 'Contactar al club' && <Clubs />}
            {title === 'Contactar a PadelCheck' && <><p>Consultas técnicas, administrativas o de privacidad</p>{contact}</>}
            {title === 'Reportar un problema' && (report.sent ? <p role="status">Enviamos tu reporte a PadelCheck. Te responderemos por correo.</p> :
              <form onSubmit={e => {
                e.preventDefault()
                const data = new FormData()
                files.forEach(file => data.append('screenshots', file, file.type === 'image/png' ? 'captura.png' : 'captura.jpg'))
                void report.submit(data)
              }}>
                <fieldset disabled={report.busy} className="grid min-w-0 gap-4">
                  <label>Categoría<NativeSelect className="block h-12 w-full rounded-lg border bg-white px-3" value={report.category} onChange={e => report.setCategory(e.target.value)}>
                    <option value="">Elegí una opción</option>{topics.map(topic => <option key={topic}>{topic}</option>)}
                  </NativeSelect></label>
                  <label>Correo de respuesta<Input type="email" maxLength={254} value={report.email} onChange={e => report.setEmail(e.target.value)} /></label>
                  <label>¿Qué pasó?<textarea rows={5} maxLength={2000} className="block w-full rounded-lg border p-3" value={report.description} onChange={e => report.setDescription(e.target.value)} /></label>
                  <p>{hint}</p>
                  <label className="cursor-pointer rounded-lg border p-3 text-center font-medium focus-within:ring-2">Adjuntar capturas (opcional)
                    <input className="sr-only" type="file" multiple accept="image/jpeg,image/png" onChange={e => {
                      const next = [...files, ...Array.from(e.target.files ?? [])]
                      e.target.value = ''
                      if (next.length > 2 || next.some(file => !['image/png','image/jpeg'].includes(file.type) || !file.size || file.size > 3145728)) return report.setError(hint)
                      report.setError('')
                      setFiles(next)
                    }} />
                  </label>
                  {files.map((file, i) => <button className="break-all underline" key={i} type="button" onClick={() => setFiles(files.filter((_, n) => n !== i))}>Quitar {file.name}</button>)}
                  {details && <p className="break-words">Datos que enviaremos · {details}</p>}
                  {report.error && <p role="alert">{report.error} {contact}</p>}
                  <Button type="submit">{report.busy ? 'Enviando…' : 'Enviar reporte'}</Button>
                </fieldset>
              </form>)}
          </div>}
        </section>)}
    </div>
  </main>
}
