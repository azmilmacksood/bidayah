import rawCurriculum from '../data/curriculum.json'
import legacyExampleIds from '../data/legacy-example-ids.json'
import legacyTanweenExampleIds from '../data/legacy-tanween-example-ids.json'
import { lessons } from '../data/lessons'
import { isLetterStep } from '../data/alphabet'
import type { LetterProgress } from '../data/alphabet'

export interface Word {
  text: string
  sourceText: string
  transliteration: string
  meaning: string
  audio: string
  position: number
}

export interface Example {
  id: string
  reference: string
  chapter: string
  verseWordCount?: number
  isHeavy?: boolean
  words: Word[]
  difficulty: string
  score: number
  repeated: boolean
  recitation?: { name: string; audio: string }
}

export const curriculum: Record<string, Example[]> = rawCurriculum
export const allExamples = Object.values(curriculum).flat()
export const availableLessons = lessons.filter(lesson => curriculum[lesson.id].length > 0)
export const ruleLessons = availableLessons.filter(lesson => !lesson.practice)
export const ruleExamples = ruleLessons.flatMap(lesson => curriculum[lesson.id])
export const exampleIds = new Set([...allExamples.map(example => example.id), ...Object.values(legacyExampleIds).flat(), ...Object.values(legacyTanweenExampleIds).flat()])
const legacyPositions: Record<string, string[]> = legacyExampleIds
const legacyTanweenPositions: Record<string, string[]> = legacyTanweenExampleIds

export function getProgress(mastered: readonly string[]) {
  const read = new Set(mastered)
  const completed = ruleExamples.filter(example => read.has(example.id)).length
  const total = ruleExamples.length
  return {
    completed, total, percentage: total ? Math.floor(completed / total * 100) : 0,
    completedLessons: ruleLessons.filter(lesson => curriculum[lesson.id].every(example => read.has(example.id))).length,
  }
}

const letterNames: Record<string, string> = {
  ا: 'Alif', أ: 'Hamza on alif', إ: 'Hamza below alif', آ: 'Alif with madd',
  ٱ: 'Joining alif', ب: 'Ba', ت: 'Ta', ث: 'Tha', ج: 'Jim', ح: 'Ha (throat)',
  خ: 'Kha', د: 'Dal', ذ: 'Dhal', ر: 'Ra', ز: 'Zay', س: 'Sin', ش: 'Shin',
  ص: 'Sad', ض: 'Dad', ط: 'Ta (heavy)', ظ: 'Dha (heavy)', ع: 'Ayn', غ: 'Ghayn',
  ف: 'Fa', ق: 'Qaf', ك: 'Kaf', ل: 'Lam', م: 'Meem', ن: 'Noon', ه: 'Ha',
  و: 'Waw', ي: 'Ya', ى: 'Alif maqsura', ة: 'Ta marbuta', ء: 'Hamza',
  ؤ: 'Hamza on waw', ئ: 'Hamza on ya',
}
const letterSounds: Record<string, string> = {
  ب: 'b', ت: 't', ث: 'th', ج: 'j', ح: 'ḥ', خ: 'kh', د: 'd', ذ: 'dh',
  ر: 'r', ز: 'z', س: 's', ش: 'sh', ص: 'ṣ', ض: 'ḍ', ط: 'ṭ', ظ: 'ẓ',
  ع: 'ʿ', غ: 'gh', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n',
  ه: 'h', و: 'w', ي: 'y', ء: 'ʾ', أ: 'ʾ', إ: 'ʾ', ؤ: 'ʾ', ئ: 'ʾ', ة: 't',
}

export function splitLetters(text: string): string[] {
  const result: string[] = []
  const chars = [...text]
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i]
    if (char === 'ـ' && /[ٕٔ]/u.test(chars[i + 1] ?? '')) {
      result.push('ء')
      i++
      continue
    }
    if (char === 'ـ') continue
    if (/[ۥۦ]/u.test(char) && result.length) result[result.length - 1] += char
    else if (/\p{L}/u.test(char)) result.push(char)
    else if (/\p{M}/u.test(char) && result.length) result[result.length - 1] += char
  }
  return result
}

export function describeLetter(cluster: string): { name: string; sound: string; marks: string } {
  const base = [...cluster][0]
  const name = letterNames[base] ?? 'Quranic letter'
  const marks = [
    cluster.includes('ّ') ? 'shadda' : '',
    cluster.includes('ً') ? 'fathatayn' : cluster.includes('ٍ') ? 'kasratayn' : cluster.includes('ٌ') ? 'dhammatayn' : '',
    cluster.includes('َ') ? 'fatha' : cluster.includes('ِ') ? 'kasra' : cluster.includes('ُ') ? 'damma' : '',
    /[ْۡ]/u.test(cluster) ? 'sukoon' : '',
    cluster.includes('ٰ') ? 'small alif' : '',
    cluster.includes('ٓ') ? 'madd sign' : '',
  ].filter(Boolean).join(' + ')
  const consonant = letterSounds[base]
  const vowel = cluster.includes('ً') ? 'an' : cluster.includes('ٍ') ? 'in' : cluster.includes('ٌ') ? 'un'
    : cluster.includes('َ') ? 'a' : cluster.includes('ِ') ? 'i' : cluster.includes('ُ') ? 'u' : ''
  const sound = consonant && vowel && !cluster.includes('ّ') && !/[ٰٓ]/u.test(cluster)
    ? `${consonant}${vowel}` : /[ْۡ]/u.test(cluster) && consonant ? consonant : ''
  return { name, sound, marks }
}

