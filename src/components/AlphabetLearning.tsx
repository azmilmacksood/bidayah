import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { Check, CircleHelp, Shuffle } from 'lucide-react'
import { alphabet, letterPositions, letterSteps, shuffle } from '../data/alphabet'
import type { AlphabetLetter, LetterPosition, LetterStep } from '../data/alphabet'
import { Modal } from './Modal'

interface ShapeCard {
  letter: AlphabetLetter
  position: LetterPosition
}

function makeShapeCards(): ShapeCard[] {
  return shuffle(alphabet.flatMap(letter => letterPositions.map(position => ({ letter, position }))))
}

function LetterShapes({ letter }: { letter: AlphabetLetter }) {
  return <div className="letter-shapes-detail" role="status" aria-label="Selected letter shapes">
    <div className="letter-identity"><strong>{letter.name}</strong></div>
    <div className="letter-form-grid" dir="rtl">
      <div><span className="font-arabic" lang="ar" dir="rtl">{letter.arabic}</span><span dir="ltr">Alone</span></div>
      {letterPositions.map(position => <div key={position}>
        <span className="font-arabic" lang="ar" dir="rtl">{letter.forms[position]}</span>
        <span dir="ltr">{position}</span>
      </div>)}
    </div>
  </div>
}

function LetterStudy({ step }: { step: LetterStep }) {
  const mixed = step === 'mixed-alphabet' || step === 'mixed-shapes'
  const shapes = step === 'letter-shapes'
  const [order, setOrder] = useState(() => mixed ? shuffle(alphabet) : alphabet)
  const [shapeCards, setShapeCards] = useState(makeShapeCards)
  const [selected, setSelected] = useState<AlphabetLetter | null>(() => mixed ? null : alphabet[0])
  const [selectedShape, setSelectedShape] = useState<ShapeCard | null>(null)
  const [shapeSet, setShapeSet] = useState(0)
  const gridRef = useRef<HTMLDivElement>(null)
  const shuffleCards = () => {
    setOrder(shuffle(alphabet))
    setShapeCards(makeShapeCards())
    setSelected(null)
    setSelectedShape(null)
    setShapeSet(0)
    gridRef.current?.scrollTo({ top: 0 })
  }
  return <section className="alphabet-study" aria-label="Letter exploration">
    <div className="alphabet-study-preview">
      <div className="alphabet-study-card">
        {mixed && <button className="icon-button alphabet-shuffle" onClick={shuffleCards} aria-label="Mix again" title="Mix again"><Shuffle size={18} /></button>}
        {step === 'mixed-shapes' ? <div className="alphabet-answer alphabet-shape-answer alphabet-answer-mixed" role="status">
          {selectedShape ? <><span className="font-arabic" lang="ar" dir="rtl">{selectedShape.letter.arabic}</span>
            <strong>{selectedShape.letter.name}</strong><span>{selectedShape.position} shape</span></> : <span>Tap a shape to reveal its letter</span>}
        </div> : shapes && selected ? <LetterShapes letter={selected} /> : <div className={`alphabet-answer${mixed ? ' alphabet-answer-mixed' : ''}`} role="status">
          {selected ? <><span className="font-arabic" lang="ar" dir="rtl">{selected.arabic}</span><strong>{selected.name}</strong></> : <span>Tap a letter to reveal its name</span>}
        </div>}
      </div>
    </div>
    <div ref={gridRef} className="alphabet-grid" dir="rtl" role="group" tabIndex={0} data-letter-scroll
      aria-label={step === 'mixed-shapes' ? 'Mixed letter shapes' : mixed ? 'Mixed alphabet' : 'Arabic alphabet'}>
      {step === 'mixed-shapes'
        ? shapeCards.slice(shapeSet * 12, shapeSet * 12 + 12).map(card => <button key={`${card.letter.id}-${card.position}`}
          className={`alphabet-tile ${selectedShape === card ? 'alphabet-selected' : ''}`}
          aria-label={`${card.position} shape ${card.letter.forms[card.position]}`}
          aria-pressed={selectedShape === card} onClick={() => setSelectedShape(card)}>
          <span className="font-arabic" lang="ar" dir="rtl">{card.letter.forms[card.position]}</span>
          <span className={`alphabet-name ${selectedShape === card ? '' : 'alphabet-name-hidden'}`} dir="ltr">{card.letter.name}</span>
        </button>)
        : order.map(letter => <button key={letter.id} onClick={() => setSelected(letter)}
          className={`alphabet-tile ${selected?.id === letter.id ? 'alphabet-selected' : ''}`}
          aria-label={mixed ? `Arabic letter ${letter.arabic}` : `${letter.name}, ${letter.arabic}`}
          aria-pressed={selected?.id === letter.id}>
          <span className="font-arabic" lang="ar" dir="rtl">{letter.arabic}</span>
          <span className={`alphabet-name ${!mixed || selected?.id === letter.id ? '' : 'alphabet-name-hidden'}`} dir="ltr">{letter.name}</span>
        </button>)}
    </div>
    {step === 'mixed-shapes' && <div className="alphabet-set-navigation">
      <button className="secondary-button" disabled={shapeSet === 0} onClick={() => { setShapeSet(value => value - 1); setSelectedShape(null); gridRef.current?.scrollTo({ top: 0 }) }}>Back</button>
      <span>Set {shapeSet + 1} of {Math.ceil(shapeCards.length / 12)}</span>
      <button className="secondary-button" disabled={(shapeSet + 1) * 12 >= shapeCards.length} onClick={() => { setShapeSet(value => value + 1); setSelectedShape(null); gridRef.current?.scrollTo({ top: 0 }) }}>More shapes</button>
    </div>}
  </section>
}

