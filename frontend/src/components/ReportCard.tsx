import { AREAS } from '../areas'
import type { Car } from '../car'
import { formatRange } from '../money'
import { RATINGS } from '../ratings'
import { getVerdict, totalCost, type Results, type Verdict } from '../verdict'
import { ActionBar } from './ActionBar'
import { primaryButton, secondaryButton } from './buttonStyles'

type Props = {
  car: Car
  results: Results
  onOpen: (index: number) => void
  onEditCar: () => void
  onNewCar: () => void
}

const VERDICTS: Record<Verdict, { label: string; color: string }> = {
  buy: { label: 'Buy', color: 'bg-good' },
  negotiate: { label: 'Negotiate', color: 'bg-warn' },
  walk_away: { label: 'Walk Away', color: 'bg-bad' },
  incomplete: { label: 'Incomplete', color: 'bg-unknown' },
}

export function ReportCard({ car, results, onOpen, onEditCar, onNewCar }: Props) {
  const { verdict, reason } = getVerdict(results, car.asking_price)
  const { low, high, estimates } = totalCost(results)
  const unfinished = AREAS.filter(
    ({ id }) => !results[id] || results[id].urgency === 'unknown',
  )
  const missingEstimate = AREAS.some(({ id }) => {
    const result = results[id]
    return result && result.urgency !== 'unknown' && result.cost_low_usd === null
  })

  return (
    <>
      <div className="flex-1 space-y-6 pb-6">
        <section aria-label="Verdict" className="space-y-6">
          <div className={`space-y-2 px-4 py-6 text-surface ${VERDICTS[verdict].color}`}>
            <h1 className="font-semibold">Verdict</h1>
            <p className="text-2xl font-bold">{VERDICTS[verdict].label}</p>
            <p>{reason}</p>
          </div>
          {unfinished.length > 0 && (
            <p className="px-4 font-semibold">
              {unfinished.length} of {AREAS.length} areas still need a clear scan.
            </p>
          )}
          <dl className="divide-y divide-line border-y border-line px-4">
            {car.asking_price !== null && (
              <div className="space-y-2 py-4">
                <dt className="text-sm text-muted">Asking price</dt>
                <dd className="text-lg font-bold tabular-nums">
                  {formatRange(car.asking_price, car.asking_price)}
                </dd>
              </div>
            )}
            <div className="space-y-2 py-4">
              <dt className="text-sm text-muted">Total repair cost</dt>
              <dd className="text-lg font-bold tabular-nums">
                {estimates > 0 ? formatRange(low, high) : 'No estimates yet'}
              </dd>
              {missingEstimate && <dd>Not every scanned area has an estimate.</dd>}
              <dd className="text-sm text-muted">AI estimate. Confirm with a mechanic.</dd>
            </div>
          </dl>
          <p className="px-4">
            <strong>Get a pre-purchase inspection by a mechanic before you buy.</strong> This app
            judges only what is visible in your photos.
          </p>
        </section>
        <section>
          <h2 className="px-4 pb-2 text-lg font-bold">Findings</h2>
          <ul className="divide-y divide-line border-y border-line">
            {AREAS.map(({ id, name }, index) => {
              const result = results[id]
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onOpen(index)}
                    className="flex min-h-16 w-full cursor-pointer items-center gap-4 px-4 py-2 text-left"
                  >
                    <span className="flex-1">
                      <span className="block font-semibold">{name}</span>
                      <span className="block text-sm text-muted">
                        {result ? RATINGS[result.urgency].label : 'Not scanned'}
                      </span>
                    </span>
                    {result && result.score !== null && (
                      <span
                        className={`w-16 rounded-md py-2 text-center font-bold text-surface tabular-nums ${RATINGS[result.urgency].color}`}
                      >
                        {result.score}/10
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
      <ActionBar
        primary={
          unfinished.length > 0 && (
            <button
              type="button"
              onClick={() => onOpen(AREAS.indexOf(unfinished[0]))}
              className={primaryButton}
            >
              Scan {unfinished[0].name.toLowerCase()}
            </button>
          )
        }
      >
        <button type="button" onClick={onNewCar} className={secondaryButton}>
          New car
        </button>
        <button type="button" onClick={onEditCar} className={secondaryButton}>
          Edit car
        </button>
      </ActionBar>
    </>
  )
}
