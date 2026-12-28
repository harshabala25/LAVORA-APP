import { useEffect, useState } from 'react'
import { getHealth, sendPhoto } from './api'
import { CameraCapture } from './components/CameraCapture'
import { PhotoInput } from './components/PhotoInput'

type Photo = { file: File; url: string }

export default function App() {
  const [status, setStatus] = useState('Contacting backend...')
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    getHealth()
      .then(setStatus)
      .catch(() => setStatus('Could not reach the backend. Is it running?'))
  }, [])

  function handlePhoto(file: File) {
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto({ file, url: URL.createObjectURL(file) })
    setCameraOpen(false)
    setMessage('')
  }

  async function handleSend() {
    if (!photo) return
    setSending(true)
    setMessage('')
    try {
      const receipt = await sendPhoto(photo.file)
      setMessage(`Photo received (${Math.ceil(receipt.size_bytes / 1024)} KB).`)
    } catch (error) {
      setMessage(
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : 'Could not reach the backend. Try again.',
      )
    } finally {
      setSending(false)
    }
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
          disabled={sending}
          className="w-full rounded-xl bg-slate-900 p-5 text-xl font-bold text-white disabled:opacity-50"
        >
          Open camera
        </button>
      )}
      <PhotoInput onPhoto={handlePhoto} disabled={sending} />
      {photo && (
        <>
          <img src={photo.url} alt="Your selected photo" className="w-full rounded-xl" />
          <button
            type="button"
            onClick={handleSend}
            disabled={sending}
            className="w-full rounded-xl bg-blue-800 p-5 text-xl font-bold text-white disabled:opacity-50"
          >
            {sending ? 'Sending...' : 'Send photo'}
          </button>
        </>
      )}
      <p role="status" className="text-lg font-semibold">{message}</p>
    </main>
  )
}
