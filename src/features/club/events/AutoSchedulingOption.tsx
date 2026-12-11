import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { calendarCheckFailed, calendarChecking, schedulingOptions, type CalendarCheck } from './tournament-generation'

const auto = schedulingOptions[0]
const card = 'flex min-h-24 items-center gap-3 rounded-xl border px-[15px] py-3'

function Hint({ muted }: { muted?: boolean }) {
  return <span className={'mt-0.5 block text-sm font-medium leading-5 ' + (muted ? 'text-[#8a888e]' : 'text-[#605e64]')}>{auto.hint}</span>
}

function Warning() {
  return <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="mt-px shrink-0">
    <path d="M8 1.8 14.8 13.6H1.2L8 1.8Z" stroke="#a61414" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M8 6v3.4" stroke="#a61414" strokeWidth="1.4" strokeLinecap="round" /><circle cx="8" cy="11.6" r=".8" fill="#a61414" />
  </svg>
}

function Retry() {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M13.5 8A5.5 5.5 0 1 1 11.9 4.1" stroke="#120f18" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M12.2 1.6v2.8H9.4" stroke="#120f18" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

/**
 * «Programación automática» while the club calendar is checked: selectable only when the calendar is complete.
 * The other states render outside a <label> so «Reintentar» is not nested in the radio's label.
 */
export function AutoSchedulingOption({ check, checked, select, retry, incompleteNote }: {
  check: CalendarCheck; checked: boolean; select: () => void; retry: () => void; incompleteNote: string
}) {
  if (check === 'complete') {
    return <label className={card + ' cursor-pointer border-[#929195] has-[:checked]:border-[#838815] has-[:checked]:bg-[#f8f8e9] has-[:checked]:ring-1 has-[:checked]:ring-inset has-[:checked]:ring-[#838815]'}>
      <span className="flex-1">
        <span className="block text-base font-semibold leading-6">{auto.title}</span>
        <Hint />
      </span>
      <input type="radio" name="schedulingMode" value="AUTO" className="size-5 shrink-0 accent-[#838815]" checked={checked} onChange={select} />
    </label>
  }
  if (check === 'checking') {
    return <div className={card + ' border-[#c4c3c6] bg-[#fafafa]'} aria-busy="true" data-calendar-check="checking">
      <span className="flex-1">
        <span className="block text-base font-semibold leading-6">{auto.title}</span>
        <span role="status" className="mt-1 flex items-center gap-2 text-sm font-medium leading-5 text-[#605e64]">
          <LoadingSpinner className="size-[18px] shrink-0 p-[2.5px]" />{calendarChecking}
        </span>
      </span>
      <span className="size-5 shrink-0" aria-hidden="true" />
    </div>
  }
  const failed = check === 'error'
  return <div className={card + ' border-[#dedee0] ' + (failed ? 'bg-[#fafafa]' : 'bg-[#f7f7f8]')} data-calendar-check={check}>
    <span className="min-w-0 flex-1">
      <span className="block text-base font-semibold leading-6 text-[#8a888e]">{auto.title}</span>
      {!failed && <Hint muted />}
      <span role="alert" className={'mt-2 flex gap-1.5 rounded-lg border border-[#ff9090] bg-[#fde9eb] px-2.5 py-1.5 text-xs leading-4 text-[#a61414]'
        + (failed ? ' items-center justify-between' : '')}>
        <span className="flex gap-1.5"><Warning /><span>{failed ? calendarCheckFailed : incompleteNote}</span></span>
        {failed && <button type="button" onClick={retry}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#929195] bg-[#fefefe] px-2 text-xs font-semibold text-[#120f18]">
          <Retry />Reintentar</button>}
      </span>
    </span>
    <input type="radio" name="schedulingMode" value="AUTO" disabled aria-label={auto.title} className="size-5 shrink-0" checked={false} readOnly />
  </div>
}
