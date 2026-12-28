import { useEffect, useState } from 'react'
import { getHealth } from './api'
import { PhotoInput } from './components/PhotoInput'

type Photo = { file: File; url: string }

export default function App() {
  const [status, setStatus] = useState('Contacting backend...')
  const [photo, setPhoto] = useState<Photo | null>(null)

  useEffect(() => {
    getHealth()
      .then(setStatus)
      .catch(() => setStatus('Could not reach the backend. Is it running?'))
  }, [])

  function handlePhoto(file: File) {
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto({ file, url: URL.createObjectURL(file) })
  }

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">Car Inspector</h1>
      <p className="text-lg">{status}</p>
      <p>Do not photograph license plates, VINs, faces or paperwork.</p>
      <PhotoInput onPhoto={handlePhoto} />
      {photo && (
        <img src={photo.url} alt="Your selected photo" className="w-full rounded-xl" />
      )}
    </main>
  )
}
