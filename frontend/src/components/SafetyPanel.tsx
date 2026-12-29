import { useCallback, useEffect, useState } from 'react'
import { getSafetyInfo, type SafetyInfo } from '../api'
import type { Car } from '../car'
import { secondaryButton } from './buttonStyles'

const FAILED: SafetyInfo = { recalls: null, complaints: null }

/** "FUEL SYSTEM, GASOLINE:DELIVERY" becomes "Fuel system, gasoline: delivery". */
function readable(component: string) {
  const text = component.toLowerCase().replaceAll(':', ': ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function SafetyPanel({ car }: { car: Car }) {
  const [info, setInfo] = useState<SafetyInfo | null>(null)

  const load = useCallback(
    () =>
      getSafetyInfo(car.id)
        .catch(() => FAILED)
        .then(setInfo),
    [car.id],
  )

  useEffect(() => {
    void load()
  }, [load])

  const name = `${car.year} ${car.make} ${car.model}`
  const recalls = info?.recalls
  const complaints = info?.complaints
  const urgent = recalls?.some((recall) => recall.do_not_drive || recall.park_outside)

  let status = 'loading'
  if (info && !recalls) status = 'could not load'
  else if (recalls?.length === 0) status = 'no match, check the name'
  else if (recalls) status = `${recalls.length} found`

  return (
    <details className="border-y border-line bg-surface">
      <summary className="min-h-12 cursor-pointer px-4 py-3 font-semibold">
        Recalls for this model: <span className="tabular-nums">{status}</span>
        {urgent && <span className="block text-bad">Includes an urgent safety warning</span>}
      </summary>
      {info && (
        <div className="space-y-6 px-4 pt-2 pb-6">
          <div>
            <p>These are for the model, not this specific car. It may already be repaired.</p>
            <a
              href="https://www.nhtsa.gov/recalls"
              target="_blank"
              rel="noreferrer"
              className="flex min-h-12 items-center font-semibold text-accent underline"
            >
              Check this car's VIN for open recalls
            </a>
          </div>
          {(!recalls || !complaints) && (
            <div role="alert" className="space-y-4">
              <p className="font-semibold text-bad">
                Could not load {!recalls && 'recalls'}
                {!recalls && !complaints && ' or '}
                {!complaints && 'complaints'} from NHTSA. This does not mean there are none.
              </p>
              <button
                type="button"
                onClick={() => {
                  setInfo(null)
                  void load()
                }}
                className={secondaryButton}
              >
                Try again
              </button>
            </div>
          )}
          {recalls?.length === 0 && (
            <p>
              NHTSA lists nothing under "{name}". Check the spelling, such as F-150 instead of
              F150, and check the VIN to be sure.
            </p>
          )}
          {recalls && recalls.length > 0 && (
            <ul className="divide-y divide-line border-y border-line">
              {recalls.map((recall) => (
                <li key={recall.campaign} className="space-y-2 py-4">
                  <h3 className="font-semibold">{readable(recall.component)}</h3>
                  {recall.do_not_drive && (
                    <p className="font-bold text-bad">Do not drive until repaired.</p>
                  )}
                  {recall.park_outside && (
                    <p className="font-bold text-bad">Park outside, away from buildings.</p>
                  )}
                  <p>{recall.consequence || recall.summary}</p>
                  <p className="text-sm text-muted tabular-nums">
                    Campaign {recall.campaign}
                    {recall.reported && `, reported ${recall.reported}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {complaints && (
            <section className="space-y-2">
              <h3 className="font-semibold tabular-nums">
                Owner complaints for this model: {complaints.total}
              </h3>
              {complaints.total > 0 && (
                <>
                  <p className="text-sm text-muted">Most reported parts</p>
                  <ol className="space-y-2">
                    {complaints.top_components.map(({ component, count }) => (
                      <li key={component} className="flex justify-between gap-4">
                        <span>{readable(component)}</span>
                        <span className="font-semibold tabular-nums">{count}</span>
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </details>
  )
}
