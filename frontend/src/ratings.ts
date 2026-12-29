import type { Diagnosis } from './api'

export const RATINGS: Record<Diagnosis['urgency'], { label: string; color: string }> = {
  green: { label: 'Looks good', color: 'bg-good' },
  yellow: { label: 'Worth negotiating', color: 'bg-warn' },
  red: { label: 'Serious concern', color: 'bg-bad' },
  unknown: { label: "Can't tell, retake", color: 'bg-unknown' },
}
