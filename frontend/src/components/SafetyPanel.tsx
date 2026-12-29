import { useCallback, useEffect, useState } from 'react'
import { getSafetyInfo, type SafetyInfo } from '../api'
import type { Car } from '../car'

const FAILED: SafetyInfo = { recalls: null, complaints: null }

/** "FUEL SYSTEM, GASOLINE:DELIVERY" becomes "Fuel system, gasoline: delivery". */
function readable(component: string) {
  const text = component.toLowerCase().replaceAll(':', ': ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function VinLink() {
  return (
    <a
      href="https://www.nhtsa.gov/recalls"
      target="_blank"
      rel="noreferrer"
      className="block py-2 font-semibold text-blue-800 underline"
    >
      Check this car's VIN for open recalls at nhtsa.gov
    </a>
  )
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
    <details className="rounded-xl border-2 border-slate-900 text-lg">
      <summary className="cursor-pointer p-4 font-bold">
        Recalls for this model: {status}
        {urgent && (
          <span className="mt-1 block text-red-800">Includes an urgent safety warning</span>
        )}
      </summary>
      {info && (
        <div className="space-y-4 border-t-2 border-slate-900 p-4">
          <p>These are for the model, not this specific car. It may already be repaired.</p>
          <VinLink />
          {(!recalls || !complaints) && (
            <div role="alert" className="space-y-3">
              <p className="font-semibold text-red-800">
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
                className="w-full rounded-xl border-2 border-slate-900 p-4 font-bold"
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
            <ul className="space-y-4">
              {recalls.map((recall) => (
                <li key={recall.campaign} className="space-y-1 border-b border-slate-400 pb-4">
                  <h3 className="font-bold">{readable(recall.component)}</h3>
                  {recall.do_not_drive && (
                    <p className="font-bold text-red-800">Do not drive until repaired.</p>
                  )}
                  {recall.park_outside && (
                    <p className="font-bold text-red-800">Park outside, away from buildings.</p>
                  )}
                  <p>{recall.consequence || recall.summary}</p>
                  <p className="text-base">
                    Campaign {recall.campaign}
                    {recall.reported && `, reported ${recall.reported}`}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {complaints && (
            <section>
              <h3 className="font-bold">Owner complaints for this model: {complaints.total}</h3>
              {complaints.total > 0 && (
                <>
                  <p>Most reported parts:</p>
                  <ol className="list-decimal pl-6">
                    {complaints.top_components.map(({ component, count }) => (
                      <li key={component}>
                        {readable(component)}: {count}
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
