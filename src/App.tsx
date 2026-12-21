import { useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, Settings as SettingsIcon, ChevronLeft, ChevronRight, Check, Bookmark, Sparkles } from 'lucide-react'
import { lessons } from './data/lessons'
import provenance from './data/provenance.json'
import { allExamples, availableLessons, curriculum, getProgress } from './lib/learning'
import type { Example, Settings } from './lib/learning'
import { useLearning } from './hooks/useLearning'
import { useNativeApp } from './hooks/useNativeApp'
import { LessonPath } from './components/LessonPath'
import { WordPractice } from './components/WordPractice'
import { WordHelp } from './components/WordHelp'
import { SettingsPanel } from './components/SettingsPanel'
import { Modal } from './components/Modal'
import { AlphabetLearning } from './components/AlphabetLearning'
import { letterSteps } from './data/alphabet'
import type { LetterStep } from './data/alphabet'

function App() {
  const { state, setState, storageError, replaceState, teacher, selectStudent, addStudent, backup, restoreBackup, progressAvailable } = useLearning()
  const [menu, setMenu] = useState<'lessons' | 'practice' | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [finished, setFinished] = useState(false)
  const [milestone, setMilestone] = useState<number | null>(null)
  const [nativeActive, setNativeActive] = useState(true)
  const [nativeError, setNativeError] = useState('')
  const [notice, setNotice] = useState('')
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  useNativeApp({
    onPause: () => setNativeActive(false),
    onResume: () => setNativeActive(true),
    onError: reason => setNativeError(`A device feature could not be opened. ${reason instanceof Error ? reason.message : 'Please reopen the app.'}`),
  })
  const lesson = lessons.find(l => l.id === state.lesson)!
  const lessonIndex = availableLessons.indexOf(lesson)
  const index = state.positions[lesson.id] ?? 0
  const examples = curriculum[lesson.id]
  const total = examples.length
  const example = examples[index]
  const exampleLabel = example.words.length > 1 ? 'Example' : 'Word'
  const review = allExamples.filter(e => state.review.includes(e.id))
  const progress = getProgress(state.mastered)
  const modalOpen = menu !== null || settingsOpen || helpOpen || aboutOpen || finished || milestone !== null
  const learningLetters = state.letters.active
  const letterStepIndex = letterSteps.findIndex(step => step.id === state.letters.step)
  const activeStudent = teacher.students.find(student => student.id === teacher.activeStudentId)!

  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.classList.toggle('dark', state.settings.theme === 'dark' || state.settings.theme === 'system' && query.matches)
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [state.settings.theme])

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', state.settings.reducedMotion)
  }, [state.settings.reducedMotion])

  const selectLesson = useCallback((id: string) => {
    setState(prev => ({ ...prev, lesson: id, letters: { ...prev.letters, active: false } }))
    setMenu(null)
    setFinished(false)
    setNotice('')
  }, [setState])
  const selectLetters = useCallback((step: LetterStep) => {
    setState(prev => ({ ...prev, letters: { ...prev.letters, active: true, step } }))
    setMenu(null)
    setFinished(false)
    setNotice('')
  }, [setState])
  const completeLetters = useCallback(() => {
    setState(prev => prev.letters.completed.includes(prev.letters.step) ? prev : ({
      ...prev, letters: { ...prev.letters, completed: [...prev.letters.completed, prev.letters.step] },
    }))
  }, [setState])
  const nextLetters = useCallback(() => {
    const nextStep = letterSteps[letterStepIndex + 1]
    setState(prev => ({
      ...prev,
      ...(nextStep ? {} : { lesson: 'fatha' }),
      letters: {
        active: !!nextStep, step: nextStep?.id ?? prev.letters.step,
        completed: prev.letters.step === 'name-quiz' || prev.letters.step === 'shape-quiz' || prev.letters.completed.includes(prev.letters.step)
          ? prev.letters.completed : [...prev.letters.completed, prev.letters.step],
      },
    }))
  }, [letterStepIndex, setState])
  const navigate = useCallback((position: number) => {
    if (position < 0 || position >= total) return
    setState(prev => ({ ...prev, positions: { ...prev.positions, [prev.lesson]: position } }))
    setNotice('')
  }, [setState, total])
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState(prev => ({ ...prev, settings: { ...prev.settings, ...patch } }))
  }, [setState])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  const closeMenu = useCallback(() => setMenu(null), [])
  const closeHelp = useCallback(() => setHelpOpen(false), [])
  const closeAbout = useCallback(() => setAboutOpen(false), [])
  const closeFinished = useCallback(() => setFinished(false), [])
  const closeMilestone = useCallback(() => {
    setMilestone(null)
    if (finished) {
      setFinished(false)
      setMenu('lessons')
    }
  }, [finished])
  const openAbout = useCallback(() => { setSettingsOpen(false); setAboutOpen(true) }, [])
  const chooseStudent = useCallback((id: string) => {
    selectStudent(id)
    setFinished(false)
    setMilestone(null)
    setNotice('')
  }, [selectStudent])
  const createStudent = useCallback((name: string) => {
    addStudent(name)
    setFinished(false)
    setMilestone(null)
    setNotice('')
  }, [addStudent])

  const next = useCallback(() => {
    const nextLesson = index === total - 1 ? availableLessons[lessonIndex + 1] : undefined
    const mastered = state.mastered.includes(example.id) ? state.mastered : [...state.mastered, example.id]
    const reached = Math.floor(getProgress(mastered).percentage / 10) * 10
    const celebrate = reached > getProgress(state.mastered).percentage && !state.milestones.includes(reached)
    setState(prev => ({
      ...prev,
      lesson: nextLesson?.id ?? prev.lesson,
      mastered: prev.mastered.includes(example.id) ? prev.mastered : [...prev.mastered, example.id],
      review: prev.review.filter(id => id !== example.id),
      milestones: celebrate && !prev.milestones.includes(reached) ? [...prev.milestones, reached] : prev.milestones,
      positions: {
        ...prev.positions, [lesson.id]: Math.min(index + 1, total - 1),
        ...(nextLesson ? { [nextLesson.id]: 0 } : {}),
      },
    }))
    setNotice('')
    if (celebrate) setMilestone(reached)
    if (index === total - 1 && !nextLesson) setFinished(true)
  }, [setState, example.id, lesson.id, lessonIndex, index, total, state.mastered, state.milestones])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (learningLetters || modalOpen || event.altKey || event.ctrlKey || event.metaKey
        || event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement
        || event.target instanceof HTMLTextAreaElement) return
      if (event.key === 'ArrowLeft') { event.preventDefault(); next() }
      if (event.key === 'ArrowRight' && index > 0) { event.preventDefault(); navigate(index - 1) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, learningLetters, modalOpen, navigate, next])

  const saveReview = () => {
    const saved = state.review.includes(example.id)
    setState(prev => ({
      ...prev, review: saved ? prev.review.filter(id => id !== example.id) : [...prev.review, example.id],
      mastered: saved ? prev.mastered : prev.mastered.filter(id => id !== example.id),
    }))
    setNotice(saved ? 'Removed from practice.' : 'Saved. You can try it again any time.')
  }
  const openReview = (item: Example) => {
    const target = lessons.find(l => curriculum[l.id].some(e => e.id === item.id))!
    setState(prev => ({ ...prev, lesson: target.id, letters: { ...prev.letters, active: false }, positions: { ...prev.positions, [target.id]: curriculum[target.id].findIndex(e => e.id === item.id) } }))
    setMenu(null)
    setNotice('')
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to learning</a>
      <header className="reader-header">
        <div className="reader-brand min-w-0"><img className="brand-mark" src="/icon-192.png" alt="Bidayah in Arabic" /><span className="truncate">Bidayah <span className="font-normal text-[var(--muted)]">{teacher.students.length > 1 ? <>· <bdi title={activeStudent.name}>{activeStudent.name}</bdi></> : 'by Al-Qari'}</span></span></div>
        <button className="icon-button" onClick={event => { event.currentTarget.focus(); setSettingsOpen(true) }} aria-label="Open settings"><SettingsIcon size={22} strokeWidth={1.7} /></button>
      </header>
      {storageError && <p role="alert" className="storage-warning">{storageError}</p>}
      {nativeError && <p role="alert" className="storage-warning">{nativeError}</p>}
      <main id="main-content" className={`reader-main${learningLetters ? ' alphabet-main' : ''}`} tabIndex={-1}
        onTouchStart={event => {
          touchStart.current = null
          if (learningLetters || event.touches.length !== 1 || event.target instanceof Element && event.target.closest('button, a')) return
          const touch = event.touches[0]
          touchStart.current = { x: touch.clientX, y: touch.clientY }
        }}
        onTouchEnd={event => {
          const start = touchStart.current
          touchStart.current = null
          if (!start || modalOpen || event.touches.length > 0 || event.changedTouches.length !== 1) return
          const touch = event.changedTouches[0]
          const dx = touch.clientX - start.x
          const dy = touch.clientY - start.y
          if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return
          if (dx > 0) next()
          else if (index > 0) navigate(index - 1)
        }}
        onTouchCancel={() => { touchStart.current = null }}>
        {learningLetters ? <AlphabetLearning key={`${teacher.activeStudentId}-${state.letters.step}`} step={state.letters.step} fontSize={state.settings.fontSize} onComplete={completeLetters} />
          : <WordPractice key={`${teacher.activeStudentId}-${example.id}-${state.settings.speed}-${state.settings.repeat}`} example={example} lesson={lesson} settings={state.settings} suspended={modalOpen || !nativeActive} rulePercentage={progress.percentage} onProgress={() => setMenu('lessons')} onHelp={() => setHelpOpen(true)} />}
        <span className="sr-only" aria-live="polite">{learningLetters ? `${letterSteps[letterStepIndex].title}. Step ${letterStepIndex + 1} of ${letterSteps.length}.` : `${exampleLabel} ${index + 1} of ${total}. ${lesson.title}.`}</span>
      </main>
      <footer className="reader-toolbar">
        <div className="reader-toolbar-inner">
          <button className="reader-nav-button reader-next" onClick={learningLetters ? nextLetters : next}
            aria-label={learningLetters ? 'Next letters activity' : 'Next word'}>
            <ChevronLeft size={23} /><span>{learningLetters ? 'Continue' : 'Next'}</span></button>
          <button className="reader-menu-button" onClick={event => { event.currentTarget.focus(); setMenu('lessons') }} aria-label="Choose lesson">
            <span className="flex items-center justify-center gap-2"><BookOpen size={17} />Lessons</span>
            <span className="reader-counter">{learningLetters ? `Letters ${letterStepIndex + 1} of ${letterSteps.length}` : `${exampleLabel} ${index + 1} of ${total}`}</span>
          </button>
          <button className="reader-nav-button" disabled={learningLetters ? letterStepIndex === 0 : index === 0}
            onClick={() => learningLetters ? selectLetters(letterSteps[letterStepIndex - 1].id) : navigate(index - 1)}
            aria-label={learningLetters ? 'Previous letters activity' : 'Previous word'}><span>Back</span><ChevronRight size={23} /></button>
        </div>
      </footer>

      {menu && <Modal title="Your Bidayah" onClose={closeMenu} sheet>
        <div className="menu-tabs" role="tablist" aria-label="Reader menu" onKeyDown={event => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
          event.preventDefault()
          const tab = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : menu === 'lessons' ? 1 : 0
          setMenu(tab === 0 ? 'lessons' : 'practice')
          event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[tab]?.focus()
        }}>
          <button role="tab" id="lessons-tab" tabIndex={menu === 'lessons' ? 0 : -1} aria-controls="lessons-panel" aria-selected={menu === 'lessons'} onClick={() => setMenu('lessons')}>Lessons</button>
          <button role="tab" id="practice-tab" tabIndex={menu === 'practice' ? 0 : -1} aria-controls="practice-panel" aria-selected={menu === 'practice'} onClick={() => setMenu('practice')}>Practice{review.length > 0 && <span className="count-badge">{review.length}</span>}</button>
        </div>
        {menu === 'lessons' ? <div role="tabpanel" id="lessons-panel" aria-labelledby="lessons-tab"><LessonPath state={state} onSelect={selectLesson} onSelectLetters={selectLetters} /></div>
          : <div role="tabpanel" id="practice-panel" aria-labelledby="practice-tab">
            {review.length === 0 ? <div className="practice-empty"><Bookmark size={36} strokeWidth={1.3} /><h2>No saved words yet</h2><p>Open Help on a tricky word and tap “Practise this later”.</p></div>
              : <div className="grid gap-3 pt-5 sm:grid-cols-2">{review.map(item => <button className="review-card" key={item.id} onClick={() => openReview(item)}><span className="font-arabic block text-[38px] leading-[1.8]" lang="ar" dir="rtl">{item.words.map(w => w.text).join(' ')}</span><span className="mt-2 flex items-center justify-between text-sm text-[var(--muted)]">Try again<ChevronRight size={18} /></span></button>)}</div>}
          </div>}
      </Modal>}
      {helpOpen && <WordHelp example={example} lesson={lesson} saved={state.review.includes(example.id)} onSave={saveReview} onClose={closeHelp} />}
      {notice && helpOpen && <span className="sr-only" role="status">{notice}</span>}
      {settingsOpen && <SettingsPanel state={state} onUpdate={updateSettings} onReplace={replaceState} onClose={closeSettings} onAbout={openAbout}
        backup={backup} onRestore={restoreBackup} onSelectStudent={chooseStudent} onAddStudent={createStudent} progressAvailable={progressAvailable} />}
      {milestone !== null && <Modal title={`${milestone}% complete!`} onClose={closeMilestone} sheet>
        <div className="finish-message"><span><Sparkles size={35} strokeWidth={1.5} /></span>
          <h2>{milestone === 100 ? 'You did it!' : 'Look how far you’ve come!'}</h2>
          <p>{milestone === 100 ? 'Congratulations! You’ve completed every rule example. Keep growing with mixed words and sentences.'
            : milestone >= 50 ? 'Every small step is making you a stronger reader. Keep going at your own pace.'
              : 'A beautiful beginning! Keep taking it one word at a time.'}</p>
        </div>
        <button className="primary-button w-full justify-center" onClick={closeMilestone}>{milestone === 100 ? 'Keep practising' : 'Keep going'}<ChevronLeft size={19} /></button>
      </Modal>}
      {finished && milestone === null && <Modal title="Lovely reading" onClose={closeFinished} sheet>
        <div className="finish-message"><span><Sparkles size={35} strokeWidth={1.5} /></span><h2>You reached the last word.</h2><p>Choose a lesson to keep practising at your own pace.</p></div>
        <div className="space-y-3">
          <button className="primary-button w-full justify-center" onClick={() => { setFinished(false); setMenu('lessons') }}>Choose a lesson<BookOpen size={19} /></button>
          <button className="secondary-button w-full justify-center" onClick={() => { navigate(0); setFinished(false) }}>Read this lesson again</button>
        </div>
      </Modal>}
      {aboutOpen && <Modal title="For parents & teachers" onClose={closeAbout} sheet>
        <div className="parent-notes">
          <h3>A slower beginning</h3>
          <p>Begin with the 28 Arabic letters, mixed recognition and start, middle and end shapes. Two matching quizzes connect letters to their names and joined shapes to standalone letters. Drag cards, tap both matches, or use Tab and Enter. Six letters (alif, dal, dhal, ra, zay and waw) do not join to the next letter; middle and end models show a joining previous neighbour.</p>
          <p>Then explore {availableLessons.length} reading steps with {allExamples.length} Quran examples. Start with fatha only, then kasra, then dhamma. Progress through longer words and connected rules, then practise advanced words and short complete verses. The next lesson opens automatically after its last example.</p>
          <p>Rules that cross a word boundary include two adjacent Quran words. Their recitation is greyed out: separate word clips do not model joined reading. Sentence practice uses complete verse recordings by Sheikh Mahmoud Khalil Al-Husary (Muallim). Practise connected reading with a qualified teacher.</p>
          <p>Next records an example as read; it is not an assessment of pronunciation. Your percentage counts distinct rule examples read, not repeated taps. Mixed words and sentences are extra practice and do not affect it. The progress card shows the rule totals, with a celebration at each new 10% milestone. Save tricky words through Help. Progress stays on this device; export a backup in Settings to move it.</p>
          <h3>Listen with care</h3>
          <p>Word recordings use the Quran.com word-location convention, not the legacy API audio offsets, which can count pause symbols and point at a different word.</p>
          <p>Word clips do not model continuous recitation across words, and may use stopping endings. Use a qualified teacher and the full verse for connected tajweed, tanween endings and stopping practice. Slowing audio and transliteration are aids, not exact phonetic instruction.</p>
          <h3>Sources</h3>
          <p>Text, meanings, transliterations and recordings: <a className="text-link" href="https://api-docs.quran.com/" target="_blank" rel="noopener noreferrer">Quran.com</a>. Selection uses annotated Uthmani text and explicit letter checks. Generated {provenance.generated}; {provenance.excludedVerses.length} verses with inconsistent source tokenization were excluded. Learning cards remove pause/recitation annotation signs; original spelling and verse links are in each word’s Help panel.</p>
          <p>Quran font: KFGQPC Hafs Uthmanic Script, supplied unchanged. <a className="text-link" href="/fonts/LICENSE.txt" target="_blank" rel="noopener noreferrer">Font license and source</a>.</p>
          <p>Rule explanations follow commonly taught Hafs guidance; counts depend on the transmitted route. <a className="text-link" href="https://mushafshamil.com/en/tajweed/" target="_blank" rel="noopener noreferrer">Tajweed reference</a>. Teacher review is recommended before classroom use. Alphabet names distinguish Ḥa / Ha and Ta / Ṭa; transliteration is a visual aid, not pronunciation instruction. Learn the sounds with a teacher.</p>
          <h3>Made for a quiet practice</h3>
          <p>No microphone, sign-in, advertisements, timer or leaderboard. Recordings and external source links need internet. The Quran font, lesson text and letter building are bundled with the app.</p>
          <p className="flex items-center gap-2"><Check size={18} />Your pace. One word at a time.</p>
        </div>
      </Modal>}
    </div>
  )
}

export default App
