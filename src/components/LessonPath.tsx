import { Check, ChevronRight } from 'lucide-react'
import { lessons } from '../data/lessons'
import { curriculum, getProgress, ruleLessons } from '../lib/learning'
import type { LearningState } from '../lib/learning'
import { letterSteps } from '../data/alphabet'
import type { LetterStep } from '../data/alphabet'

export function LessonPath({ state, onSelect, onSelectLetters }: {
  state: LearningState; onSelect: (id: string) => void; onSelectLetters: (step: LetterStep) => void
}) {
  const progress = getProgress(state.mastered)
  const phases = [...new Set(lessons.map(l => l.phase))]
  return (
    <div className="flex h-full flex-col">
      <section className="progress-card" aria-label="Your progress">
        <div className="flex items-center justify-between gap-4"><h3>Your progress</h3><strong>{progress.percentage}%</strong></div>
        <div className="course-progress" role="progressbar" aria-label="Lesson completion" aria-valuenow={progress.percentage} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${progress.percentage}%` }} /></div>
        <p>{progress.completed} of {progress.total} examples completed</p>
        <p>{progress.completedLessons} of {ruleLessons.length} lessons completed</p>
      </section>
      <nav aria-label="Learning steps" className="path-scroll flex-1 overflow-y-auto pb-2">
        <div className="mb-5">
          <p className="eyebrow px-3 pt-1 pb-3">Learn the letters</p>
          {letterSteps.map((step, index) => {
            const selected = state.letters.active && state.letters.step === step.id
            const done = state.letters.completed.includes(step.id)
            return <button key={step.id} onClick={() => onSelectLetters(step.id)} aria-current={selected ? 'step' : undefined}
              className={`path-item ${selected ? 'path-active' : ''}`}>
              <span className={`step-number ${done ? 'step-done' : ''}`}>{done ? <Check size={14} /> : index + 1}</span>
              <span className="min-w-0 flex-1 text-left text-[15px] font-medium">{step.title}</span>
              {selected && <ChevronRight size={14} />}
            </button>
          })}
        </div>
        {phases.map(phase => (
          <div key={phase} className="mb-5">
            <p className="eyebrow px-3 pt-1 pb-3">{phase}</p>
            {lessons.filter(l => l.phase === phase).map(lesson => {
              const index = lessons.indexOf(lesson)
              const count = curriculum[lesson.id].filter(e => state.mastered.includes(e.id)).length
              const total = curriculum[lesson.id].length
              const done = total > 0 && count === total
              const selected = !state.letters.active && state.lesson === lesson.id
              return <button key={lesson.id} disabled={total === 0} onClick={() => onSelect(lesson.id)} aria-current={selected ? 'step' : undefined}
                className={`path-item ${selected ? 'path-active' : ''}`}>
                <span className={`step-number ${done ? 'step-done' : ''}`}>{done ? <Check size={14} /> : String(index + 1).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1 text-left"><span className="block text-[15px] font-medium">{lesson.title}</span>
                  {selected && <span className="mt-0.5 block text-xs opacity-70">{count} of {total} read</span>}
                  {!total && <span className="mt-0.5 block text-sm">Examples coming soon</span>}</span>
                {selected && <ChevronRight size={14} />}
              </button>
            })}
          </div>
        ))}
      </nav>
    </div>
  )
}
