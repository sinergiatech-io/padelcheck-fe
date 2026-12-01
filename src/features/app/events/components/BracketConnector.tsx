import { BRACKET_CARD_WIDTH, BRACKET_COLUMN_WIDTH } from './bracket-layout.constants'

export function BracketConnector({ paths, width, height, left }: {
  paths: string[]
  width: number
  height: number
  left: number
}) {
  return (
    <svg aria-hidden width={width} height={height} className="pointer-events-none absolute top-0" style={{ left }}
      viewBox={`0 0 ${BRACKET_COLUMN_WIDTH - BRACKET_CARD_WIDTH} ${height}`} preserveAspectRatio="none" fill="none">
      {paths.map(path => <path key={path} d={path} stroke="#676767" />)}
    </svg>
  )
}
