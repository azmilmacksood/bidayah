import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'

const curriculum = JSON.parse(await readFile(new URL('../src/data/curriculum.json', import.meta.url), 'utf8'))
const entries = Object.entries(curriculum)
const letters = '[بتثجحخدذرزسشصضطظعغفقكلمنهويءأإؤئ]'
const text = example => example.words.map(w => w.text).join(' ')
const strict = vowels => new RegExp(`^(?:${letters}[${vowels}]){2,}$`, 'u')
const tanween = mark => new RegExp(`^(?:${letters}[َُِ])+(?:${letters}${mark})(?:ا)?$`, 'u')
const paired = ['idgham-ghunnah', 'idgham-clear', 'meem-idgham', 'meem-ikhfa', 'munfasil']
const letterCount = value => [...value.replace(/[\u064b-\u065f\u0670\u06d6-\u06edـ]/gu, '')].filter(char => /\p{L}/u.test(char)).length

test('all rule lessons have 40 distinct examples and extended sections have 200 each', () => {
  assert.equal(entries.length, 27)
  const ids = new Set()
  for (const [id, examples] of entries) {
    assert.equal(examples.length, ['advanced-words', 'sentences'].includes(id) ? 200 : 40, id)
    assert.equal(new Set(examples.map(text)).size, examples.length, `${id}: distinct spellings`)
    for (const [index, example] of examples.entries()) {
      assert(!ids.has(example.id))
      ids.add(example.id)
      assert.match(example.reference, /^\d{1,3}:\d{1,3}$/)
      if (id === 'sentences') assert(example.words.length >= 3 && example.words.length <= 8)
      else assert.equal(example.words.length, paired.includes(id) ? 2 : 1, id)
      for (let position = 1; position < example.words.length; position++) {
        assert.equal(example.words[position].position, example.words[position - 1].position + 1, `${id}: adjacent source words`)
      }
      if (index) assert(example.score >= examples[index - 1].score, `${id}: easy to difficult`)
      for (const word of example.words) {
        assert.match(word.text, /\p{Script=Arabic}/u)
        assert.doesNotMatch(word.text, /\s/u, 'A merged API word must not hide two written words')
        assert(word.sourceText && word.transliteration && word.meaning)
        assert.match(word.audio, /^https:\/\/audio.qurancdn.com\/wbw\/\d{3}_\d{3}_\d{3}\.mp3$/)
        assert(word.position > 0)
        assert(!/[<>]/u.test(word.text + word.transliteration + word.meaning), 'No raw HTML content')
      }
    }
  }
  assert.equal(ids.size, 1400)
})

test('longer words are taught deliberately without relaxing the introductory vowel constraints', () => {
  for (const [id, examples] of entries.filter(([, items]) => items.length)) {
    const sizes = examples.map(example => letterCount(text(example)))
    assert(sizes.some(size => size >= 4), `${id}: four-letter practice`)
    if (!['kasratayn', 'dammatayn'].includes(id)) assert(sizes.some(size => size >= 5), `${id}: five-letter practice`)
    if (!['fatha', 'kasra', 'fathatayn', 'kasratayn', 'dammatayn'].includes(id)) {
      assert(sizes.some(size => size >= 6), `${id}: six-letter practice`)
    }
    if (['sukoon', 'shadda', 'madd', 'noon-shadda', 'meem-shadda', 'iqlab', 'ikhfa', 'izhar', 'muttasil', 'lazim', 'arid'].includes(id)) {
      assert(sizes.some(size => size >= 7), `${id}: longer advanced words`)
      assert(sizes.filter(size => size >= 6).length >= 8, `${id}: not just one long token`)
    }
  }
})

test('first three steps never introduce untaught vowel signs or consonant clusters', () => {
  for (const example of curriculum.fatha) assert(strict('َ').test(text(example)), text(example))
  for (const example of curriculum.kasra) {
    assert(strict('َِ').test(text(example)), text(example))
    assert.match(text(example), /ِ/u)
  }
  for (const example of curriculum.damma) {
    assert(strict('َُِ').test(text(example)), text(example))
    assert.match(text(example), /ُ/u)
  }
})

