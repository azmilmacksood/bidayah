import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cache = path.join(root, '.corpus')
await mkdir(cache, { recursive: true })

async function get(name, url) {
  const file = path.join(cache, `${name}.json`)
  try { return JSON.parse(await readFile(file, 'utf8')) }
  catch (error) { if (error.code !== 'ENOENT') throw error }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const data = await response.json()
  await writeFile(file, JSON.stringify(data))
  return data
}

const chapters = (await get('chapters', 'https://api.quran.com/api/v4/chapters?language=en')).chapters
const tajweed = (await get('tajweed', 'https://api.quran.com/api/v4/quran/verses/uthmani_tajweed')).verses
const reciters = (await get('reciters', 'https://api.quran.com/api/v4/resources/recitations?language=en')).recitations
const muallim = reciters.find(reciter => reciter.id === 12)
if (!muallim || !/Husary/iu.test(muallim.reciter_name) || muallim.style !== 'Muallim') {
  throw new Error('The sentence recitation source is not confirmed as Husary Muallim.')
}
const verseRecordings = new Map((await get('husary-muallim', 'https://api.quran.com/api/v4/quran/recitations/12')).audio_files.map(recording => [recording.verse_key, recording.url]))
const queue = [...chapters]
const verses = []
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) {
    const chapter = queue.shift()
    let page = 1
    do {
      const data = await get(`chapter-${chapter.id}-${page}`, `https://api.quran.com/api/v4/verses/by_chapter/${chapter.id}?words=true&word_fields=text_uthmani,text_imlaei,transliteration,audio_url&per_page=300&page=${page}`)
      verses.push(...data.verses.map(verse => ({ ...verse, chapterName: chapter.name_simple })))
      page = data.pagination.next_page
    } while (page)
  }
}))
verses.sort((a, b) => a.id - b.id)
await writeFile(path.join(cache, 'verses.json'), JSON.stringify(verses))
console.log(`Downloaded ${verses.length} verses; ${tajweed.length} annotated verses.`)
console.log('Tajweed classes:', [...new Set(tajweed.flatMap(v => [...v.text_uthmani_tajweed.matchAll(/class=([^ >]+)/g)].map(m => m[1])))])

