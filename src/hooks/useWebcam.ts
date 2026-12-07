import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

export type FacingMode = 'user' | 'environment'

export function useWebcam(videoRef: RefObject<HTMLVideoElement | null>) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [facingMode, setFacingMode] = useState<FacingMode>('user')
  const [error, setError] = useState<string | null>(null)
  const [isStarting, setIsStarting] = useState(false)
  const streamRef = useRef<MediaStream | null>(null)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setStream(null)
  }, [])

  const start = useCallback(async (mode: FacingMode = facingMode) => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is not available in this browser. Try a secure context such as localhost or HTTPS.')
      return
    }

    stop()
    setError(null)
    setIsStarting(true)
    setFacingMode(mode)

    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: mode } },
      })
      streamRef.current = nextStream
      setStream(nextStream)
    } catch (reason) {
      const name = reason instanceof DOMException ? reason.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        setError('Camera permission was denied. Allow camera access in your browser settings, then try again.')
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
        setError('No camera was found. Connect a camera and try again.')
      } else {
        setError('The camera could not be started. Check that it is connected and not being used by another app.')
      }
    } finally {
      setIsStarting(false)
    }
  }, [facingMode, stop])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.srcObject = stream
    if (stream) {
      void video.play().catch(() => {
        setError('The camera stream could not be played. Try restarting the camera.')
      })
    }
  }, [stream, videoRef])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  return { error, facingMode, isRunning: stream !== null, isStarting, setFacingMode, start, stop }
}
