import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, RefreshCw, SwitchCamera } from 'lucide-react'
import { Modal } from './Modal'
import { Button } from './Button'
import { compressImage } from '@/utils/files'

interface CameraCaptureProps {
  open: boolean
  onClose: () => void
  /** Receives a JPEG data URL of the captured frame. */
  onCapture: (dataUrl: string) => void
  title?: string
}

/**
 * Opens the device camera with getUserMedia (works on laptops and phones over
 * localhost/HTTPS), shows a live preview, and returns a still photo.
 */
export function CameraCapture({ open, onClose, onCapture, title = 'Take a photo' }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [error, setError] = useState('')
  const [shot, setShot] = useState('')
  const [ready, setReady] = useState(false)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setReady(false)
  }, [])

  useEffect(() => {
    if (!open || shot) return
    let cancelled = false
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        window.isSecureContext
          ? 'This browser cannot show a live camera preview.'
          : 'Live preview needs HTTPS or localhost.'
      )
      return
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((t) => t.stop())
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().then(() => setReady(true)).catch(() => setReady(true))
        }
      })
      .catch((e: DOMException) => {
        setError(
          e.name === 'NotAllowedError'
            ? 'Camera permission was blocked. Allow camera access in the browser address bar and try again.'
            : e.name === 'NotFoundError'
              ? 'No camera was found on this device.'
              : 'Could not start the camera. Close other apps using it and try again.'
        )
      })
    return () => {
      cancelled = true
      stop()
    }
  }, [open, facing, shot, stop])

  const take = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height)
    setShot(canvas.toDataURL('image/jpeg', 0.85))
    stop()
  }

  const close = () => {
    stop()
    setShot('')
    onClose()
  }

  return (
    <Modal open={open} onClose={close} title={title} size="lg">
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-lg bg-black">
          {shot ? (
            <img src={shot} alt="Captured" className="mx-auto max-h-[60vh] w-full object-contain" />
          ) : (
            <video ref={videoRef} playsInline muted className="mx-auto max-h-[60vh] w-full object-contain" />
          )}
          {!shot && !ready && !error && (
            <p className="absolute inset-0 flex items-center justify-center text-sm text-white/80">Starting camera…</p>
          )}
        </div>
        {error && (
          <div className="space-y-2">
            <p className="text-sm text-red-500">{error}</p>
            {/* Native camera app: works on phones even without HTTPS / permissions for getUserMedia. */}
            <label className="inline-flex cursor-pointer items-center rounded-md bg-brand-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              <Camera className="mr-1 h-4 w-4" /> Open device camera
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (!f) return
                  compressImage(f, 1600, 0.85)
                    .then((url) => {
                      setError('')
                      setShot(url)
                    })
                    .catch((err: Error) => setError(err.message))
                }}
              />
            </label>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2">
          {shot ? (
            <Button variant="secondary" onClick={() => setShot('')}>
              <RefreshCw className="mr-1 h-4 w-4" /> Retake
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))} disabled={!!error}>
              <SwitchCamera className="mr-1 h-4 w-4" /> Switch camera
            </Button>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            {shot ? (
              <Button
                onClick={() => {
                  onCapture(shot)
                  close()
                }}
              >
                Use photo
              </Button>
            ) : (
              <Button onClick={take} disabled={!ready}>
                <Camera className="mr-1 h-4 w-4" /> Capture
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  )
}
