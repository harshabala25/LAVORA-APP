import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api'
import { MAX_YEAR, MIN_YEAR, type Car, type CarInput } from '../car'

type Props = { car: Car | null; onSave: (car: CarInput) => Promise<void> }

const fieldStyle = 'mt-1 block w-full rounded-xl border-2 border-slate-900 p-4 font-normal'

export function CarForm({ car, onSave }: Props) {
  const [year, setYear] = useState(car ? String(car.year) : '')
  const [make, setMake] = useState(car?.make ?? '')
  const [model, setModel] = useState(car?.model ?? '')
  const [price, setPrice] = useState(car?.asking_price ? String(car.asking_price) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await onSave({
        year: Number(year),
        make: make.trim(),
        model: model.trim(),
        asking_price: price ? Number(price) : null,
      })
    } catch (cause) {
      setError(errorMessage(cause))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-lg font-semibold">
      <h2 className="text-xl font-bold">Car details</h2>
      <label className="block">
        Year
        <input
          type="number"
          inputMode="numeric"
          required
          min={MIN_YEAR}
          max={MAX_YEAR}
          value={year}
          onChange={(event) => setYear(event.target.value)}
          className={fieldStyle}
        />
      </label>
      <label className="block">
        Make
        <input
          required
          maxLength={50}
          pattern=".*\S.*"
          title="Enter the make, such as Honda"
          value={make}
          onChange={(event) => setMake(event.target.value)}
          className={fieldStyle}
        />
      </label>
      <label className="block">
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
      <label className="block">
        Asking price in dollars (optional)
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={10_000_000}
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          className={fieldStyle}
        />
      </label>
      <p role="alert" className="text-red-800">{error}</p>
      <button
        type="submit"
        disabled={saving}
        className="w-full rounded-xl bg-blue-800 p-5 text-xl font-bold text-white disabled:opacity-50"
      >
        {car ? 'Save' : 'Start inspection'}
      </button>
    </form>
  )
}