interface QuizRound {
  cards: ShapeCard[]
  targets: AlphabetLetter[]
}

function makeQuiz(): QuizRound[] {
  const letters = shuffle(alphabet)
  return Array.from({ length: Math.ceil(letters.length / 4) }, (_, round) => {
    const group = letters.slice(round * 4, round * 4 + 4)
    return {
      cards: group.map((letter, index) => ({ letter, position: letterPositions[(round + index) % 3] })),
      targets: shuffle(group),
    }
  })
}

function AlphabetQuiz({ shapes, onComplete }: { shapes: boolean; onComplete: () => void }) {
  const [rounds, setRounds] = useState(makeQuiz)
  const [round, setRound] = useState(0)
  const [matched, setMatched] = useState<string[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('Drag or tap to match.')
  const [drag, setDrag] = useState<{ text: string; x: number; y: number } | null>(null)
  const gesture = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const scrollContainer = useRef<HTMLElement | null>(null)
  const matchingRef = useRef<HTMLDivElement>(null)
  const current = rounds[round]
  const roundDone = matched.length === current.cards.length
  const finished = roundDone && round === rounds.length - 1
  const showFeedback = roundDone || feedback === 'Try another match.' || feedback === 'Try dragging or tapping.' || feedback === 'Choose Arabic first.'
  const sourceText = (card: ShapeCard) => shapes ? card.letter.forms[card.position] : card.letter.arabic

  useEffect(() => { matchingRef.current?.scrollTo({ top: 0 }) }, [round, rounds])

  useEffect(() => {
    if (!drag) return
    let frame = 0
    const scroll = () => {
      const container = scrollContainer.current
      if (container) {
        const bounds = container.getBoundingClientRect()
        if (drag.y < bounds.top + 36) container.scrollBy(0, -8)
        else if (drag.y > bounds.bottom - 36) container.scrollBy(0, 8)
      }
      frame = requestAnimationFrame(scroll)
    }
    frame = requestAnimationFrame(scroll)
    return () => cancelAnimationFrame(frame)
  }, [drag])

  const match = (source: string, target: string) => {
    if (matched.includes(source) || matched.includes(target)) return
    if (source !== target) {
      setFeedback('Try another match.')
      return
    }
    const next = [...matched, source]
    setMatched(next)
    setSelected(null)
    const done = next.length === current.cards.length
    setFeedback(done ? round === rounds.length - 1 ? 'Beautiful! All 28 matched.' : 'Lovely! Ready for the next four?' : 'Lovely! Keep going.')
    if (done && round === rounds.length - 1) onComplete()
  }
  const pointerStart = (event: PointerEvent<HTMLButtonElement>, card: ShapeCard) => {
    if (!event.isPrimary || event.button !== 0) return
    gesture.current = { id: card.letter.id, x: event.clientX, y: event.clientY, moved: false }
    scrollContainer.current = event.currentTarget.closest<HTMLElement>('[data-letter-scroll]')
    suppressClick.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const pointerMove = (event: PointerEvent<HTMLButtonElement>, card: ShapeCard) => {
    const start = gesture.current
    if (!start || start.id !== card.letter.id) return
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) start.moved = true
    if (start.moved) setDrag({ text: sourceText(card), x: event.clientX, y: event.clientY })
  }
  const pointerEnd = (event: PointerEvent<HTMLButtonElement>) => {
    const start = gesture.current
    gesture.current = null
    setDrag(null)
    if (!start?.moved) return
    suppressClick.current = true
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>('[data-match-target]')
    if (target && !target.disabled && target.dataset.matchTarget) match(start.id, target.dataset.matchTarget)
    else setFeedback('Try dragging or tapping.')
  }
  const restart = () => {
    setRounds(makeQuiz())
    setRound(0)
    setMatched([])
    setSelected(null)
    setFeedback('Drag or tap to match.')
  }

  return <section className="alphabet-quiz" aria-label={shapes ? 'Letter shapes quiz' : 'Letter names quiz'}>
    <div className="alphabet-quiz-status">
      <div className={`alphabet-quiz-progress${showFeedback ? ' sr-only' : ''}`}>
        <span className="sr-only">Round {round + 1} of {rounds.length}. </span><span>{round * 4 + matched.length} / {alphabet.length} matched</span>
      </div>
      <p className={showFeedback ? 'alphabet-feedback' : 'sr-only'} role="status">{feedback}</p>
    </div>
    <div ref={matchingRef} className="alphabet-matching" role="group" aria-label="Matching cards" tabIndex={0} data-letter-scroll>
      <div role="group" aria-label={shapes ? 'Letter shapes' : 'Arabic letters'}>
        <h2>{shapes ? 'Letter shape' : 'Arabic'}</h2>
        {current.cards.map(card => <button key={card.letter.id}
          data-letter-source={card.letter.id}
          className={`match-card match-source ${selected === card.letter.id ? 'alphabet-selected' : ''} ${matched.includes(card.letter.id) ? 'match-done' : ''}`}
          disabled={matched.includes(card.letter.id)} aria-pressed={selected === card.letter.id}
          aria-label={`${shapes ? `${card.position} shape` : 'Arabic letter'} ${sourceText(card)}`}
          onPointerDown={event => pointerStart(event, card)} onPointerMove={event => pointerMove(event, card)}
          onPointerUp={pointerEnd} onPointerCancel={() => { gesture.current = null; suppressClick.current = true; setDrag(null) }}
          onLostPointerCapture={() => { gesture.current = null; setDrag(null) }}
          onClick={event => {
            if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return }
            setSelected(card.letter.id)
            setFeedback('Now choose its match.')
          }}>
          <span className="font-arabic" lang="ar" dir="rtl">{sourceText(card)}</span>
          {matched.includes(card.letter.id) && <Check size={18} aria-label="Matched" />}
        </button>)}
      </div>
      <div role="group" aria-label={shapes ? 'Standalone letters' : 'Letter names'}>
        <h2>{shapes ? 'Standalone' : 'Letter name'}</h2>
        {current.targets.map(letter => <button key={letter.id} data-match-target={letter.id}
          className={`match-card ${matched.includes(letter.id) ? 'match-done' : ''}`}
          disabled={matched.includes(letter.id)}
          aria-label={shapes ? `Standalone ${letter.arabic}` : letter.name}
          onClick={() => {
            if (selected) match(selected, letter.id)
            else setFeedback('Choose Arabic first.')
          }}>
          <span className={shapes ? 'font-arabic' : 'match-name'} lang={shapes ? 'ar' : undefined} dir={shapes ? 'rtl' : 'ltr'}>{shapes ? letter.arabic : letter.name}</span>
          {matched.includes(letter.id) && <Check size={18} aria-label="Matched" />}
        </button>)}
      </div>
    </div>
    {roundDone && <div className="alphabet-round-action">
      {finished ? <button className="secondary-button" onClick={restart}><Shuffle size={18} />Play again</button>
        : <button className="primary-button" onClick={() => {
          setRound(previous => previous + 1)
          setMatched([])
          setSelected(null)
          setFeedback('Find four new matches.')
        }}>Next four letters</button>}
    </div>}
    {drag && <span className="alphabet-drag font-arabic" lang="ar" dir="rtl" aria-hidden="true" style={{ left: drag.x, top: drag.y }}>{drag.text}</span>}
  </section>
}

