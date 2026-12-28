import { useEffect, useState } from 'react'
import { getHealth } from './api'

export default function App() {
  const [status, setStatus] = useState('Contacting backend...')

  useEffect(() => {
    getHealth()
      .then(setStatus)
      .catch(() => setStatus('Could not reach the backend. Is it running?'))
  }, [])

  return (
    <main className="mx-auto max-w-md p-4">
      <h1 className="text-2xl font-bold">Car Inspector</h1>
      <p className="mt-4 text-lg">{status}</p>
    </main>
  )
}
