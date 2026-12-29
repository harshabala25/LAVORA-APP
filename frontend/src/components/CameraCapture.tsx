import { useEffect, useRef, useState } from 'react'
import { ActionBar } from './ActionBar'
import { primaryButton, secondaryButton } from './buttonStyles'
import { PhotoInput } from './PhotoInput'

type Props = { onPhoto: (photo: File) => void; onClose: () => void }

export function CameraCapture({ onPhoto, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let stream: MediaStream | undefined

    async function start() {
      try {
        // mediaDevices is undefined unless the page is on HTTPS or localhost.
        if (!navigator.mediaDevices) throw new Error('Camera unavailable')
        const opened = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
          audio: false,
        })
        if (cancelled) {
          opened.getTracks().forEach((track) => track.stop())
          return
        }
        stream = opened
        if (videoRef.current) videoRef.current.srcObject = opened
      } catch {
        if (!cancelled) {
          setError('Could not open the camera. Allow camera access, or upload a photo instead.')
        }
      }
    }

    void start()
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  function capture() {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')?.drawImage(video, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (blob) onPhoto(new File([blob], 'capture.jpg', { type: 'image/jpeg' }))
        else setError('Could not take the photo. Try again, or upload one instead.')
      },
      'image/jpeg',
      0.9,
    )
  }

  return (
    <>
      <div className="flex-1 p-4">
        {!error && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            className="max-h-[60dvh] w-full rounded-lg bg-ink"
          />
        )}
      </div>
      <ActionBar
        error={error}
        primary={
          !error && (
            <button type="button" onClick={capture} disabled={!ready} className={primaryButton}>
              Take photo
            </button>
          )
        }
      >
        <button type="button" onClick={onClose} className={secondaryButton}>
          Close
        </button>
        <PhotoInput onPhoto={onPhoto} />
      </ActionBar>
    </>
  )
}
