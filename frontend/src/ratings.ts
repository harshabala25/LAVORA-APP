import type { Diagnosis } from './api'

export const RATINGS: Record<Diagnosis['urgency'], { label: string; color: string }> = {
  green: { label: 'Looks good', color: 'bg-green-800' },
  yellow: { label: 'Worth negotiating', color: 'bg-amber-800' },
  red: { label: 'Serious concern', color: 'bg-red-800' },
  unknown: { label: "Can't tell, retake", color: 'bg-slate-700' },
}

export function ratingText({ score, urgency }: Diagnosis) {
  const { label } = RATINGS[urgency]
  return score === null ? label : `${score}/10: ${label}`
}
