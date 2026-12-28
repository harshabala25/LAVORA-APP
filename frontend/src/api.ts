import type { AreaId } from './areas'
import type { Car } from './car'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function getHealth(): Promise<string> {
  const response = await fetch(`${API_URL}/api/health`)
  if (!response.ok) throw new Error(`Backend returned ${response.status}`)
  const body: { message: string } = await response.json()
  return body.message
}

export type Diagnosis = {
  identified: string
  confidence: 'low' | 'medium' | 'high'
  urgency: 'green' | 'yellow' | 'red' | 'unknown'
  score: number | null
  explanation: string
  cost_low_usd: number | null
  cost_high_usd: number | null
  next_step: string
  structural_or_flood: boolean
}

export async function diagnosePhoto(
  photo: File,
  area: AreaId,
  car: Car,
  question: string,
): Promise<Diagnosis> {
  const form = new FormData()
  form.append('photo', photo)
  form.append('area', area)
  form.append('year', String(car.year))
  form.append('make', car.make)
  form.append('model', car.model)
  form.append('question', question)
  const response = await fetch(`${API_URL}/api/diagnoses`, { method: 'POST', body: form })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail: unknown = body?.detail
    throw new Error(typeof detail === 'string' ? detail : 'The photo could not be checked.')
  }
  return response.json()
}