// Keep annotation membership by word position; annotated spelling uses different
// glyph conventions, so character offsets must not be copied onto Uthmani text.
function annotations(html) {
  let active = []
  let spanId = 0
  const newToken = () => ({ text: '', classes: new Set(), spans: new Map() })
  const tokens = [newToken()]
  for (const token of html.match(/<[^>]*>|[^<]+/g) ?? []) {
    if (token.startsWith('</')) active.pop()
    else if (token.startsWith('<')) active.push({ name: token.match(/class=["']?([^ "'>]+)/)?.[1] ?? '', id: spanId++ })
    else for (const char of token) {
      if (/\s/u.test(char)) {
        if (tokens.at(-1).text) tokens.push(newToken())
      } else {
        tokens.at(-1).text += char
        active.forEach(span => {
          const current = tokens.at(-1)
          current.classes.add(span.name)
          const part = current.spans.get(span.id) ?? { id: span.id, name: span.name, count: 0, text: '' }
          part.text += char
          if (char !== 'ـ' && /[\u0621-\u064a\u0671]/u.test(char)) {
            part.count++
          }
          current.spans.set(span.id, part)
        })
      }
    }
  }
  return tokens.filter(t => t.text && !t.classes.has('end') && /[\u0621-\u064a\u0671]/u.test(t.text))
    .map(token => ({ ...token, runs: [...token.spans.values()], internalRuns: [...token.spans.values()].filter(span => span.count >= 2) }))
}
const annotated = new Map(tajweed.map(v => [v.verse_key, annotations(v.text_uthmani_tajweed)]))
const letters = '[بتثجحخدذرزسشصضطظعغفقكلمنهويءأإؤئ]'
const strict = vowels => new RegExp(`^(?:${letters}[${vowels}]){2,}$`, 'u')
const tanween = mark => new RegExp(`^(?:${letters}[َُِ])+(?:${letters}${mark})(?:ا)?$`, 'u')
const plain = text => text.replace(/[\u064b-\u065f\u0670\u06d6-\u06edـ]/gu, '')
const letterCount = text => [...plain(text)].filter(char => /\p{L}/u.test(char)).length
const candidates = []
const excludedVerses = []
for (const verse of verses) {
  const words = verse.words.filter(w => w.char_type_name === 'word').map(word => ({
    ...word,
    sourceText: word.text_uthmani,
    text_uthmani: word.text_uthmani.replace(/[\u06d6-\u06e0\u06e2-\u06e4\u06e7-\u06ed]/gu, '').trim(),
  }))
  const rawTags = annotated.get(verse.verse_key)
  let offset = 0
  const tags = words.map(word => {
    const count = word.text_uthmani.trim().split(/\s+/u).filter(t => /[\u0621-\u064a\u0671]/u.test(t)).length
    const parts = rawTags.slice(offset, offset + count)
    offset += count
    return {
      classes: new Set(parts.flatMap(t => [...t.classes])),
      runs: parts.flatMap(t => t.runs),
      internalRuns: parts.flatMap(t => t.internalRuns),
    }
  })
  if (offset !== rawTags.length) {
    excludedVerses.push(verse.verse_key)
    continue
  }
  annotated.set(verse.verse_key, tags)
  words.forEach((word, i) => {
    if (/^\p{L}\p{M}*ّ/u.test(word.text_uthmani)) return
    const classes = tags[i].classes
    const next = words[i + 1]
    candidates.push({ word, next, classes, runs: tags[i].runs, nextRuns: tags[i + 1]?.runs ?? [],
      internalRuns: tags[i].internalRuns, nextClasses: tags[i + 1]?.classes ?? new Set(), verse, verseWords: words, i, last: i === words.length - 1 })
  })
}
console.log(`Excluded ${excludedVerses.length} verses with different source tokenization.`)
const has = (c, cls) => c.classes.has(cls)
const sameWord = (c, cls) => has(c, cls) && !c.nextClasses.has(cls)
const noNasalShadda = c => !/[نم]ّ/u.test(c.word.text_uthmani)
const maddPair = /َا|َـ?ٰ|ِ[يى](?![ًٌٍَُِّ])|ُو(?![ًٌٍَُِّ])/u
const heavyLetters = ['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ']
const earlySound = c => noNasalShadda(c) && /[َُِ]/u.test(c.word.text_uthmani) && !/[ٓۥۦٱًٌٍ]/u.test(c.word.text_uthmani)
  && !/لله/u.test(plain(c.word.text_uthmani))
  && !['madda_obligatory', 'madda_necessary', 'iqlab', 'ikhafa', 'idgham_ghunnah', 'idgham_wo_ghunnah', 'idgham_shafawi', 'ikhafa_shafawi', 'idgham_mutajanisayn', 'idgham_mutaqaribayn'].some(cls => has(c, cls))
const isHeavy = (c, id) => id === 'ra-heavy-light'
  ? /ر[َُ]/u.test(c.word.text_uthmani)
  : heavyLetters.some(letter => c.word.text_uthmani.includes(letter))
const rules = [
  ['fatha', c => strict('َ').test(c.word.text_uthmani)],
  ['kasra', c => strict('َِ').test(c.word.text_uthmani) && /ِ/u.test(c.word.text_uthmani) && /َ/u.test(c.word.text_uthmani)],
  ['damma', c => strict('َُِ').test(c.word.text_uthmani) && /ُ/u.test(c.word.text_uthmani) && /[َِ]/u.test(c.word.text_uthmani)],
  ['fathatayn', c => !c.last && tanween('ً').test(c.word.text_uthmani)],
  ['kasratayn', c => !c.last && tanween('ٍ').test(c.word.text_uthmani)],
  ['dammatayn', c => !c.last && tanween('ٌ').test(c.word.text_uthmani)],
  ['sukoon', c => /ْ/u.test(c.word.text_uthmani) && !/[ًٌٍّٰٓٱۥۦ]/u.test(c.word.text_uthmani) && !maddPair.test(c.word.text_uthmani) && !/[اآ]/u.test(c.word.text_uthmani) && !['ikhafa', 'iqlab', 'idgham_ghunnah', 'idgham_wo_ghunnah'].some(cls => has(c, cls))],
  ['qalqala', c => has(c, 'qalaqah') && /[قطبجد]ْ(?=\p{L})/u.test(c.word.text_uthmani) && !/[ًٌٍّٰٓٱۥۦاآ]/u.test(c.word.text_uthmani) && !maddPair.test(c.word.text_uthmani) && !['ikhafa', 'iqlab', 'idgham_ghunnah', 'idgham_wo_ghunnah'].some(cls => has(c, cls))],
  ['shadda', c => /ّ/u.test(c.word.text_uthmani) && noNasalShadda(c) && !maddPair.test(c.word.text_uthmani) && !/[ٰٓٱاۥۦ]/u.test(c.word.text_uthmani)],
  ['madd', c => maddPair.test(c.word.text_uthmani) && !/[ٓۥۦٱ]/u.test(c.word.text_uthmani) && noNasalShadda(c) && !['madda_obligatory', 'madda_necessary', 'iqlab', 'ikhafa', 'idgham_ghunnah', 'idgham_wo_ghunnah'].some(cls => has(c, cls))],
  ['heavy-light', c => earlySound(c) && !/ر/u.test(c.word.text_uthmani)],
  ['ra-heavy-light', c => earlySound(c) && (c.word.text_uthmani.match(/ر/gu)?.length ?? 0) === 1 && /ر[َُِ](?=\p{L})/u.test(c.word.text_uthmani)],
  ['noon-shadda', c => /نّ/u.test(c.word.text_uthmani)],
  ['meem-shadda', c => /مّ/u.test(c.word.text_uthmani)],
  ['iqlab', c => has(c, 'iqlab')],
  ['ikhfa', c => has(c, 'ikhafa')],
  ['idgham-ghunnah', c => has(c, 'idgham_ghunnah') && c.next],
  ['idgham-clear', c => has(c, 'idgham_wo_ghunnah') && c.next && c.verse.verse_key !== '75:27'],
  ['izhar', c => /نْ[ءأإهعحغخ]/u.test(c.word.text_uthmani) || (/نْ$|[ًٌٍ][اى]?$/u.test(c.word.text_uthmani) && c.next && /^[ءأإهعحغخ]/u.test(c.next.text_uthmani))],
  ['meem-idgham', c => has(c, 'idgham_shafawi') && c.next],
  ['meem-ikhfa', c => has(c, 'ikhafa_shafawi') && c.next],
  ['muttasil', c => sameWord(c, 'madda_obligatory') && /(?:َ[اىٰ]|ُو|ِي|ٰ|آ)[ٓ]*[ءأإؤئ]/u.test(c.word.text_uthmani.replace(/ـ/gu, ''))],
  ['munfasil', c => has(c, 'madda_obligatory') && /[اوىيٰ]ٓ?$/u.test(c.word.text_uthmani) && c.next && /^[أإء]/u.test(c.next.text_uthmani)],
  ['lazim', c => has(c, 'madda_necessary')],
  ['arid', c => c.last && has(c, 'madda_permissible') && /[َُِ]$/u.test(c.word.text_uthmani) && !/[ةى]$/u.test(plain(c.word.text_uthmani))],
  ['advanced-words', c => letterCount(c.word.text_uthmani) >= 6],
  ['sentences', c => c.i === 0 && c.verseWords.length >= 3 && c.verseWords.length <= 8],
]

const annotationByLesson = {
  iqlab: 'iqlab', ikhfa: 'ikhafa', 'idgham-ghunnah': 'idgham_ghunnah',
  'idgham-clear': 'idgham_wo_ghunnah', 'meem-idgham': 'idgham_shafawi', 'meem-ikhfa': 'ikhafa_shafawi',
}
function isPhrase(id, c) {
  const annotation = annotationByLesson[id]
  const trigger = {
    iqlab: /نْ?ب/u, ikhfa: /نْ?[تثجدذزسشصضطظفقك]/u,
    'idgham-ghunnah': /نْ?[ينمو]/u, 'idgham-clear': /نْ?[لر]/u,
    'meem-idgham': /مْ?م/u, 'meem-ikhfa': /مْ?ب/u,
  }[id]
  if (annotation) return !c.internalRuns.some(run => run.name === annotation
    && trigger.test(run.text.replace(/[\u06d6-\u06edـ]/gu, '')))
  if (id === 'munfasil') return true
  if (id === 'izhar') return !/نْ[ءأإهعحغخ]/u.test(c.word.text_uthmani)
  return false
}
function readingWords(c, id) {
  return id === 'sentences' ? c.verseWords : isPhrase(id, c) ? [c.word, c.next] : [c.word]
}
function boundaryAnnotated(c, id) {
  if (id === 'munfasil') return true
  const annotation = annotationByLesson[id]
  return annotation && c.runs.some(run => run.name === annotation
    && c.nextRuns.some(nextRun => nextRun.id === run.id && nextRun.name === annotation))
}
function complexity(c, id) {
  const text = readingWords(c, id).map(word => word.text_uthmani).join('')
  return plain(text).length + (text.match(/ّ/gu)?.length ?? 0) * 1.5
    + (text.match(/[ءأإؤئٱ]/gu)?.length ?? 0) * 0.6
    + (text.match(/[ٰٓ]/gu)?.length ?? 0) * 0.5
    + (id === 'lazim' && !/[َُِ]/u.test(c.word.text_uthmani) ? 25 : 0)
}
function wordAudio(reference, position) {
  const [chapter, verse] = reference.split(':')
  const parts = [chapter, verse, String(position)].map(part => part.padStart(3, '0'))
  return `https://audio.qurancdn.com/wbw/${parts.join('_')}.mp3`
}
function extract(w, reference) {
  if (!w.transliteration.text) throw new Error(`Missing support for word ${w.id}`)
  return { text: w.text_uthmani, sourceText: w.sourceText, transliteration: w.transliteration.text, meaning: w.translation.text,
    audio: wordAudio(reference, w.position), position: w.position }
}
const result = {}
const deferredLessons = []
let audioStatus = {}
try { audioStatus = JSON.parse(await readFile(path.join(cache, 'audio-status.json'), 'utf8')) }
catch (error) { if (error.code !== 'ENOENT') throw error }

async function recordingAvailable(url) {
  if (audioStatus[url] !== undefined) return audioStatus[url]
  const response = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20000) })
  if (response.status !== 404 && (!response.ok || !response.headers.get('content-type')?.includes('audio'))) {
    throw new Error(`Could not verify recording: ${url}: ${response.status}. Generation stopped rather than assuming audio is available.`)
  }
  audioStatus[url] = response.status
  return response.status
}
async function playable(c) {
  return await recordingAvailable(wordAudio(c.verse.verse_key, c.word.position)) === 200
}
function verseRecording(reference) {
  const source = verseRecordings.get(reference)
  if (!source) throw new Error(`Missing Husary Muallim recording for ${reference}`)
  const url = new URL(source, 'https://api.quran.com')
  const filename = reference.split(':').map(part => part.padStart(3, '0')).join('') + '.mp3'
  if (url.protocol !== 'https:' || url.hostname !== 'mirrors.quranicaudio.com'
    || url.pathname !== `/everyayah/Husary_Muallim_128kbps/${filename}`) {
    throw new Error(`Unexpected Husary Muallim recording location for ${reference}: ${url.href}`)
  }
  return url.href
}

for (const [id, predicate] of rules) {
  const limit = ['advanced-words', 'sentences'].includes(id) ? 200 : 40
  const contrast = id === 'heavy-light' || id === 'ra-heavy-light'
  let eligible = candidates.filter(predicate)
  // An annotation can continue into a second word. Choose the initiating word.
  if (annotationByLesson[id]) {
    eligible = eligible.filter(c => !c.i || !annotated.get(c.verse.verse_key)[c.i - 1].classes.has(annotationByLesson[id]))
  }
  let pool = id === 'sentences'
    ? eligible.filter(c => c.verseWords.every(word => !/\s/u.test(word.text_uthmani)))
    : eligible.filter(c => !isPhrase(id, c) && !/\s/u.test(c.word.text_uthmani))
  if (!pool.length) {
    pool = eligible.filter(c => c.next && isPhrase(id, c) && boundaryAnnotated(c, id)
      && !/\s/u.test(c.word.text_uthmani + c.next.text_uthmani))
  }
  const spelling = c => readingWords(c, id).map(word => word.text_uthmani).join(' ')
  pool.sort((a, b) => complexity(a, id) - complexity(b, id) || a.verse.id - b.verse.id || a.i - b.i)
  pool = [...new Map(pool.slice().reverse().map(c => [spelling(c), c])).values()]
    .sort((a, b) => complexity(a, id) - complexity(b, id) || a.verse.id - b.verse.id || a.i - b.i)
  const seen = new Set()
  const chosen = []
  const length = c => letterCount(spelling(c))
  const buckets = id === 'sentences'
    ? [...[3, 4, 5, 6].map(size => pool.filter(c => c.verseWords.length === size)), pool.filter(c => c.verseWords.length >= 7)]
    : id === 'advanced-words'
      ? [...[6, 7, 8, 9].map(size => pool.filter(c => length(c) === size)), pool.filter(c => length(c) >= 10)]
      : [pool.filter(c => length(c) <= 3), ...[4, 5, 6].map(size => pool.filter(c => length(c) === size)), pool.filter(c => length(c) >= 7)]
  const add = async c => {
    if (seen.has(spelling(c)) || chosen.length >= limit
      || contrast && chosen.filter(item => isHeavy(item, id) === isHeavy(c, id)).length >= limit / 2) return false
    seen.add(spelling(c))
    if (readingWords(c, id).length === 1 && !await playable(c)) return false
    chosen.push(c)
    return true
  }
  if (id === 'heavy-light') {
    for (const letter of heavyLetters) {
      if (chosen.some(c => c.word.text_uthmani.includes(letter))) continue
      for (const c of pool.filter(c => c.word.text_uthmani.includes(letter))) {
        if (await add(c)) break
      }
    }
  }
  for (const bucket of buckets) {
    const count = Math.min(limit / 5, bucket.length)
    const preferred = Array.from({ length: count }, (_, i) => bucket[count === 1 ? 0 : Math.round(i * (bucket.length - 1) / (count - 1))])
    let added = 0
    for (const c of [...preferred, ...bucket]) {
      if (await add(c)) added++
      if (added === count) break
    }
  }
  for (const c of pool) {
    if (chosen.length >= limit) break
    await add(c)
  }
  chosen.sort((a, b) => complexity(a, id) - complexity(b, id) || a.verse.id - b.verse.id || a.i - b.i)
  if (id === 'sentences') {
    const pending = [...chosen]
    await Promise.all(Array.from({ length: 5 }, async () => {
      while (pending.length) {
        const candidate = pending.shift()
        const url = verseRecording(candidate.verse.verse_key)
        if (await recordingAvailable(url) !== 200) throw new Error(`Husary Muallim recording is unavailable: ${url}`)
      }
    }))
  }
  await writeFile(path.join(cache, 'audio-status.json'), JSON.stringify(audioStatus, null, 2))
  console.log(`${id}: ${chosen.length} distinct examples (${id === 'sentences' ? 0 : chosen.filter(c => readingWords(c, id).length > 1).length} reading-only) / ${pool.length} candidates`)
  if (pool.length && !chosen.length) throw new Error(`No suitable examples could be selected for ${id}`)
  if (!chosen.length) deferredLessons.push(id)
  result[id] = chosen.map((c, i) => ({
    id: `${id}-${c.verse.verse_key}-${c.word.position}`,
    reference: c.verse.verse_key,
    chapter: c.verse.chapterName,
    ...(contrast ? { isHeavy: isHeavy(c, id) } : {}),
    ...(['fathatayn', 'kasratayn', 'dammatayn'].includes(id) ? { verseWordCount: c.verseWords.length } : {}),
    words: readingWords(c, id).map(word => extract(word, c.verse.verse_key)),
    ...(id === 'sentences' ? { recitation: { name: `${muallim.reciter_name} (${muallim.style})`, audio: verseRecording(c.verse.verse_key) } } : {}),
    difficulty: i < chosen.length / 4 ? 'First steps' : i < chosen.length / 2 ? 'Finding your rhythm' : i < chosen.length * 3 / 4 ? 'Growing confidence' : 'A little stretch',
    score: complexity(c, id),
    repeated: chosen.slice(0, i).some(p => spelling(p) === spelling(c)),
  }))
}
await mkdir(path.join(root, 'src', 'data'), { recursive: true })
const previousTanweenPath = path.join(root, 'src', 'data', 'legacy-tanween-example-ids.json')
try { await readFile(previousTanweenPath) }
catch (error) {
  if (error.code !== 'ENOENT') throw error
  const previous = JSON.parse(await readFile(path.join(root, 'src', 'data', 'curriculum.json'), 'utf8'))
  await writeFile(previousTanweenPath, JSON.stringify(Object.fromEntries(
    ['fathatayn', 'kasratayn', 'dammatayn'].map(id => [id, previous[id].map(example => example.id)]),
  ), null, 2) + '\n')
}
const legacyPath = path.join(root, 'src', 'data', 'legacy-example-ids.json')
try { await readFile(legacyPath) }
catch (error) {
  if (error.code !== 'ENOENT') throw error
  const previous = JSON.parse(await readFile(path.join(root, 'src', 'data', 'curriculum.json'), 'utf8'))
  await writeFile(legacyPath, JSON.stringify(Object.fromEntries(Object.entries(previous).map(([id, examples]) => [id, examples.map(example => example.id)])), null, 2) + '\n')
}
await writeFile(path.join(root, 'src', 'data', 'curriculum.json'), JSON.stringify(result, null, 2) + '\n')
await writeFile(path.join(root, 'src', 'data', 'provenance.json'), JSON.stringify({
  source: 'Quran.com API v4',
  text: 'https://api.quran.com/api/v4/verses/by_chapter/',
  annotations: 'https://api.quran.com/api/v4/quran/verses/uthmani_tajweed',
  generated: new Date().toISOString().slice(0, 10),
  verses: verses.length,
  excludedVerses,
  unavailableRecordings: Object.entries(audioStatus).filter(([, status]) => status === 404).map(([url]) => url),
  audioPolicy: 'Single-word clips and complete Husary Muallim sentence-verse recordings returned HTTP 200 with an audio content type. Two-word rule excerpts are reading-only; individual word clips are never concatenated. Availability results are cached in .corpus/audio-status.json; delete that file to recheck the CDN.',
  audioMapping: 'Use padded chapter, verse and logical word position, as Quran.com frontend playWordAudio does. Do not use the legacy API audio_url: its offsets can count pause/rub signs and play a different word.',
  audioMappingSource: 'https://github.com/quran/quran.com-frontend-next/blob/4e2473e7fc659554f493234833f2466146a0c5b4/src/components/dls/QuranWord/playWordAudio.ts',
  deferredLessons,
  sentenceAudio: { reciter: `${muallim.reciter_name} (${muallim.style})`, reciterId: 12, source: 'https://api.quran.com/api/v4/quran/recitations/12', policy: 'Play one complete verse recording matching the displayed full verse.' },
  readingOnlyLessons: Object.entries(result).filter(([, examples]) => examples.length && examples.every(example => example.words.length > 1 && !example.recitation)).map(([id]) => id),
  examples: Object.values(result).flat().length,
  soundWeightPolicy: 'Heavy/light lessons each balance 20 heavy and 20 light examples, ordered by written complexity. All seven heavy letters are represented; Ra and the lam of Allah are excluded from the general contrast. Ra examples contain one internally vowelled Ra: fatha/damma heavy, kasra light. Sukoon and word-final Ra exceptions, nasal shadda and advanced madd are excluded.',
  policy: 'Up to 40 distinct examples per rule step and 200 each for advanced words and sentences. Tanween examples never use the final word of a verse; isolated recordings may still use a stopping ending. Qalqala practises annotated internal qaf, ta, ba, jim and dal with sukoon, without introducing shadda, tanween or madd. Prefer single-word examples, sampled across word lengths where the taught marks allow. If a rule requires joining words, use two adjacent Quran words sharing its boundary annotation and disable recitation. Advanced words span 6 to 10+ letters; sentences use complete short verses of 3-8 words with matching full-verse Husary Muallim recordings. Within-word tajweed checks require both letters in the same annotated span and written word. Order is an orthographic complexity heuristic, not a teacher-certified reading assessment.',
}, null, 2) + '\n')
