'use client'

import jsQR from 'jsqr'
import { useEffect, useRef, useState } from 'react'

const SCAN_EVERY_MS = 150
const PAUSE_AFTER_ERROR_MS = 1500
const MAX_SIDE = 800

function readQr(source: CanvasImageSource, width: number, height: number, canvas: HTMLCanvasElement) {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context || !canvas.width || !canvas.height) return null
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
  return jsQR(data, canvas.width, canvas.height)?.data || null
}

const CORNERS = [
  'left-0 top-0 rounded-tl-2xl border-l-[6px] border-t-[6px]',
  'right-0 top-0 rounded-tr-2xl border-r-[6px] border-t-[6px]',
  'bottom-0 left-0 rounded-bl-2xl border-b-[6px] border-l-[6px]',
  'bottom-0 right-0 rounded-br-2xl border-b-[6px] border-r-[6px]',
]

type Props = {
  /** Resolves to true when the code was accepted; otherwise scanning continues. */
  onCode: (code: string) => Promise<boolean>
}

export function Scanner({ onCode }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [cameraFailed, setCameraFailed] = useState(false)
  const [photoError, setPhotoError] = useState('')

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    let stream: MediaStream | undefined
    const canvas = document.createElement('canvas')

    async function tick() {
      const video = videoRef.current
      let wait = SCAN_EVERY_MS
      if (video && video.readyState >= video.HAVE_CURRENT_DATA) {
        const code = readQr(video, video.videoWidth, video.videoHeight, canvas)
        if (code) {
          if (await onCode(code)) return
          wait = PAUSE_AFTER_ERROR_MS
        }
      }
      if (!stopped) timer = setTimeout(tick, wait)
    }

    async function start() {
      try {
        // mediaDevices is missing when the page is not on HTTPS or localhost.
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
        if (stopped || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        tick()
      } catch {
        if (!stopped) setCameraFailed(true)
      }
    }

    start()
    return () => {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [onCode])

  async function onPhoto(file: File | undefined) {
    if (!file) return
    setPhotoError('')
    try {
      const image = await createImageBitmap(file)
      const code = readQr(image, image.width, image.height, document.createElement('canvas'))
      image.close()
      if (code) await onCode(code)
      else setPhotoError('No QR code found in the photo. Move closer and try again.')
    } catch {
      setPhotoError('This photo could not be read. Please try again.')
    }
  }

  if (cameraFailed) {
    return (
      <div className="flex flex-col gap-4 rounded-2xl border-4 border-sun p-5">
        <p>The live camera is not available. Allow camera access, or take a photo of the code.</p>
        <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-full bg-sun px-6 font-display text-xl font-bold text-ink focus-within:outline focus-within:outline-4 focus-within:outline-white">
          Take a photo
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(event) => {
              onPhoto(event.target.files?.[0])
              event.target.value = ''
            }}
          />
        </label>
        {photoError && <p role="alert">{photoError}</p>}
      </div>
    )
  }

  return (
    <>
      <div className="relative h-[440px] overflow-hidden rounded-[22px] bg-[#0A1B30]">
        <video ref={videoRef} muted playsInline className="size-full object-cover" />
        <div className="absolute left-1/2 top-1/2 size-[270px] -translate-x-1/2 -translate-y-1/2">
          {CORNERS.map((corner) => (
            <span key={corner} className={`absolute size-11 border-sun ${corner}`} />
          ))}
        </div>
      </div>
      <p className="text-center text-xl">Point the camera at the QR on the customer&apos;s phone.</p>
    </>
  )
}
