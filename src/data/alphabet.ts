export const letterSteps = [
  { id: 'alphabet', title: 'Alphabet', instruction: 'Meet the letters. Tap a letter to see its name.' },
  { id: 'mixed-alphabet', title: 'Mixed alphabet', instruction: 'Can you name each letter? Tap to check.' },
  { id: 'letter-shapes', title: 'Letter shapes', instruction: 'See the same letter at the start, middle and end.' },
  { id: 'mixed-shapes', title: 'Mixed letter shapes', instruction: 'Which letter is hiding in this shape? Tap to check.' },
  { id: 'name-quiz', title: 'Match letter names', instruction: 'Match each Arabic letter to its name.' },
  { id: 'shape-quiz', title: 'Match letter shapes', instruction: 'Match each shape to its standalone letter.' },
] as const

export type LetterStep = typeof letterSteps[number]['id']
export type LetterPosition = 'Start' | 'Middle' | 'End'
export const letterPositions: LetterPosition[] = ['Start', 'Middle', 'End']

export interface AlphabetLetter {
  id: string
  name: string
  arabic: string
  forms: Record<LetterPosition, string>
  joinsNext: boolean
}

// Tatweel supplies joining context without introducing another letter to identify.
const rows = [
  ['alif', 'Alif', 'ا', 'ا', 'ـا', 'ـا', false],
  ['ba', 'Ba', 'ب', 'بـ', 'ـبـ', 'ـب', true],
  ['ta', 'Ta', 'ت', 'تـ', 'ـتـ', 'ـت', true],
  ['tha', 'Tha', 'ث', 'ثـ', 'ـثـ', 'ـث', true],
  ['jim', 'Jim', 'ج', 'جـ', 'ـجـ', 'ـج', true],
  ['ha-throat', 'Ḥa', 'ح', 'حـ', 'ـحـ', 'ـح', true],
  ['kha', 'Kha', 'خ', 'خـ', 'ـخـ', 'ـخ', true],
  ['dal', 'Dal', 'د', 'د', 'ـد', 'ـد', false],
  ['dhal', 'Dhal', 'ذ', 'ذ', 'ـذ', 'ـذ', false],
  ['ra', 'Ra', 'ر', 'ر', 'ـر', 'ـر', false],
  ['zay', 'Zay', 'ز', 'ز', 'ـز', 'ـز', false],
  ['sin', 'Sin', 'س', 'سـ', 'ـسـ', 'ـس', true],
  ['shin', 'Shin', 'ش', 'شـ', 'ـشـ', 'ـش', true],
  ['sad', 'Ṣad', 'ص', 'صـ', 'ـصـ', 'ـص', true],
  ['dad', 'Ḍad', 'ض', 'ضـ', 'ـضـ', 'ـض', true],
  ['ta-heavy', 'Ṭa', 'ط', 'طـ', 'ـطـ', 'ـط', true],
  ['dha-heavy', 'Ẓa', 'ظ', 'ظـ', 'ـظـ', 'ـظ', true],
  ['ayn', 'ʿAyn', 'ع', 'عـ', 'ـعـ', 'ـع', true],
  ['ghayn', 'Ghayn', 'غ', 'غـ', 'ـغـ', 'ـغ', true],
  ['fa', 'Fa', 'ف', 'فـ', 'ـفـ', 'ـف', true],
  ['qaf', 'Qaf', 'ق', 'قـ', 'ـقـ', 'ـق', true],
  ['kaf', 'Kaf', 'ك', 'كـ', 'ـكـ', 'ـك', true],
  ['lam', 'Lam', 'ل', 'لـ', 'ـلـ', 'ـل', true],
  ['meem', 'Meem', 'م', 'مـ', 'ـمـ', 'ـم', true],
  ['noon', 'Noon', 'ن', 'نـ', 'ـنـ', 'ـن', true],
  ['ha', 'Ha', 'ه', 'هـ', 'ـهـ', 'ـه', true],
  ['waw', 'Waw', 'و', 'و', 'ـو', 'ـو', false],
  ['ya', 'Ya', 'ي', 'يـ', 'ـيـ', 'ـي', true],
] as const

export const alphabet: AlphabetLetter[] = rows.map(([id, name, arabic, start, middle, end, joinsNext]) => ({
  id, name, arabic, forms: { Start: start, Middle: middle, End: end }, joinsNext,
}))

export interface LetterProgress {
  active: boolean
  step: LetterStep
  completed: LetterStep[]
}

export function isLetterStep(value: unknown): value is LetterStep {
  return letterSteps.some(step => step.id === value)
}

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[other]] = [result[other], result[index]]
  }
  return result
}
