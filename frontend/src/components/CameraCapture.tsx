import { useEffect, useRef, useState } from 'react'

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
    <section className="space-y-3">
      {error ? (
        <p role="alert" className="font-semibold text-red-800">{error}</p>
      ) : (
        <>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            className="w-full rounded-xl bg-black"
          />
          <button
            type="button"
            onClick={capture}
            disabled={!ready}
            className="w-full rounded-xl bg-slate-900 p-5 text-xl font-bold text-white disabled:opacity-50"
          >
            Take photo
          </button>
        </>
      )}
      <button type="button" onClick={onClose} className="w-full p-4 text-lg underline">
        Close camera
      </button>
    </section>
  )
}