export interface Settings {
  theme: 'system' | 'light' | 'dark'
  fontSize: number
  speed: number
  repeat: number
  autoTransliteration: boolean
  showMeaning: boolean
  reducedMotion: boolean
}
export interface LearningState {
  version: 4
  letters: LetterProgress
  lesson: string
  positions: Record<string, number>
  mastered: string[]
  review: string[]
  milestones: number[]
  settings: Settings
}
export const defaultSettings: Settings = {
  theme: 'system', fontSize: 84, speed: 0.85, repeat: 1,
  autoTransliteration: false, showMeaning: false, reducedMotion: false,
}
export const initialState: LearningState = {
  letters: { active: true, step: 'alphabet', completed: [] },
  version: 4, lesson: 'fatha', positions: {}, mastered: [], review: [], milestones: [], settings: defaultSettings,
}

export function parseState(value: unknown): LearningState {
  if (!value || typeof value !== 'object' || !('version' in value) || typeof value.version !== 'number' || ![1, 2, 3, 4, 5].includes(value.version)) {
    throw new Error('Unrecognised learning data format.')
  }
  const data = value as Record<string, unknown>
  let letters: LetterProgress = { active: false, step: 'alphabet', completed: [] }
  if (data.letters !== undefined) {
    if (!data.letters || typeof data.letters !== 'object') throw new Error('Saved alphabet progress is invalid.')
    const saved = data.letters as Record<string, unknown>
    if (typeof saved.active !== 'boolean' || !isLetterStep(saved.step)
      || !Array.isArray(saved.completed) || !saved.completed.every(isLetterStep)) {
      throw new Error('Saved alphabet progress is invalid.')
    }
    letters = { active: saved.active, step: saved.step, completed: [...new Set(saved.completed)] }
  }
  if (!lessons.some(l => l.id === data.lesson)) throw new Error('Saved lesson is not available.')
  const settings = data.settings
  if (!settings || typeof settings !== 'object') throw new Error('Saved settings are missing.')
  const s = settings as Record<string, unknown>
  if (!['system', 'light', 'dark'].includes(String(s.theme))
    || typeof s.fontSize !== 'number' || ![64, 84, 104].includes(s.fontSize)
    || typeof s.speed !== 'number' || ![0.65, 0.85, 1].includes(s.speed)
    || typeof s.repeat !== 'number' || ![1, 2, 3].includes(s.repeat)
    || !['autoTransliteration', 'showMeaning', 'reducedMotion'].every(k => typeof s[k] === 'boolean')) {
    throw new Error('Saved settings contain invalid values.')
  }
  for (const key of ['mastered', 'review']) {
    const list = data[key]
    if (!Array.isArray(list) || !list.every(id => typeof id === 'string' && exampleIds.has(id))) {
      throw new Error(`Saved ${key} list contains unknown examples.`)
    }
  }
  const milestones = data.milestones === undefined ? [] : data.milestones
  if (!Array.isArray(milestones) || !milestones.every(value => typeof value === 'number' && value >= 10 && value <= 100 && value % 10 === 0)) {
    throw new Error('Saved progress milestones are invalid.')
  }
  if (!data.positions || typeof data.positions !== 'object' || Array.isArray(data.positions)) throw new Error('Saved positions are invalid.')
  const positions: Record<string, number> = {}
  for (const [id, position] of Object.entries(data.positions)) {
    const legacyVersion = data.version === 1 || data.version === 2
    const previousIds = legacyVersion ? legacyPositions[id] : data.version === 3 ? legacyTanweenPositions[id] : undefined
    const length = previousIds?.length ?? (legacyVersion ? undefined : curriculum[id]?.length)
    if (!length || typeof position !== 'number' || !Number.isInteger(position) || position < 0 || position >= length) {
      throw new Error('Saved word position is invalid.')
    }
    if (curriculum[id].length) positions[id] = previousIds
      ? Math.max(0, curriculum[id].findIndex(example => example.id === previousIds[position]))
      : position
  }
  const selectedIndex = lessons.findIndex(lesson => lesson.id === data.lesson)
  const selectedLesson = availableLessons.find(lesson => lessons.indexOf(lesson) >= selectedIndex) ?? availableLessons[0]
  return {
    version: 4, letters, lesson: selectedLesson.id, positions,
    mastered: [...new Set(data.mastered as string[])], review: [...new Set(data.review as string[])],
    milestones: [...new Set(milestones as number[])].sort((a, b) => a - b),
    settings: { ...defaultSettings, ...s, ...(data.version === 1 ? { showMeaning: false } : {}) } as Settings,
  }
}
