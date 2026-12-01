import { pairNames, standingsColumns, standingValues } from '@/features/club/events/match-fixture'
import type { QualifierZone } from '../api/category-qualifier.api'

type StandingRow = QualifierZone['standings'][number]

function StandingsHeaderRow() {
  return (
    <div role="row" className="flex w-full flex-row items-center bg-[#fafaeb] py-2.5">
      <div role="columnheader" className="min-w-0 flex-1 px-4">
        <p className="text-body-sm font-semibold text-primary-600">Pareja</p>
      </div>
      {standingsColumns.map(column => (
        <div role="columnheader" key={column} className="flex w-[9%] max-w-[33px] shrink-0 items-center justify-center">
          <p className="text-body-sm font-semibold text-primary-600">{column}</p>
        </div>
      ))}
    </div>
  )
}

function StandingsDataRow({ row }: { row: StandingRow }) {
  const names = pairNames(row.pair)
  return (
    <div
      role="row"
      className="flex w-full flex-row items-center border-b border-[#e7e7e8] last:border-b-0"
    >
      <div role="rowheader" className="flex min-h-[75px] min-w-0 flex-1 flex-col justify-center pl-4 pr-1 py-2.5">
        {names.map((name, index) => (
          <p key={index} className="break-words text-caption font-medium leading-4 text-dark-900">{name}</p>
        ))}
      </div>
      {standingValues(row.standing).map((value, index) => (
        <div
          role="cell"
          key={standingsColumns[index]}
          className="flex w-[9%] max-w-[33px] shrink-0 items-center justify-center"
        >
          <p className="text-body-sm text-dark-900">{value}</p>
        </div>
      ))}
    </div>
  )
}

export function QualifierStandingsTable({ rows }: { rows: StandingRow[] }) {
  return (
    <div role="table" aria-label="Tabla de posiciones" className="w-full bg-surface">
      <StandingsHeaderRow />
      {rows.map(row => (
        <StandingsDataRow key={row.pair.id} row={row} />
      ))}
    </div>
  )
}
