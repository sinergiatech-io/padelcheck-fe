import { CircleX, Clock } from 'lucide-react'

type Tone = 'info' | 'warning' | 'closed' | 'error'
const colors: Record<Tone, string> = {
  info: 'border-[#bdd5ff] bg-[#eaf2fe] text-[#387cf6]',
  warning: 'border-[#ffd99b] bg-[#fdf5e7] text-[#df900a]',
  closed: 'border-[#e7e7e8] bg-[#f7f7f7] text-[#605e64]',
  error: 'border-[#ffbfc0] bg-[#fdecec] text-[#d93e3e]',
}

export function RegistrationNotice({ tone, title, detail }: { tone: Tone; title: string; detail: string }) {
  const Icon = tone === 'info' ? Clock : CircleX
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={'flex items-center gap-4 rounded-lg border p-3 ' + colors[tone]}>
      <Icon size={16} className="shrink-0" aria-hidden />
      <div>
        <p className="text-body-sm font-semibold text-dark-900">{title}</p>
        <p className="text-caption text-dark-700">{detail}</p>
      </div>
    </div>
  )
}
