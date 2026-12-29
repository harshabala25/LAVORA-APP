import { AREAS, type AreaId } from '../areas'

/** Where each number sits on the drawing, and what its line points to. */
const MARKERS: Record<AreaId, { x: number; y: number; to?: [number, number] }> = {
  exterior: { x: 228, y: 95 },
  interior: { x: 176, y: 61 },
  engine_bay: { x: 52, y: 52, to: [60, 80] },
  fluids: { x: 88, y: 44, to: [94, 75] },
  tires: { x: 305, y: 145 },
  brakes: { x: 95, y: 120 },
  underbody: { x: 200, y: 130 },
  dashboard: { x: 124, y: 30, to: [136, 66] },
}

/** A car outline with the eight photo areas. Pass an area to point out only that one. */
export function CarDiagram({ current }: { current?: AreaId }) {
  return (
    <svg viewBox="0 12 400 150" aria-hidden="true" className="w-full">
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M8 145H392" className="text-line" />
        <path
          className="fill-surface"
          d="M34 118Q26 117 26 108V99Q26 88 39 85L113 72L150 45Q157 40 167 40H233Q248 40 260 46L305 70L360 76Q374 78 375 90L376 110Q376 118 367 118H335A30 30 0 0 0 275 118H125A30 30 0 0 0 65 118Z"
        />
        <path d="M126 72L155 50H196V72ZM203 72V50H232Q244 50 254 55L286 72Z" />
        <path d="M199 72V114M124 74Q120 96 128 114M280 74L270 100" className="text-line" />
        <path d="M27 96L50 90L46 99L27 102M375 90H358L362 99H376" />
        <path d="M182 82H194M262 82H274" />
        <circle cx="95" cy="120" r="25" className="fill-surface" />
        <circle cx="305" cy="120" r="25" className="fill-surface" />
        <circle cx="95" cy="120" r="15" />
        <circle cx="305" cy="120" r="15" />
      </g>
      {AREAS.map(({ id }, index) => {
        if (current && current !== id) return null
        const { x, y, to } = MARKERS[id]
        return (
          <g key={id} className="text-accent">
            {to && (
              <>
                <path d={`M${x} ${y}L${to[0]} ${to[1]}`} stroke="currentColor" strokeWidth="2" />
                <circle cx={to[0]} cy={to[1]} r="3" fill="currentColor" />
              </>
            )}
            <circle cx={x} cy={y} r="11" fill="currentColor" />
            <text
              x={x}
              y={y + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              className="fill-surface"
            >
              {index + 1}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
