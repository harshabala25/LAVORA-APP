import type { Diagnosis } from '../api'
import { formatRange } from '../money'
import { RATINGS } from '../ratings'

function formatCost(low: number | null, high: number | null) {
  if (low === null || high === null) return 'No estimate from this photo'
  if (high === 0) return 'No repair cost visible in this photo'
  return formatRange(low, high)
}

type Props = { areaName: string; diagnosis: Diagnosis }

export function DiagnosisCard({ areaName, diagnosis }: Props) {
  const { label, color } = RATINGS[diagnosis.urgency]

  return (
    <section aria-label="Result" className="space-y-6">
      <div className={`space-y-2 px-4 py-6 text-surface ${color}`}>
        <h1 className="font-semibold">{areaName}</h1>
        {diagnosis.score !== null && (
          <p className="text-2xl font-bold tabular-nums">{diagnosis.score}/10</p>
        )}
        <p className="text-lg font-bold">{label}</p>
      </div>
      <div className="space-y-2 px-4">
        <h2 className="text-lg font-bold">{diagnosis.identified}</h2>
        <p>{diagnosis.explanation}</p>
      </div>
      <dl className="divide-y divide-line border-y border-line px-4">
        {diagnosis.urgency !== 'unknown' && (
          <div className="space-y-2 py-4">
            <dt className="text-sm text-muted">Repair cost</dt>
            <dd className="text-lg font-bold tabular-nums">
              {formatCost(diagnosis.cost_low_usd, diagnosis.cost_high_usd)}
            </dd>
            <dd className="text-sm text-muted">AI estimate. Confirm with a mechanic.</dd>
          </div>
        )}
        <div className="space-y-2 py-4">
          <dt className="text-sm text-muted">Next step</dt>
          <dd>{diagnosis.next_step}</dd>
        </div>
      </dl>
      {diagnosis.urgency === 'green' && (
        <p className="px-4 text-sm text-muted">
          This means nothing concerning is visible in this photo, not that the car is safe.
        </p>
      )}
    </section>
  )
}
