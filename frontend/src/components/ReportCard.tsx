import { AREAS } from '../areas'
import type { Car } from '../car'
import { formatRange } from '../money'
import { ratingText } from '../ratings'
import { getVerdict, totalCost, type Results, type Verdict } from '../verdict'

type Props = { car: Car; results: Results; onOpen: (index: number) => void }

const VERDICTS: Record<Verdict, { label: string; color: string }> = {
  buy: { label: 'Buy', color: 'bg-green-800' },
  negotiate: { label: 'Negotiate', color: 'bg-amber-800' },
  walk_away: { label: 'Walk Away', color: 'bg-red-800' },
  incomplete: { label: 'Incomplete', color: 'bg-slate-700' },
}

export function ReportCard({ car, results, onOpen }: Props) {
  const { verdict, reason } = getVerdict(results, car.asking_price)
  const { low, high, estimates } = totalCost(results)
  const unfinished = AREAS.filter(
    ({ id }) => !results[id] || results[id].urgency === 'unknown',
  ).length
  const missingEstimates = AREAS.filter(({ id }) => {
    const result = results[id]
    return result && result.urgency !== 'unknown' && result.cost_low_usd === null
  }).length

  return (
    <>
      <section
        aria-label="Verdict"
        className="overflow-hidden rounded-xl border-2 border-slate-900 text-lg"
      >
        <p className={`p-4 text-2xl font-bold text-white ${VERDICTS[verdict].color}`}>
          {VERDICTS[verdict].label}
        </p>
        <div className="space-y-4 p-4">
          <p>{reason}</p>
          {unfinished > 0 && (
            <p className="font-semibold">
              {unfinished} of {AREAS.length} areas still need a clear scan.
            </p>
          )}
          {car.asking_price !== null && (
            <div>
              <h3 className="font-bold">Asking price</h3>
              <p>{formatRange(car.asking_price, car.asking_price)}</p>
            </div>
          )}
          <div>
            <h3 className="font-bold">Total repair cost</h3>
            <p>{estimates > 0 ? formatRange(low, high) : 'No estimates yet'}</p>
            {missingEstimates > 0 && <p>Not every scanned area has an estimate.</p>}
            <p className="text-base">AI estimate. Confirm with a mechanic.</p>
          </div>
          <p className="font-semibold">
            Get a pre-purchase inspection by a mechanic before you buy. This app judges only what
            is visible in your photos.
          </p>
        </div>
      </section>
      <h3 className="text-xl font-bold">Findings</h3>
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
