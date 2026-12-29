import { useEffect, useState } from 'react'
import { createScan, errorMessage, type Diagnosis } from '../api'
import type { Area } from '../areas'
import type { Car } from '../car'
import { ActionBar } from './ActionBar'
import { AreaTips } from './AreaTips'
import { primaryButton, secondaryButton } from './buttonStyles'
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
      onResult(await createScan(car.id, area.id, photo.file, question))
      setChecked(true)
      window.scrollTo(0, 0)
    } catch (cause) {
      setError(errorMessage(cause))
    } finally {
      setSending(false)
    }
  }

  // Hide a saved result while a newer photo is waiting to be checked.
  const visibleResult = !photo || checked ? result : undefined

  if (cameraOpen) {
    return <CameraCapture onPhoto={handlePhoto} onClose={() => setCameraOpen(false)} />
  }

  const retake = () => setCameraOpen(true)
  const backButton = !isFirst && (
    <button type="button" onClick={onBack} disabled={sending} className={secondaryButton}>
      Back
    </button>
  )
  const nextLabel = result ? (isLast ? 'Finish' : 'Next area') : 'Skip'

  if (visibleResult) {
    // An unclear photo needs a retake first, so that becomes the main action.
    const unclear = visibleResult.urgency === 'unknown'
    const next = (
      <button
        type="button"
        onClick={onNext}
        className={unclear ? secondaryButton : primaryButton}
      >
        {nextLabel}
      </button>
    )
    const again = (
      <button
        type="button"
        onClick={retake}
        className={unclear ? primaryButton : secondaryButton}
      >
        Retake photo
      </button>
    )
    return (
      <>
        <div className="flex-1 space-y-6 pb-6">
          <DiagnosisCard areaName={area.name} diagnosis={visibleResult} />
          {photo && (
            <img
              src={photo.url}
              alt={`Your ${area.name} photo`}
              className="mx-auto w-[calc(100%-2rem)] rounded-lg"
            />
          )}
        </div>
        <ActionBar primary={unclear ? again : next}>
          {backButton}
          {unclear ? next : again}
        </ActionBar>
      </>
    )
  }

  return (
    <>
      <div className="flex-1 space-y-6 px-4 py-6">
        <AreaTips area={area} showDiagram={!photo} />
        {photo && (
          <>
            <img
              src={photo.url}
              alt={`Your ${area.name} photo`}
              className="max-h-[40dvh] w-full rounded-lg object-cover"
            />
            <label className="block font-semibold">
              Question (optional)
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                disabled={sending}
                maxLength={500}
                rows={2}
                className="mt-2 block w-full rounded-md border border-line bg-surface px-4 py-2 font-normal"
              />
            </label>
          </>
        )}
      </div>
      <ActionBar
        error={error}
        primary={
          photo ? (
            <button
              type="button"
              onClick={handleCheck}
              disabled={sending}
              className={primaryButton}
            >
              {sending ? 'Checking photo...' : 'Check photo'}
            </button>
          ) : (
            <button type="button" onClick={retake} className={primaryButton}>
              Open camera
            </button>
          )
        }
      >
        {backButton}
        {photo ? (
          <button type="button" onClick={retake} disabled={sending} className={secondaryButton}>
            Retake
          </button>
        ) : (
          <PhotoInput onPhoto={handlePhoto} />
        )}
        <button type="button" onClick={onNext} disabled={sending} className={secondaryButton}>
          {nextLabel}
        </button>
      </ActionBar>
    </>
  )
}
