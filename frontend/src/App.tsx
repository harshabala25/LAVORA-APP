import { useEffect, useState } from 'react'
import { diagnosePhoto, getHealth, type Diagnosis } from './api'
import { AREAS, type AreaId } from './areas'
import { AreaTips } from './components/AreaTips'
import { CameraCapture } from './components/CameraCapture'
import { DiagnosisCard } from './components/DiagnosisCard'
import { PhotoInput } from './components/PhotoInput'

type Photo = { file: File; url: string }

export default function App() {
  const [status, setStatus] = useState('Contacting backend...')
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [area, setArea] = useState<AreaId>('exterior')
  const [question, setQuestion] = useState('')
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(null)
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
    setDiagnosis(null)
  }

  async function handleSend() {
    if (!photo) return
    setSending(true)
    setMessage('')
    setDiagnosis(null)
    try {
      setDiagnosis(await diagnosePhoto(photo.file, area, question))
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
      <label className="block text-lg font-semibold">
        Area
        <select
          value={area}
          onChange={(event) => {
            setArea(event.target.value as AreaId)
            setDiagnosis(null)
          }}
          disabled={sending}
          className="mt-1 block w-full rounded-xl border-2 border-slate-900 bg-white p-4"
        >
          {AREAS.map(({ id, name }) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </select>
      </label>
      <AreaTips area={AREAS.find(({ id }) => id === area)!} />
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
          <label className="block text-lg font-semibold">
            Question (optional)
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              disabled={sending}
              maxLength={500}
              rows={2}
              className="mt-1 block w-full rounded-xl border-2 border-slate-900 p-4 font-normal"
            />
          </label>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending}
            className="w-full rounded-xl bg-blue-800 p-5 text-xl font-bold text-white disabled:opacity-50"
          >
            {sending ? 'Checking photo...' : 'Check photo'}
          </button>
        </>
      )}
      <p role="status" className="text-lg font-semibold">{message}</p>
      {diagnosis && <DiagnosisCard diagnosis={diagnosis} />}
    </main>
  )
}
