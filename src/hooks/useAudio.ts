import { useCallback, useEffect, useRef, useState } from 'react'
import type { Example, Settings } from '../lib/learning'

export function useAudio(example: Example, settings: Settings, suspended = false) {
  const available = example.words.length === 1 || Boolean(example.recitation)
  const active = useRef<HTMLAudioElement | null>(null)
  const generation = useRef(0)
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle')
  const [error, setError] = useState('')

  const stop = useCallback(() => {
    generation.current++
    if (active.current) {
      active.current.pause()
      active.current.removeAttribute('src')
      active.current.load()
      active.current = null
    }
    setStatus('idle')
  }, [])

  useEffect(() => () => {
    generation.current++
    active.current?.pause()
    active.current = null
    setStatus('idle')
  }, [example.id, settings.speed, settings.repeat, suspended])

  useEffect(() => {
    const onVisibilityChange = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [stop])

  const play = useCallback(() => {
    stop()
    setError('')
    if (!available) {
      setError('Recitation is unavailable for joined words. Read with your teacher.')
      return
    }
    setStatus('loading')
    const token = generation.current
    let index = 0
    const clips = Array.from({ length: settings.repeat }, () => example.recitation?.audio ?? example.words[0].audio)
    const next = () => {
      if (token !== generation.current) return
      if (index >= clips.length) {
        active.current = null
        setStatus('idle')
        return
      }
      const audio = new Audio(clips[index++])
      active.current = audio
      audio.playbackRate = settings.speed
      audio.preservesPitch = true
      const fail = () => {
        if (token !== generation.current) return
        stop()
        setError('Couldn’t play. Check your connection, then try again.')
      }
      audio.onended = next
      audio.onerror = fail
      audio.onpause = () => { if (!active.current || active.current === audio) setStatus('idle') }
      audio.onplaying = () => { if (token === generation.current) setStatus('playing') }
      void audio.play().catch(fail)
    }
    next()
  }, [example, available, settings.speed, settings.repeat, stop])

  return { available, status, error, play, stop }
}