test('tanween steps exclude sukoon, shadda and madd except the fathatayn carrier alif', () => {
  for (const [id, mark] of [['fathatayn', 'ً'], ['kasratayn', 'ٍ'], ['dammatayn', 'ٌ']]) {
    for (const example of curriculum[id]) assert(tanween(mark).test(text(example)), `${id}: ${text(example)}`)
  }
})

test('tanween selections never use the final word of a verse', () => {
  for (const id of ['fathatayn', 'kasratayn', 'dammatayn']) {
    for (const example of curriculum[id]) {
      assert(Number.isInteger(example.verseWordCount), `${id}: full-verse word count is required`)
      assert(example.words[0].position < example.verseWordCount, `${id}: ${example.reference} must continue to another word`)
    }
  }
})

test('Qalqala models internal sukoon on all five letters without introducing later rules', () => {
  const covered = new Set()
  for (const example of curriculum.qalqala) {
    const word = text(example)
    const triggers = [...word.matchAll(/([قطبجد])ْ(?=\p{L})/gu)]
    assert(triggers.length, example.id)
    triggers.forEach(([, letter]) => covered.add(letter))
    assert.doesNotMatch(word, /[ًٌٍّٰٓٱۥۦاآ]/u)
    assert.doesNotMatch(word, /ِ[يى](?![ًٌٍَُِّ])|ُو(?![ًٌٍَُِّ])/u)
  }
  assert.deepEqual([...covered].sort(), [...'قطبجد'].sort())
})

test('sound-weight lessons balance heavy/light examples without advanced marks or Ra exceptions', () => {
  const heavy = /[خصضغطقظ]/u
  for (const id of ['heavy-light', 'ra-heavy-light']) {
    const examples = curriculum[id]
    assert.equal(examples.filter(example => example.isHeavy === true).length, 20)
    assert.equal(examples.filter(example => example.isHeavy === false).length, 20)
    for (const example of examples) {
      const word = text(example)
      assert.match(word, /[َُِ]/u, `${id}: exclude unvowelled disconnected letters`)
      assert.doesNotMatch(word, /[ٓۥۦٱًٌٍ]|[نم]ّ/u)
      assert.doesNotMatch(word.replace(/\p{M}|ـ/gu, ''), /لله/u)
      if (id === 'heavy-light') {
        assert.doesNotMatch(word, /ر/u)
        assert.equal(example.isHeavy, heavy.test(word))
      } else {
        assert.equal([...word.matchAll(/ر/gu)].length, 1)
        assert.match(word, /ر[َُِ](?=\p{L})/u, 'Use an internally vowelled Ra, not a stopping or sukoon exception')
        assert.equal(example.isHeavy, /ر[َُ]/u.test(word))
      }
    }
  }
  for (const letter of ['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ']) {
    assert(curriculum['heavy-light'].some(example => text(example).includes(letter)), `Cover heavy ${letter}`)
  }
  for (const vowel of ['َ', 'ُ', 'ِ']) {
    assert(curriculum['ra-heavy-light'].some(example => text(example).includes(`ر${vowel}`)), `Cover Ra with ${vowel}`)
  }
})

test('sukoon and shadda lessons do not borrow later long-vowel or nasal-shadda rules', () => {
  for (const example of curriculum.sukoon) {
    assert.match(text(example), /ْ/u)
    assert.doesNotMatch(text(example), /[ّٰٓاٱۥۦ]/u)
  }
  for (const example of curriculum.shadda) {
    assert.match(text(example), /ّ/u)
    assert.doesNotMatch(text(example), /[نم]ّ|[ٰٓٱاۥۦ]|َا|ُو(?![ًٌٍَُِّ])|ِ[يى](?![ًٌٍَُِّ])/u)
  }
  for (const example of curriculum['noon-shadda']) assert.match(text(example), /نّ/u)
  for (const example of curriculum['meem-shadda']) assert.match(text(example), /مّ/u)
  for (const example of curriculum.madd) {
    assert.match(text(example), /َا|َـ?ٰ|ِ[يى](?![ًٌٍَُِّ])|ُو(?![ًٌٍَُِّ])/u)
    assert.doesNotMatch(text(example), /[ٓۥۦٱ]|[نم]ّ/u)
  }
})

