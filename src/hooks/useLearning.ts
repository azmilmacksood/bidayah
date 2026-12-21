import { useCallback, useEffect, useState } from 'react'
import { addStudent as addToBook, createStudentBook, getStudentBackup, parseStudentBook, selectStudent as selectFromBook } from '../lib/students'
import type { LearningState } from '../lib/learning'
import type { SetStateAction } from 'react'

const storageKey = 'qaida-al-qari:v1'

function load() {
  try {
    const saved = localStorage.getItem(storageKey)
    return { book: saved === null ? createStudentBook() : parseStudentBook(JSON.parse(saved)), error: '', found: saved !== null }
  } catch (error) {
    return {
      book: createStudentBook(),
      found: false,
      error: `Your saved progress could not be opened. It has not been overwritten. ${error instanceof Error ? error.message : 'Storage is unavailable.'}`,
    }
  }
}

export function useLearning() {
  const [loaded] = useState(load)
  const [book, setBook] = useState(loaded.book)
  const [storageError, setStorageError] = useState(loaded.error)
  const [allowSave, setAllowSave] = useState(!loaded.error)

  useEffect(() => {
    if (allowSave) return
    let active = true
    const recover = () => {
      if (!active) return
      const restored = load()
      if (restored.error || !restored.found) return
      setBook(restored.book)
      setStorageError('')
      setAllowSave(true)
    }
    const onStorage = (event: StorageEvent) => { if (event.key === storageKey) recover() }
    queueMicrotask(recover)
    window.addEventListener('focus', recover)
    window.addEventListener('storage', onStorage)
    return () => {
      active = false
      window.removeEventListener('focus', recover)
      window.removeEventListener('storage', onStorage)
    }
  }, [allowSave])

  useEffect(() => {
    if (!allowSave) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(getStudentBackup(book)))
    } catch {
      // The visible warning is important: private browsing can disallow writes.
      // Do not report progress as saved when the browser rejected it.
      queueMicrotask(() => setStorageError('This browser cannot save progress. Keep this tab open or export a backup in Settings.'))
    }
  }, [book, allowSave])

  const setState = useCallback((next: SetStateAction<LearningState>) => {
    setBook(prev => ({ ...prev, state: typeof next === 'function' ? next(prev.state) : next }))
  }, [])

  const replaceState = useCallback((next: LearningState) => {
    setBook(prev => ({ ...prev, state: next }))
    setAllowSave(true)
    setStorageError('')
  }, [])

  const selectStudent = useCallback((id: string) => {
    setBook(selectFromBook(book, id))
  }, [book])

  const addStudent = useCallback((name: string) => {
    if (!allowSave) throw new Error('Recover your saved progress before adding a student.')
    setBook(addToBook(book, name, crypto.randomUUID()))
  }, [book, allowSave])

  const restoreBackup = useCallback((value: unknown) => {
    const restored = parseStudentBook(value)
    if (value && typeof value === 'object' && 'version' in value && value.version === 5) setBook(restored)
    else setBook(prev => ({ ...prev, state: restored.state }))
    setAllowSave(true)
    setStorageError('')
  }, [])

  return {
    state: book.state, setState, storageError, replaceState,
    teacher: book.teacher, selectStudent, addStudent, backup: getStudentBackup(book), restoreBackup, progressAvailable: allowSave,
  }
}
