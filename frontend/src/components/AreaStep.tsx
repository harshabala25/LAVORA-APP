import { useEffect, useState } from 'react'
import { diagnosePhoto, type Diagnosis } from '../api'
import type { Area } from '../areas'
import type { Car } from '../car'
import { AreaTips } from './AreaTips'
import { CameraCapture } from './CameraCapture'
import { DiagnosisCard } from './DiagnosisCard'
import { PhotoInput } from './PhotoInput'

type Props = {
  area: Area
  car: Car
  result?: Diagnosis
  isFirst: boolean
  isLast: boolean
  onResult: (result: Diagnosis) => void
  onBack: () => void
  onNext: () => void
}

type Photo = { file: File; url: string }

export function AreaStep({
  area,
  car,
  result,
  isFirst,
  isLast,
  onResult,
  onBack,
  onNext,
}: Props) {
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [checked, setChecked] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.url)
  }, [photo])

  function handlePhoto(file: File) {
    setPhoto({ file, url: URL.createObjectURL(file) })
    setChecked(false)
    setCameraOpen(false)
    setError('')
  }

  async function handleCheck() {
    if (!photo) return
    setSending(true)
    setChecked(false)
    setError('')
    try {
      onResult(await diagnosePhoto(photo.file, area.id, car, question))
      setChecked(true)
    } catch (cause) {
      setError(
        cause instanceof Error && !(cause instanceof TypeError)
          ? cause.message
          : 'Could not reach the backend. Try again.',
      )
    } finally {
      setSending(false)
    }
  }

  // Hide a saved result while a newer photo is waiting to be checked.
  const visibleResult = !photo || checked ? result : undefined

  return (
    <>
      <AreaTips area={area} />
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
          <img src={photo.url} alt={`Your ${area.name} photo`} className="w-full rounded-xl" />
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
            onClick={handleCheck}
            disabled={sending}
            className="w-full rounded-xl bg-blue-800 p-5 text-xl font-bold text-white disabled:opacity-50"
          >
            {sending ? 'Checking photo...' : 'Check photo'}
          </button>
        </>
      )}
      <p role="status" className="text-lg font-semibold">{error}</p>
      {visibleResult && <DiagnosisCard diagnosis={visibleResult} />}
      <nav aria-label="Checklist" className="flex gap-3">
        {!isFirst && (
          <button
            type="button"
            onClick={onBack}
            disabled={sending}
            className="flex-1 rounded-xl border-2 border-slate-900 p-4 text-lg font-bold disabled:opacity-50"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={onNext}
          disabled={sending}
          className="flex-1 rounded-xl border-2 border-slate-900 p-4 text-lg font-bold disabled:opacity-50"
        >
          {result ? (isLast ? 'Finish' : 'Next area') : 'Skip'}
        </button>
      </nav>
    </>
  )
}
