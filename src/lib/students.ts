import { initialState, parseState } from './learning'
import type { LearningState } from './learning'

export interface Student {
  id: string
  name: string
}

interface TeacherSettings {
  activeStudentId: string
  students: Student[]
  progress: Record<string, LearningState>
}

export interface StudentBook {
  state: LearningState
  teacher: TeacherSettings
}

export interface StudentBackup extends Omit<LearningState, 'version'> {
  version: 5
  teacher: TeacherSettings
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cleanName(name: string) {
  return name.trim().replace(/\s+/gu, ' ').normalize('NFC')
}

export function createStudentBook(state = parseState(initialState)): StudentBook {
  return {
    state,
    teacher: {
      activeStudentId: 'default',
      students: [{ id: 'default', name: 'My progress' }],
      progress: {},
    },
  }
}

export function getStudentBackup(book: StudentBook): StudentBackup {
  return { ...book.state, version: 5, teacher: book.teacher }
}

export function parseStudentBook(value: unknown): StudentBook {
  const state = parseState(value)
  if (!isRecord(value) || value.version !== 5) return createStudentBook(state)
  const teacher = value.teacher
  if (!isRecord(teacher) || !Array.isArray(teacher.students) || !teacher.students.length
    || !isRecord(teacher.progress) || typeof teacher.activeStudentId !== 'string') {
    throw new Error('Saved student settings are invalid.')
  }
  const students: Student[] = teacher.students.map((student: unknown) => {
    if (!isRecord(student) || typeof student.id !== 'string'
      || !/^(?:default|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/u.test(student.id)
      || typeof student.name !== 'string' || !cleanName(student.name) || student.name.length > 80) {
      throw new Error('Saved student details are invalid.')
    }
    return { id: student.id, name: cleanName(student.name) }
  })
  const ids = new Set(students.map(student => student.id))
  const names = new Set(students.map(student => student.name.toLowerCase()))
  if (ids.size !== students.length || names.size !== students.length || !ids.has(teacher.activeStudentId)) {
    throw new Error('Saved student selection is invalid.')
  }
  const progress: Record<string, LearningState> = {}
  for (const [id, saved] of Object.entries(teacher.progress)) {
    if (!ids.has(id) || id === teacher.activeStudentId) throw new Error('Saved student progress is invalid.')
    progress[id] = parseState(saved)
  }
  if (Object.keys(progress).length !== students.length - 1) throw new Error('Saved student progress is missing.')
  return { state, teacher: { activeStudentId: teacher.activeStudentId, students, progress } }
}

export function selectStudent(book: StudentBook, id: string): StudentBook {
  if (id === book.teacher.activeStudentId) return book
  if (!book.teacher.students.some(student => student.id === id) || !Object.hasOwn(book.teacher.progress, id)) {
    throw new Error('This student could not be opened.')
  }
  const state = book.teacher.progress[id]
  const progress = { ...book.teacher.progress, [book.teacher.activeStudentId]: book.state }
  delete progress[id]
  return { state, teacher: { ...book.teacher, activeStudentId: id, progress } }
}

export function addStudent(book: StudentBook, name: string, id: string): StudentBook {
  const cleaned = cleanName(name)
  if (!cleaned || cleaned.length > 80) throw new Error('Enter a student name of up to 80 characters.')
  if (book.teacher.students.some(student => student.name.toLowerCase() === cleaned.toLowerCase())) {
    throw new Error('That student already exists. Select them above.')
  }
  const fresh = parseState({ ...initialState, settings: book.state.settings })
  return selectStudent({
    ...book,
    teacher: {
      ...book.teacher,
      students: [...book.teacher.students, { id, name: cleaned }],
      progress: { ...book.teacher.progress, [id]: fresh },
    },
  }, id)
}
