import { useEffect, useState } from 'react'
import { getHealth, type Diagnosis } from './api'
import { AREAS, type AreaId } from './areas'
import type { Car } from './car'
import { AreaStep } from './components/AreaStep'
import { CarForm } from './components/CarForm'
import { ChecklistSummary } from './components/ChecklistSummary'

export default function App() {
  const [offline, setOffline] = useState(false)
  const [car, setCar] = useState<Car | null>(null)
  const [editingCar, setEditingCar] = useState(false)
  // An index past the last area shows the summary.
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Partial<Record<AreaId, Diagnosis>>>({})

  useEffect(() => {
    getHealth().catch(() => setOffline(true))
  }, [])

  function goTo(next: number) {
    setIndex(next)
    window.scrollTo(0, 0)
  }

  function saveCar(saved: Car) {
    setCar(saved)
    setEditingCar(false)
    window.scrollTo(0, 0)
  }

  const area = AREAS.at(index)
  const scanned = Object.keys(results).length

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">Car Inspector</h1>
      {offline && (
        <p role="alert" className="text-lg font-semibold text-red-800">
          Could not reach the backend. Is it running?
        </p>
      )}
      {!car || editingCar ? (
        <CarForm car={car} onSave={saveCar} />
      ) : (
        <>
          <p className="text-lg font-semibold">
            {car.year} {car.make} {car.model}
          </p>
          <progress
            value={scanned}
            max={AREAS.length}
            aria-label="Areas scanned"
            className="h-3 w-full accent-blue-800"
          />
          <p className="text-lg">
            {area && `Area ${index + 1} of ${AREAS.length}. `}
            {scanned} scanned.
          </p>
          <h2 className="text-xl font-bold">{area ? area.name : 'Checklist finished'}</h2>
          {area ? (
            <>
              <p>Do not photograph license plates, VINs, faces or paperwork.</p>
              <AreaStep
                key={area.id}
                area={area}
                car={car}
                result={results[area.id]}
                isFirst={index === 0}
                isLast={index === AREAS.length - 1}
                onResult={(result) =>
                  setResults((current) => ({ ...current, [area.id]: result }))
                }
                onBack={() => goTo(index - 1)}
                onNext={() => goTo(index + 1)}
              />
            </>
          ) : (
            <>
              <ChecklistSummary results={results} onOpen={goTo} />
              <button
                type="button"
                onClick={() => setEditingCar(true)}
                className="w-full rounded-xl border-2 border-slate-900 p-4 text-lg font-bold"
              >
                Edit car details
              </button>
            </>
          )}
        </>
      )}
    </main>
  )
}