test('every selected word, reference, transliteration and audio URL matches downloaded Quran source', async t => {
  let verses
  try {
    verses = JSON.parse(await readFile(new URL('../.corpus/verses.json', import.meta.url), 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    t.skip('Run npm run curriculum:generate to download the independent Quran source cache.')
    return
  }
  const byReference = new Map(verses.map(verse => [verse.verse_key, verse]))
  for (const [id, examples] of entries) {
    for (const example of examples) {
      const verse = byReference.get(example.reference)
      assert(verse, example.reference)
      assert.equal(example.chapter, verse.chapterName)
      if (['fathatayn', 'kasratayn', 'dammatayn'].includes(id)) {
        assert.equal(example.verseWordCount, verse.words.filter(word => word.char_type_name === 'word').length, example.id)
      }
      for (const word of example.words) {
        const source = verse.words.find(w => w.position === word.position)
        assert(source, `${example.reference}:${word.position}`)
        assert.equal(word.sourceText, source.text_uthmani)
        assert.equal(word.text, source.text_uthmani.replace(/[\u06d6-\u06e0\u06e2-\u06e4\u06e7-\u06ed]/gu, '').trim())
        assert.equal(word.transliteration, source.transliteration.text)
        assert.equal(word.meaning, source.translation.text)
        const [chapter, ayah] = example.reference.split(':')
        const location = [chapter, ayah, String(source.position)].map(n => n.padStart(3, '0')).join('_')
        assert.equal(word.audio, `https://audio.qurancdn.com/wbw/${location}.mp3`)
      }
    }
  }
})

test('reported 2:189 audio regression uses logical word positions, not pause-sign offsets', () => {
  const example = curriculum.kasra.find(e => text(e) === 'عَنِ')
  assert(example)
  assert.equal(example.reference, '2:189')
  assert.equal(example.words[0].position, 2)
  assert.equal(example.words[0].audio, 'https://audio.qurancdn.com/wbw/002_189_002.mp3')
  assert.notEqual(example.words[0].audio, 'https://audio.qurancdn.com/wbw/002_189_003.mp3')
})

test('iqlab, ikhfa and izhar contain their triggering letter inside the recorded word', () => {
  for (const example of curriculum.iqlab) assert.match(text(example), /ن[\p{M}ـ]*ب/u)
  for (const example of curriculum.ikhfa) assert.match(text(example), /ن[\p{M}ـ]*[تثجدذزسشصضطظفقك]/u)
  for (const example of curriculum.izhar) assert.match(text(example), /نْ[ءأإهعحغخ]/u)
})

test('muttasil contains hamza in one word and munfasil reaches the next word', () => {
  for (const example of curriculum.muttasil) {
    assert.equal(example.words.length, 1)
    assert.match(text(example).replace(/ـ/gu, ''), /(?:َ[اىٰ]|ُو|ِي|ٰ|آ)[ٓ]*[ءأإؤئ]/u)
  }
  for (const example of curriculum.munfasil) {
    assert.equal(example.words.length, 2)
    assert.match(example.words[0].text, /[اوىيٰ]ٓ?$/u)
    assert.match(example.words[1].text, /^[أإء]/u)
  }
})

test('paired nasal rules contain the right letters on the word boundary', () => {
  for (const [id, following] of [['idgham-ghunnah', /^[ينمو]/u], ['idgham-clear', /^[لر]/u], ['meem-idgham', /^م/u], ['meem-ikhfa', /^ب/u]]) {
    for (const example of curriculum[id]) {
      assert.match(example.words[0].text, id.startsWith('meem-') ? /م[ْۡ]?$/u : /ن[ْۡ]?$|[ًٌٍ][اى]?$/u)
      assert.match(example.words[1].text, following)
    }
  }
})

test('paired rules share the actual boundary annotation, not an unrelated class in the verse', async t => {
  let verses
  try { verses = JSON.parse(await readFile(new URL('../.corpus/tajweed.json', import.meta.url), 'utf8')).verses }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    t.skip('Run npm run curriculum:generate for independent annotation checks.')
    return
  }
  const annotations = new Map(verses.map(verse => [verse.verse_key, verse.text_uthmani_tajweed]))
  const lettersOnly = value => value.replace(/[^\p{L}]/gu, '').replace(/ٱ/gu, 'ا')
  for (const [id, name] of [['idgham-ghunnah', 'idgham_ghunnah'], ['idgham-clear', 'idgham_wo_ghunnah'], ['meem-idgham', 'idgham_shafawi'], ['meem-ikhfa', 'ikhafa_shafawi']]) {
    for (const example of curriculum[id]) {
      const spans = [...annotations.get(example.reference).matchAll(new RegExp(`<tajweed class=${name}>(.*?)</tajweed>`, 'gu'))]
      assert(spans.some(([, span]) => {
        const parts = span.replace(/<[^>]+>/gu, '').trim().split(/\s+/u)
        return parts.length === 2 && lettersOnly(example.words[0].text).endsWith(lettersOnly(parts[0]))
          && lettersOnly(example.words[1].text).startsWith(lettersOnly(parts[1]))
      }), example.id)
    }
  }
})

test('extended practice includes long mixed words and complete short Quran verses', async t => {
  assert(curriculum['advanced-words'].every(example => letterCount(text(example)) >= 6))
  assert(curriculum['advanced-words'].some(example => letterCount(text(example)) >= 10))
  for (const size of [3, 4, 5, 6, 7, 8]) {
    assert(curriculum.sentences.some(example => example.words.length === size), `${size}-word verses`)
  }
  let verses
  try { verses = JSON.parse(await readFile(new URL('../.corpus/verses.json', import.meta.url), 'utf8')) }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    t.skip('Run npm run curriculum:generate for independent full-verse checks.')
    return
  }
  const byReference = new Map(verses.map(verse => [verse.verse_key, verse]))
  for (const example of curriculum.sentences) {
    const words = byReference.get(example.reference).words.filter(word => word.char_type_name === 'word')
    assert.deepEqual(example.words.map(word => word.sourceText), words.map(word => word.text_uthmani), example.reference)
  }
})

