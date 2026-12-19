import { useCallback, useEffect, useState } from 'react'
import { initialState, parseState } from '../lib/learning'
import type { LearningState } from '../lib/learning'

const storageKey = 'qaida-al-qari:v1'

function load() {
  try {
    const saved = localStorage.getItem(storageKey)
    return { state: saved ? parseState(JSON.parse(saved)) : initialState, error: '' }
  } catch (error) {
    return {
      state: initialState,
      error: `Your saved progress could not be opened. It has not been overwritten. ${error instanceof Error ? error.message : 'Storage is unavailable.'}`,
    }
  }
}

export function useLearning() {
  const [loaded] = useState(load)
  const [state, setState] = useState<LearningState>(loaded.state)
  const [storageError, setStorageError] = useState(loaded.error)
  const [allowSave, setAllowSave] = useState(!loaded.error)

  useEffect(() => {
    if (!allowSave) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // The visible warning is important: private browsing can disallow writes.
      // Do not report progress as saved when the browser rejected it.
      queueMicrotask(() => setStorageError('This browser cannot save progress. Keep this tab open or export a backup in Settings.'))
    }
  }, [state, allowSave])

  const replaceState = useCallback((next: LearningState) => {
    setState(next)
    setAllowSave(true)
    setStorageError('')
  }, [])

  return { state, setState, storageError, replaceState }
}
