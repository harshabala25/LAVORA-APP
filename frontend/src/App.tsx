import { useCallback, useEffect, useState } from 'react'
import { createCar, errorMessage, loadInspection, updateCar } from './api'
import { AREAS } from './areas'
import type { Car, CarInput } from './car'
import { ActionBar } from './components/ActionBar'
import { AreaStep } from './components/AreaStep'
import { primaryButton } from './components/buttonStyles'
import { CarForm } from './components/CarForm'
import { ReportCard } from './components/ReportCard'
import { SafetyPanel } from './components/SafetyPanel'
import type { Results } from './verdict'

const shell = 'mx-auto flex min-h-dvh max-w-md flex-col'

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

  if (loading) {
    return (
      <main className={shell}>
        <p role="status" className="p-4">Loading...</p>
      </main>
    )
  }

  if (loadError) {
    return (
      <main className={shell}>
        <div className="flex-1 space-y-2 px-4 py-6">
          <h1 className="text-xl font-bold">Could not load your inspection</h1>
          <p role="alert">{loadError}</p>
        </div>
        <ActionBar
          primary={
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                void load()
              }}
              className={primaryButton}
            >
              Try again
            </button>
          }
        />
      </main>
    )
  }

  if (!car || editingCar) {
    return (
      <main className={shell}>
        <CarForm
          car={car}
          onSave={saveCar}
          onCancel={car ? () => setEditingCar(false) : undefined}
        />
      </main>
    )
  }

  return (
    <main className={shell}>
      <header className="space-y-2 px-4 pt-4 pb-2">
        <p className="flex items-baseline justify-between gap-4">
          <span className="line-clamp-2 min-w-0 font-semibold wrap-anywhere">
            {car.year} {car.make} {car.model}
          </span>
          <span className="shrink-0 text-sm text-muted tabular-nums">
            {area ? `Area ${index + 1} of ${AREAS.length}` : `${scanned} of ${AREAS.length} scanned`}
          </span>
        </p>
        <div
          role="progressbar"
          aria-label="Areas scanned"
          aria-valuenow={scanned}
          aria-valuemin={0}
          aria-valuemax={AREAS.length}
          className="flex gap-1"
        >
          {AREAS.map(({ id }) => (
            <span key={id} className={`h-2 flex-1 ${results[id] ? 'bg-accent' : 'bg-line'}`} />
          ))}
        </div>
      </header>
      <SafetyPanel key={`${car.id} ${car.year} ${car.make} ${car.model}`} car={car} />
      {area ? (
        <AreaStep
          key={area.id}
          area={area}
          car={car}
          result={results[area.id]}
          isFirst={index === 0}
          isLast={index === AREAS.length - 1}
          onResult={(result) => setResults((current) => ({ ...current, [area.id]: result }))}
          onBack={() => goTo(index - 1)}
          onNext={() => goTo(index + 1)}
        />
      ) : (
        <ReportCard
          car={car}
          results={results}
          onOpen={goTo}
          onEditCar={() => setEditingCar(true)}
          onNewCar={startNewCar}
        />
      )}
    </main>
  )
}
