import { Play, Square, LoaderCircle, Puzzle } from 'lucide-react'
import type { CSSProperties } from 'react'
import { useAudio } from '../hooks/useAudio'
import { splitLetters } from '../lib/learning'
import type { Example, Settings } from '../lib/learning'
import type { Lesson } from '../data/lessons'

const prompts: Record<string, string> = {
  fatha: 'A short “a” sound.',
  kasra: '“a” above. “i” below.',
  damma: 'Short sounds: a · i · u.',
  fathatayn: 'Two marks. Say “an”.',
  kasratayn: 'Two marks. Say “in”.',
  dammatayn: 'Two marks. Say “un”.',
  sukoon: 'Join the sounds. No extra vowel.',
  qalqala: 'A gentle release. No extra vowel.',
  shadda: 'Read the doubled consonant.',
  madd: 'Let the long sound last two counts.',
  'noon-shadda': 'Ghunnah. Two counts.',
  'meem-shadda': 'Ghunnah. Two counts.',
  iqlab: 'Before ba, noon becomes a soft meem.',
  ikhfa: 'Hide the noon. Keep a gentle hum.',
  'idgham-ghunnah': 'Join the sounds with a gentle hum.',
  'idgham-clear': 'Join the sounds. No held hum.',
  izhar: 'Keep the noon sound clear.',
  'meem-idgham': 'Two meems. One gentle hum.',
  'meem-ikhfa': 'A soft meem before ba.',
  muttasil: 'A longer sound inside one word.',
  munfasil: 'Carry the long sound into the next word.',
  lazim: 'One smooth sound. Six counts.',
  arid: 'A longer sound when you stop.',
  'advanced-words': 'Build the sounds. Read the whole word.',
  sentences: 'One word at a time. Then read together.',
}

export function WordPractice({ example, lesson, settings, suspended, rulePercentage, onProgress, onHelp }: {
  example: Example; lesson: Lesson; settings: Settings; suspended: boolean; rulePercentage: number; onProgress: () => void; onHelp: () => void
}) {
  const audio = useAudio(example, settings, suspended)
  const sentence = lesson.id === 'sentences'
  const letterCount = example.words.reduce((sum, word) => sum + splitLetters(word.text).length, 0) + (example.words.length - 1) * 2
  const size = sentence ? `clamp(28px, ${settings.fontSize / 9}vw, ${settings.fontSize * 0.75}px)`
    : `clamp(24px, ${Math.min(36, 155 / letterCount)}cqw, ${settings.fontSize * 1.5}px)`
  const wordStyle: CSSProperties & { '--word-size': string } = { '--word-size': size }

  return (
    <article className="reader-page" aria-label="Word practice">
      <div className="reader-lesson">
        <h1>{lesson.title}</h1>
        <p>{example.isHeavy !== undefined
          ? lesson.id === 'ra-heavy-light' ? `${example.isHeavy ? 'Heavy' : 'Light'} Ra.`
            : example.isHeavy ? 'Find the heavy letters.' : 'Keep these letters light.'
          : prompts[lesson.id]}</p>
      </div>
      <div className="reader-word-space">
        <div className="reader-script" key={example.id} role="region" aria-label="Arabic reading" tabIndex={0}>
        <div className="reader-script-content">
        <div className="arabic-word font-arabic" style={wordStyle} dir="rtl" lang="ar">
          {example.words.map((word, i) => <span className="inline-block px-2 whitespace-nowrap" key={i}>{word.text}{i < example.words.length - 1 ? ' ' : ''}</span>)}
        </div>
        {settings.autoTransliteration && <p className="reader-transliteration" dir="ltr">{example.words.map(w => w.transliteration).join(' ')}</p>}
        {settings.showMeaning && <p className="reader-meaning">{example.words.map(w => w.meaning).join(' ')}</p>}
        {audio.error && <p role="alert" className="reader-error">{audio.error}</p>}
        </div>
        </div>
        <div className={`reader-listening${audio.available ? '' : ' reader-listening-unavailable'}`}>
          <button className="reader-play" disabled={!audio.available} onClick={audio.status === 'idle' ? audio.play : audio.stop}
            aria-label={!audio.available ? 'Recitation unavailable for joined words' : audio.status === 'idle' ? sentence ? 'Listen to Husary Muallim' : 'Listen to word recording' : 'Stop recording'}>
            {audio.status === 'loading' ? <LoaderCircle size={27} className="motion-safe:animate-spin" /> : audio.status === 'playing' ? <Square size={24} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
          </button>
          <span>{!audio.available ? 'Audio unavailable' : audio.status === 'idle' ? 'Listen' : audio.status === 'loading' ? 'Loading…' : 'Listening'}</span>
        </div>
      </div>
      <div className="reader-help-row">
        <button className="reader-help" onClick={event => { event.currentTarget.focus(); audio.stop(); onHelp() }}><Puzzle size={20} />{example.words.length > 1 ? 'Help with these words' : 'Help with this word'}</button>
        <button className="progress-button" onClick={event => { event.currentTarget.focus(); audio.stop(); onProgress() }} aria-label={`${rulePercentage}% done. View progress`}>
          <span className="reader-rule-bar" aria-hidden="true"><span style={{ width: `${rulePercentage}%` }} /></span><span><strong>{rulePercentage}%</strong> done</span>
        </button>
      </div>
    </article>
  )
}
