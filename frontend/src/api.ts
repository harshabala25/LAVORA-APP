const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function getHealth(): Promise<string> {
  const response = await fetch(`${API_URL}/api/health`)
  if (!response.ok) throw new Error(`Backend returned ${response.status}`)
  const body: { message: string } = await response.json()
  return body.message
}

export type PhotoReceipt = { content_type: string; size_bytes: number }

export async function sendPhoto(photo: File): Promise<PhotoReceipt> {
  const form = new FormData()
  form.append('photo', photo)
  const response = await fetch(`${API_URL}/api/photos`, { method: 'POST', body: form })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail: unknown = body?.detail
    throw new Error(typeof detail === 'string' ? detail : 'The photo could not be sent.')
  }
  return response.json()
}
