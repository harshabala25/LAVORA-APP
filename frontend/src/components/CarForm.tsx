import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api'
import { MAKES, MAX_PRICE, MAX_YEAR, MIN_YEAR, type Car, type CarInput } from '../car'
import { ActionBar } from './ActionBar'
import { primaryButton, secondaryButton } from './buttonStyles'

type Props = { car: Car | null; onSave: (car: CarInput) => Promise<void>; onCancel?: () => void }

const OTHER = 'other'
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
  const [trimLevel, setTrimLevel] = useState(car?.trim_level ?? '')
  const [price, setPrice] = useState(car?.asking_price ? String(car.asking_price) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (Number(year) < MIN_YEAR || Number(year) > MAX_YEAR) {
      setError(`Enter a year from ${MIN_YEAR} to ${MAX_YEAR}.`)
      return
    }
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
        model: model.trim(),
        trim_level: trimLevel.trim(),
        asking_price: price ? Number(price) : null,
      })
    } catch (cause) {
      setError(errorMessage(cause))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <div className="flex-1 space-y-6 px-4 py-6">
        <div className="space-y-2">
          <h1 className="text-xl font-bold">{car ? 'Edit car' : 'Inspect a used car'}</h1>
          <p className="text-muted">
            {car
              ? 'Changing the price updates the verdict.'
              : 'Photograph eight areas and find out whether to buy, negotiate or walk away.'}
          </p>
        </div>
        <label className={labelStyle}>
          Year
          <input
            inputMode="numeric"
            required
            value={year}
            onChange={(event) => setYear(digitsOnly(event.target.value).slice(0, 4))}
            className={fieldStyle}
          />
        </label>
        <label className={labelStyle}>
          Make
          <select
            required
            value={make}
            onChange={(event) => setMake(event.target.value)}
            className={fieldStyle}
          >
            <option value="" disabled>
              Choose a make
            </option>
            {MAKES.map((name) => (
              <option key={name}>{name}</option>
            ))}
            <option value={OTHER}>Other</option>
          </select>
        </label>
        {make === OTHER && (
          <label className={labelStyle}>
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
        <label className={labelStyle}>
          Model
          <input
            required
            maxLength={50}
            pattern=".*\S.*"
            title="Enter the model, such as Civic"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            className={fieldStyle}
          />
        </label>
        <label className={labelStyle}>
          Trim level, such as EX or Sport (optional)
          <input
            maxLength={50}
            value={trimLevel}
            onChange={(event) => setTrimLevel(event.target.value)}
            className={fieldStyle}
          />
        </label>
        <label className={labelStyle}>
          Asking price in dollars (optional)
          <input
            inputMode="numeric"
            value={price}
            onChange={(event) => setPrice(digitsOnly(event.target.value).slice(0, 8))}
            className={fieldStyle}
          />
        </label>
      </div>
      <ActionBar
        floating={false}
        error={error}
        primary={
          <button type="submit" disabled={saving} className={primaryButton}>
            {car ? 'Save' : 'Start inspection'}
          </button>
        }
      >
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={saving} className={secondaryButton}>
            Cancel
          </button>
        )}
      </ActionBar>
    </form>
  )
}
