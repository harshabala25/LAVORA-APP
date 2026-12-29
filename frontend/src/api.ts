import type { AreaId } from './areas'
import { getBrowserId } from './browserId'
import type { Car, CarInput } from './car'
import type { Results } from './verdict'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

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

/** Null means the lookup failed. It never means that nothing was found. */
export type SafetyInfo = {
  recalls:
    | {
        campaign: string
        reported: string | null
        component: string
        summary: string
        consequence: string
        remedy: string
        do_not_drive: boolean
        park_outside: boolean
      }[]
    | null
  complaints: { total: number; top_components: { component: string; count: number }[] } | null
}

/** Every error thrown here has a message that is safe to show to the user. */
async function request<T>(path: string, method = 'GET', body?: FormData | CarInput): Promise<T> {
  const isForm = body instanceof FormData
  const headers: Record<string, string> = { 'X-Browser-Id': getBrowserId() }
  if (body && !isForm) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: isForm ? body : body && JSON.stringify(body),
    })
  } catch {
    throw new Error('Could not reach the backend. Try again.')
  }
  if (!response.ok) {
    const detail: unknown = (await response.json().catch(() => null))?.detail
    throw new Error(typeof detail === 'string' ? detail : 'Something went wrong. Try again.')
  }
  return response.json()
}

/** The car this browser added last, with the newest result for each area. */
export function loadInspection() {
  return request<{ car: Car; results: Results } | null>('/api/cars/latest')
}

export function createCar(car: CarInput) {
  return request<Car>('/api/cars', 'POST', car)
}

export function updateCar(id: string, car: CarInput) {
  return request<Car>(`/api/cars/${id}`, 'PUT', car)
}

export function getModels(year: string, make: string) {
  return request<string[]>(`/api/models?${new URLSearchParams({ year, make })}`)
}

export function getSafetyInfo(carId: string) {
  return request<SafetyInfo>(`/api/cars/${carId}/safety`)
}

export function createScan(carId: string, area: AreaId, photo: File, question: string) {
  const form = new FormData()
  form.append('photo', photo)
  form.append('area', area)
  form.append('question', question)
  return request<Diagnosis>(`/api/cars/${carId}/scans`, 'POST', form)
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.'
}
