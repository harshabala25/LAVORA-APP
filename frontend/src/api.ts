const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function getHealth(): Promise<string> {
  const response = await fetch(`${API_URL}/api/health`)
  if (!response.ok) throw new Error(`Backend returned ${response.status}`)
  const body: { message: string } = await response.json()
  return body.message
}
