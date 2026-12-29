import { useEffect, useState, type FormEvent } from 'react'
import { errorMessage, getModels } from '../api'
import { AREAS } from '../areas'
import { MAKES, MAX_PRICE, MAX_YEAR, MIN_YEAR, type Car, type CarInput } from '../car'
import { primaryButton, secondaryButton } from './buttonStyles'
import { CarDiagram } from './CarDiagram'

type Props = { car: Car | null; onSave: (car: CarInput) => Promise<void>; onCancel?: () => void }

const OTHER = 'other'
const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, index) => MAX_YEAR - index)
const labelStyle = 'block font-semibold'
const fieldStyle =
  'mt-2 block h-12 w-full rounded-md border border-line bg-surface px-4 font-normal tabular-nums'

/** Drops minus signs, letters and commas, and anything after a decimal point. */
function digitsOnly(text: string) {
  return text.replace(/\..*$/, '').replace(/\D/g, '')
}

export function CarForm({ car, onSave, onCancel }: Props) {
  const [year, setYear] = useState(car ? String(car.year) : '')
  const knownMake = MAKES.find((name) => name.toLowerCase() === car?.make.toLowerCase())
  const [make, setMake] = useState(car ? (knownMake ?? OTHER) : '')
  const [otherMake, setOtherMake] = useState(knownMake ? '' : (car?.make ?? ''))
  const [model, setModel] = useState(car?.model ?? '')
  const [typingModel, setTypingModel] = useState(false)
  // Null means the list could not be loaded.
  const [loaded, setLoaded] = useState<{ key: string; models: string[] | null } | null>(null)

  const listKey = year && make && make !== OTHER ? `${year} ${make}` : ''
  const models = loaded?.key === listKey ? loaded.models : null
  const loadingModels = listKey !== '' && loaded?.key !== listKey
  const listedModel = models?.find((name) => name.toLowerCase() === model.toLowerCase())
  // Without a list the model has to be typed. A saved model missing from the list stays typed.
  const noList = make === OTHER || (listKey !== '' && !loadingModels && !models?.length)
  const showModelInput =
    noList ||
    (!loadingModels &&
      listKey !== '' &&
      (typingModel || (!listedModel && model !== '' && model === car?.model)))

  useEffect(() => {
    if (!listKey) return
    let stale = false
    getModels(year, make)
      .catch(() => null)
      .then((list) => {
        if (!stale) setLoaded({ key: listKey, models: list })
      })
    return () => {
      stale = true
    }
  }, [listKey, year, make])
  const [trimLevel, setTrimLevel] = useState(car?.trim_level ?? '')
  const [price, setPrice] = useState(car?.asking_price ? String(car.asking_price) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (price && (Number(price) < 1 || Number(price) > MAX_PRICE)) {
      setError('Enter an asking price from $1 to $10,000,000, or leave it empty.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave({
        year: Number(year),
        make: make === OTHER ? otherMake.trim() : make,
        model: showModelInput ? model.trim() : (listedModel ?? ''),
        trim_level: trimLevel.trim(),
        asking_price: price ? Number(price) : null,
      })
    } catch (cause) {
      setError(errorMessage(cause))
      setSaving(false)
    }
  }

  const modelInput = (
    <input
      required
      maxLength={50}
      pattern=".*\S.*"
      title="Enter the model, such as Civic"
      value={model}
      onChange={(event) => {
        setTypingModel(true)
        setModel(event.target.value)
      }}
      className={fieldStyle}
    />
  )

  const form = (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-6">
      <div className="grid grid-cols-6 gap-x-4 gap-y-6">
        <label className={`col-span-2 ${labelStyle}`}>
          Year
          <select
            required
            value={year}
            onChange={(event) => setYear(event.target.value)}
            className={fieldStyle}
          >
            <option value="" disabled>
              Year
            </option>
            {YEARS.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <label className={`col-span-4 ${labelStyle}`}>
          Make
          <select
            required
            value={make}
            onChange={(event) => {
              setMake(event.target.value)
              setModel('')
              setTypingModel(false)
            }}
            className={fieldStyle}
          >
            <option value="" disabled>
              Choose
            </option>
            {MAKES.map((name) => (
              <option key={name}>{name}</option>
            ))}
            <option value={OTHER}>Other</option>
          </select>
        </label>
        {make === OTHER && (
          <label className={`col-span-6 ${labelStyle}`}>
            Other make
            <input
              required
              maxLength={50}
              pattern=".*\S.*"
              title="Enter the make"
              value={otherMake}
              onChange={(event) => setOtherMake(event.target.value)}
              className={fieldStyle}
            />
          </label>
        )}
        <label className={`col-span-3 ${labelStyle}`}>
          Model
          {noList ? (
            modelInput
          ) : (
            <select
              required
              disabled={!models}
              value={showModelInput ? OTHER : (listedModel ?? '')}
              onChange={(event) => {
                const typing = event.target.value === OTHER
                setTypingModel(typing)
                setModel(typing ? '' : event.target.value)
              }}
              className={`${fieldStyle} disabled:text-muted`}
            >
              <option value="" disabled>
                {loadingModels ? 'Loading...' : 'Choose'}
              </option>
              {models?.map((name) => (
                <option key={name}>{name}</option>
              ))}
              <option value={OTHER}>Other</option>
            </select>
          )}
        </label>
        <label className={`col-span-3 ${labelStyle}`}>
          Trim <span className="font-normal text-muted">(optional)</span>
          <input
            maxLength={50}
            value={trimLevel}
            onChange={(event) => setTrimLevel(event.target.value)}
            className={fieldStyle}
          />
        </label>
        {showModelInput && !noList && (
          <label className={`col-span-6 ${labelStyle}`}>
            Other model
            {modelInput}
          </label>
        )}
        {noList && make !== OTHER && (
          <p className="col-span-6 text-sm text-muted">
            No model list for this car. Type the model exactly, such as F-150, so recalls can be
            found.
          </p>
        )}
        <label className={`relative col-span-6 ${labelStyle}`}>
          Asking price <span className="font-normal text-muted">(optional)</span>
          <span aria-hidden="true" className="absolute bottom-3 left-4 font-normal text-muted">
            $
          </span>
          <input
            inputMode="numeric"
            value={price}
            onChange={(event) => setPrice(digitsOnly(event.target.value).slice(0, 8))}
            className={`${fieldStyle} pl-8`}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="font-semibold text-bad">
          {error}
        </p>
      )}
      <div className={`space-y-2 ${car ? 'mt-auto' : ''}`}>
        <button type="submit" disabled={saving || loadingModels} className={primaryButton}>
          {car ? 'Save' : 'Start inspection'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={saving} className={secondaryButton}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )

  if (car) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6">
        <div className="space-y-2">
          <h1 className="text-xl font-bold">Edit car</h1>
          <p className="text-muted">Changing the price updates the verdict.</p>
        </div>
        {form}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-8 lg:max-w-5xl lg:px-8">
      <p className="border-b border-line py-4 text-lg font-bold">LAVORA</p>
      <div className="space-y-8 pt-6 lg:grid lg:grid-cols-2 lg:gap-x-16 lg:space-y-0 lg:pt-12">
        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold">Inspect a used car</h1>
            <p>
              Photograph eight areas. You get a score for each, an estimated repair cost, and a
              verdict: buy, negotiate or walk away.
            </p>
          </div>
          {form}
        </div>
        <section aria-labelledby="areas-heading" className="space-y-4 border-t border-line pt-6 lg:border-t-0 lg:pt-0">
          <h2 id="areas-heading" className="text-lg font-bold">
            The eight photos
          </h2>
          <CarDiagram />
          <ol className="grid grid-cols-2 gap-x-4 gap-y-2">
            {AREAS.map(({ id, name }, index) => (
              <li key={id} className="flex gap-2">
                <span className="w-4 font-bold text-accent tabular-nums">{index + 1}</span>
                {name}
              </li>
            ))}
          </ol>
          <p className="border-t border-line pt-4 text-sm text-muted">
            Photos are checked by AI. The results are guidance only, so have a mechanic inspect the
            car before you buy.
          </p>
        </section>
      </div>
    </div>
  )
}
