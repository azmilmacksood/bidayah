import { BookmarkPlus, BookmarkCheck, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { Modal } from './Modal'
import { LetterBuilder } from './LetterBuilder'
import type { Example } from '../lib/learning'
import type { Lesson } from '../data/lessons'

export function WordHelp({ example, lesson, saved, onSave, onClose }: {
  example: Example; lesson: Lesson; saved: boolean; onSave: () => void; onClose: () => void
}) {
  const [activeWord, setActiveWord] = useState(0)
  return <Modal title="Let’s read it together" onClose={onClose} sheet>
    <div className="help-pronunciation">
      {example.words.length === 1 ? <p className="font-arabic text-[48px] leading-loose" lang="ar" dir="rtl">{example.words[0].text}</p>
        : <div role="group" aria-label="Choose a word to build">
          <p className="mb-2 text-base font-medium">Choose a word</p>
          <div className="flex flex-wrap justify-center gap-2" dir="rtl">
            {example.words.map((word, index) => <button key={word.position} className={`help-word-choice${index === activeWord ? ' help-word-selected' : ''}`}
              aria-label={`Build word ${index + 1}: ${word.transliteration}`} aria-pressed={index === activeWord} onClick={() => setActiveWord(index)}>
              <span className="font-arabic" lang="ar">{word.text}</span>
            </button>)}
          </div>
        </div>}
      <p className="text-xl text-emerald-800 dark:text-emerald-300" dir="ltr">{example.words.map(w => w.transliteration).join(' ')}</p>
    </div>
    <LetterBuilder example={example} activeWord={activeWord} />
    <details className="help-details"><summary>How to read this sound</summary><p>{lesson.instruction}</p><ol className="mt-3 list-decimal space-y-2 pl-5">{lesson.steps.map(step => <li key={step}>{step}</li>)}</ol></details>
    <button className="secondary-button mt-5 w-full justify-center" onClick={onSave} aria-pressed={saved}>{saved ? <BookmarkCheck size={19} /> : <BookmarkPlus size={19} />}{saved ? 'Saved for practice' : 'Practise this later'}</button>
    <details className="help-details">
      <summary>For parents & teachers</summary>
      <p>{lesson.tip}</p>
      <p>Transliteration is a reading aid. Letter tiles show written parts, not a complete phonetic decomposition.</p>
      {example.recitation && <p>Recitation: {example.recitation.name}, a complete recording of this verse.</p>}
      {(example.words.length > 1 || lesson.stopping || ['fathatayn', 'kasratayn', 'dammatayn'].includes(lesson.id)) && <p>Word clips are not continuous recitation and may use a stopping ending. Use the full verse and a qualified teacher for connected rules, tanween endings and stopping practice.</p>}
      <p>Meaning: {example.words.map(w => w.meaning).join(' ')}</p>
      <p className="font-arabic text-3xl leading-loose" dir="rtl" lang="ar">{example.words.map(w => w.sourceText).join(' ')}</p>
      <a className="text-link inline-flex min-h-12 items-center gap-2" href={`https://quran.com/${example.reference.replace(':', '/')}`} target="_blank" rel="noopener noreferrer">{example.chapter} {example.reference}<ExternalLink size={16} /></a>
    </details>
  </Modal>
}
