import { useCallback, useEffect, useState } from 'react'
import { createCar, errorMessage, loadInspection, updateCar } from './api'
import { AREAS } from './areas'
import type { Car, CarInput } from './car'
import { AreaStep } from './components/AreaStep'
import { CarForm } from './components/CarForm'
import { ReportCard } from './components/ReportCard'
import { SafetyPanel } from './components/SafetyPanel'
import type { Results } from './verdict'

export default function App() {
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [car, setCar] = useState<Car | null>(null)
  const [editingCar, setEditingCar] = useState(false)
  // An index past the last area shows the report card.
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Results>({})

  const load = useCallback(
    () =>
      loadInspection()
        .then((saved) => {
          setLoadError('')
          if (!saved) return
          setCar(saved.car)
          setResults(saved.results)
          // Continue at the first area without a result, or at the report card.
          const next = AREAS.findIndex(({ id }) => !saved.results[id])
          setIndex(next === -1 ? AREAS.length : next)
        })
        .catch((error: unknown) => setLoadError(errorMessage(error)))
        .finally(() => setLoading(false)),
    [],
  )

  useEffect(() => {
    void load()
  }, [load])

  function startNewCar() {
    if (!window.confirm('Start a new car? You will not be able to reopen this one.')) return
    setCar(null)
    setResults({})
    goTo(0)
  }

  function goTo(next: number) {
    setIndex(next)
    window.scrollTo(0, 0)
  }

  async function saveCar(details: CarInput) {
    setCar(car ? await updateCar(car.id, details) : await createCar(details))
    setEditingCar(false)
    window.scrollTo(0, 0)
  }

  const area = AREAS.at(index)
  const scanned = Object.keys(results).length

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">Car Inspector</h1>
      {loading ? (
        <p role="status" className="text-lg">Loading...</p>
      ) : loadError ? (
        <>
          <p role="alert" className="text-lg font-semibold text-red-800">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              void load()
            }}
            className="w-full rounded-xl bg-blue-800 p-5 text-xl font-bold text-white"
          >
            Try again
          </button>
        </>
      ) : !car || editingCar ? (
        <CarForm car={car} onSave={saveCar} />
      ) : (
        <>
          <p className="text-lg font-semibold">
            {car.year} {car.make} {car.model}
          </p>
          <SafetyPanel key={`${car.id} ${car.year} ${car.make} ${car.model}`} car={car} />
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
          <h2 className="text-xl font-bold">{area ? area.name : 'Report card'}</h2>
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
              <ReportCard car={car} results={results} onOpen={goTo} />
              <button
                type="button"
                onClick={() => setEditingCar(true)}
                className="w-full rounded-xl border-2 border-slate-900 p-4 text-lg font-bold"
              >
                Edit car details
              </button>
              <button
                type="button"
                onClick={startNewCar}
                className="w-full p-4 text-lg underline"
              >
                Start a new car
              </button>
            </>
          )}
        </>
      )}
    </main>
  )
}
