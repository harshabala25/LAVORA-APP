import type { Diagnosis } from '../api'
import { RATINGS, ratingText } from '../ratings'

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

function formatCost(low: number | null, high: number | null) {
  if (low === null || high === null) return 'No estimate from this photo'
  if (high === 0) return 'No repair cost visible in this photo'
  if (low === high) return dollars.format(low)
  return `${dollars.format(low)} to ${dollars.format(high)}`
}

export function DiagnosisCard({ diagnosis }: { diagnosis: Diagnosis }) {
  return (
    <section aria-label="Result" className="overflow-hidden rounded-xl border-2 border-slate-900">
      <p className={`p-4 text-xl font-bold text-white ${RATINGS[diagnosis.urgency].color}`}>
        {ratingText(diagnosis)}
      </p>
      <div className="space-y-4 p-4 text-lg">
        <h2 className="font-bold">{diagnosis.identified}</h2>
        <p>{diagnosis.explanation}</p>
        {diagnosis.urgency !== 'unknown' && (
          <div>
            <h3 className="font-bold">Repair cost</h3>
            <p>{formatCost(diagnosis.cost_low_usd, diagnosis.cost_high_usd)}</p>
            <p className="text-base">AI estimate. Confirm with a mechanic.</p>
          </div>
        )}
        <div>
          <h3 className="font-bold">Next step</h3>
          <p>{diagnosis.next_step}</p>
        </div>
        {diagnosis.urgency === 'green' && (
          <p className="text-base">
            This means nothing concerning is visible in this photo, not that the car is safe.
          </p>
        )}
      </div>
    </section>
  )
}