test('only full sentence verses have matching Husary Muallim recordings', async t => {
  for (const [id, examples] of entries) {
    for (const example of examples) {
      if (id !== 'sentences') {
        assert.equal(example.recitation, undefined, `${id}: retain single-word audio or disabled paired audio`)
        continue
      }
      assert.equal(example.recitation.name, 'Mahmoud Khalil Al-Husary (Muallim)')
      const filename = example.reference.split(':').map(part => part.padStart(3, '0')).join('') + '.mp3'
      assert.equal(example.recitation.audio, `https://mirrors.quranicaudio.com/everyayah/Husary_Muallim_128kbps/${filename}`)
    }
  }
  let catalog
  try { catalog = JSON.parse(await readFile(new URL('../.corpus/husary-muallim.json', import.meta.url), 'utf8')).audio_files }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    t.skip('Run npm run curriculum:generate for independent reciter-catalog checks.')
    return
  }
  const recordings = new Map(catalog.map(recording => [recording.verse_key, new URL(recording.url, 'https://api.quran.com').href]))
  const reciters = JSON.parse(await readFile(new URL('../.corpus/reciters.json', import.meta.url), 'utf8')).recitations
  assert.equal(reciters.find(reciter => reciter.id === 12)?.style, 'Muallim')
  for (const example of curriculum.sentences) assert.equal(example.recitation.audio, recordings.get(example.reference), example.reference)
})
