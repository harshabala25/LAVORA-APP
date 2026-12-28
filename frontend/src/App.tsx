import { useEffect, useState } from 'react'
import { getHealth } from './api'
import { CameraCapture } from './components/CameraCapture'
import { PhotoInput } from './components/PhotoInput'

type Photo = { file: File; url: string }

export default function App() {
  const [status, setStatus] = useState('Contacting backend...')
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)

  useEffect(() => {
    getHealth()
      .then(setStatus)
      .catch(() => setStatus('Could not reach the backend. Is it running?'))
  }, [])

  function handlePhoto(file: File) {
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto({ file, url: URL.createObjectURL(file) })
    setCameraOpen(false)
  }

  return (
    <main className="mx-auto max-w-md space-y-4 p-4">
      <h1 className="text-2xl font-bold">Car Inspector</h1>
      <p className="text-lg">{status}</p>
      <p>Do not photograph license plates, VINs, faces or paperwork.</p>
      {cameraOpen ? (
        <CameraCapture onPhoto={handlePhoto} onClose={() => setCameraOpen(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setCameraOpen(true)}
          className="w-full rounded-xl bg-slate-900 p-5 text-xl font-bold text-white"
        >
          Open camera
        </button>
      )}
      <PhotoInput onPhoto={handlePhoto} />
      {photo && (
        <img src={photo.url} alt="Your selected photo" className="w-full rounded-xl" />
      )}
    </main>
  )
}
