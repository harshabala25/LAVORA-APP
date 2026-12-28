import type { Diagnosis } from '../api'
import { AREAS, type AreaId } from '../areas'
import { ratingText } from '../ratings'

type Props = {
  results: Partial<Record<AreaId, Diagnosis>>
  onOpen: (index: number) => void
}

export function ChecklistSummary({ results, onOpen }: Props) {
  return (
    <>
      <p className="text-lg">Tap an area to scan it or see its result.</p>
      <ul className="space-y-3">
        {AREAS.map(({ id, name }, index) => {
          const result = results[id]
          return (
            <li key={id}>
              <button
                type="button"
                onClick={() => onOpen(index)}
                className="w-full rounded-xl border-2 border-slate-900 p-4 text-left text-lg"
              >
                <span className="block font-bold">{name}</span>
                <span>{result ? ratingText(result) : 'Not scanned'}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </>
  )
}
