import { useState, type FormEvent } from 'react'
import { MAX_YEAR, MIN_YEAR, type Car } from '../car'

type Props = { car: Car | null; onSave: (car: Car) => void }

const fieldStyle = 'mt-1 block w-full rounded-xl border-2 border-slate-900 p-4 font-normal'

export function CarForm({ car, onSave }: Props) {
  const [year, setYear] = useState(car ? String(car.year) : '')
  const [make, setMake] = useState(car?.make ?? '')
  const [model, setModel] = useState(car?.model ?? '')
  const [price, setPrice] = useState(car?.askingPrice ? String(car.askingPrice) : '')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSave({
      year: Number(year),
      make: make.trim(),
      model: model.trim(),
      askingPrice: price ? Number(price) : null,
    })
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
      <button
        type="submit"
        className="w-full rounded-xl bg-blue-800 p-5 text-xl font-bold text-white"
      >
        {car ? 'Save' : 'Start inspection'}
      </button>
    </form>
  )
}
