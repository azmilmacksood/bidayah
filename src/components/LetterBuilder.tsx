import { useState } from 'react'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import { describeLetter, splitLetters } from '../lib/learning'
import type { Example, Word } from '../lib/learning'

function WordLetterBuilder({ word }: { word: Word }) {
  const [joined, setJoined] = useState(1)
  const letters = splitLetters(word.text)
  return (
    <>
      <div dir="rtl" className="flex flex-wrap justify-center gap-2">
        {letters.map((letter, index) => {
          const { name, sound } = describeLetter(letter)
          return <div key={index} className={`letter-tile ${index < joined ? 'letter-active' : ''}`}>
            <span className="font-arabic block text-[44px] leading-[1.8]" lang="ar">{letter}</span>
            <span dir="ltr" className="block text-xs font-medium">{name}</span>
            {sound && <span dir="ltr" className="mt-1 block text-base text-emerald-800 dark:text-emerald-300">{sound}</span>}
          </div>
        })}
      </div>
      <div className="letter-comparison">
        <span className="font-arabic" dir="rtl" lang="ar">{word.text}</span><ArrowLeft size={20} className="shrink-0 text-[var(--muted)]" />
        <span className="font-arabic text-emerald-800 dark:text-emerald-300" dir="rtl" lang="ar" aria-live="polite" aria-label={`Built ${joined} of ${letters.length} letters`}>{letters.slice(0, joined).join('')}</span>
      </div>
      <div className="mt-5 flex items-center justify-center gap-2">
        <button className="primary-button" disabled={joined >= letters.length} onClick={() => setJoined(prev => Math.min(letters.length, prev + 1))}>{joined >= letters.length ? 'You made the whole word' : 'Add a letter'}<ArrowLeft size={17} /></button>
        <button className="icon-button" onClick={() => setJoined(1)} aria-label="Restart letter building"><RotateCcw size={19} /></button>
      </div>
    </>
  )
}

export function LetterBuilder({ example, activeWord = 0 }: { example: Example; activeWord?: number }) {
  return (
    <section aria-label="Letter builder" className="letter-builder">
      <h3 className="mb-5 text-base font-semibold">Build it, one letter at a time</h3>
      {example.words.map((word, index) => <div key={word.position} role="group" aria-label={`Letter builder for word ${index + 1}`} hidden={index !== activeWord}>
        <WordLetterBuilder word={word} />
      </div>)}
    </section>
  )
}