export function AlphabetLearning({ step, fontSize, onComplete }: { step: LetterStep; fontSize: number; onComplete: () => void }) {
  const [helpOpen, setHelpOpen] = useState(false)
  const activity = letterSteps.find(item => item.id === step)!
  const quiz = step === 'name-quiz' || step === 'shape-quiz'
  return <article className="reader-page alphabet-page" style={{ '--letter-size': `${Math.round(fontSize * 0.62)}px` } as CSSProperties}>
    <div className="reader-lesson alphabet-heading">
      <h1>{activity.title}</h1>
      <button className="icon-button alphabet-help" aria-label="How to practise" onClick={() => setHelpOpen(true)}><CircleHelp size={21} /></button>
    </div>
    <div className="alphabet-content">
      {quiz ? <AlphabetQuiz shapes={step === 'shape-quiz'} onComplete={onComplete} /> : <LetterStudy step={step} />}
    </div>
    {helpOpen && <Modal title="How to practise" onClose={() => setHelpOpen(false)}>
      <p className="text-base leading-relaxed">{activity.instruction}</p>
      {quiz && <p className="mt-4 text-base leading-relaxed">Drag an Arabic card to its match, or tap the Arabic card and then its match. You can move on with Continue at any time.</p>}
      {(step === 'letter-shapes' || step === 'mixed-shapes' || step === 'shape-quiz') && <p className="mt-4 text-base leading-relaxed">
        A letter joins only when its neighbour can join, too. {alphabet.filter(letter => !letter.joinsNext).map(letter => letter.name).join(', ')} do not join to the next letter.
      </p>}
    </Modal>}
  </article>
}
