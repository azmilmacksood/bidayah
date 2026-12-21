export interface Lesson {
  id: string
  title: string
  arabic: string
  phase: string
  subtitle: string
  sound: string
  instruction: string
  steps: [string, string, string]
  tip: string
  connection?: boolean
  stopping?: boolean
  practice?: boolean
}

export const lessons: Lesson[] = [
  {
    id: 'fatha', title: 'Fatha', arabic: 'بَ', phase: 'Harakat',
    subtitle: 'One little mark. One open sound.', sound: 'a',
    instruction: 'The small stroke above a letter is fatha. Open your mouth for a short “a”, as in “about”. Do not stretch it.',
    steps: ['Notice the stroke above each letter.', 'Say each letter with a short “a”.', 'Join the sounds gently, from right to left.'],
    tip: 'Want to revisit a letter? Open Lessons → Learn the letters, or use the letter builder below. Practise the sounds with a teacher.',
  },
  {
    id: 'kasra', title: 'Fatha + kasra', arabic: 'بَ بِ', phase: 'Harakat',
    subtitle: 'Keep “a”. Add a gentle “i”.', sound: 'a · i',
    instruction: 'Kasra is the small stroke below a letter. It gives a short “i”, like the vowel in “sit”. Look above or below before you read.',
    steps: ['Find the stroke below the letter.', 'Switch gently between “a” and “i”.', 'Read the whole word without lengthening either sound.'],
    tip: 'There is no damma in this step. Take your time hearing the difference between the two familiar sounds.',
  },
  {
    id: 'damma', title: 'Fatha + kasra + dhamma', arabic: 'بَ بِ بُ', phase: 'Harakat',
    subtitle: 'A small round mark. A short “u”.', sound: 'a · i · u',
    instruction: 'Damma looks like a tiny waw above a letter. Round your lips for a short “u”, like the vowel in “put”.',
    steps: ['Find fatha, kasra and damma.', 'Read each letter with its own vowel.', 'Blend slowly, keeping all three vowels short.'],
    tip: 'Accuracy comes before speed. Say one letter, pause, then join it to the next.',
  },
  {
    id: 'fathatayn', title: 'Fathatayn', arabic: 'بً', phase: 'Tanween',
    subtitle: 'Two strokes. A little “n” at the end.', sound: 'an',
    instruction: 'Two fatha strokes give “an” when continuing. The extra noon sound is heard, but no noon letter is written.',
    steps: ['Find the doubled fatha.', 'Add a light “n”: “an”.', 'Read in connected form for this exercise.'],
    tip: 'These words are not at the end of their verses. Practise “an” when continuing; stopping changes the ending. A supporting alif is not an extra syllable.',
  },
  {
    id: 'kasratayn', title: 'Kasratayn', arabic: 'بٍ', phase: 'Tanween',
    subtitle: 'The same idea, now below.', sound: 'in',
    instruction: 'Two kasra strokes below a letter give “in” when continuing. Keep the vowel short, then add the noon sound.',
    steps: ['Look below the final letter.', 'Say “i”, then the light “n”.', 'Join it to the rest of the word.'],
    tip: 'These words are not at the end of their verses. Practise “in” when continuing. An isolated word recording may still use a stopping ending; use a teacher for connected reading.',
  },
  {
    id: 'dammatayn', title: 'Dhammatayn', arabic: 'بٌ', phase: 'Tanween',
    subtitle: 'Round your lips. Finish with “n”.', sound: 'un',
    instruction: 'The doubled damma gives “un” when continuing. It is the third tanween sound: an, in, un.',
    steps: ['Spot the doubled damma.', 'Round your lips for “u”.', 'Finish with a gentle “n”, without adding a vowel after it.'],
    tip: 'These words are not at the end of their verses. Compare the connected endings: an · in · un. An isolated recording may still stop; practise the ending with a teacher.',
  },
  {
    id: 'sukoon', title: 'Sukoon', arabic: 'بْ', phase: 'Sukoon, Shadda & Madd',
    subtitle: 'Meet sukoon. No extra vowel.', sound: 'no vowel',
    instruction: 'Sukoon means the letter has no vowel. Join it to the sound before it: “ab”, not “aba”. In Uthmani script it can look like a small head of kha.',
    steps: ['Find the sukoon mark.', 'Read the vowel before it.', 'Close onto the quiet letter without adding “a”, “i” or “u”.'],
    tip: 'Some quiet letters have a special release. Practise this gently in the next lesson, Qalqala.',
  },
  {
    id: 'qalqala', title: 'Qalqala', arabic: 'قْ طْ بْ جْ دْ', phase: 'Sukoon, Shadda & Madd',
    subtitle: 'A small, clear release. No extra vowel.', sound: 'gentle release',
    instruction: 'When ق ط ب ج د carry sukoon, release the sound clearly with a light bounce. Do not add “a”, “i” or “u”. These examples practise qalqala inside a word.',
    steps: ['Find ق ط ب ج or د with sukoon.', 'Read the vowel before it, then release the quiet letter clearly.', 'Continue to the next letter without adding a vowel.'],
    tip: 'Also written “qalqalah”. Listen and follow a qualified teacher: a release is not a new syllable. Qalqala becomes stronger when stopping; that is later stopping practice.',
  },
  {
    id: 'shadda', title: 'Shadda', arabic: 'بّ', phase: 'Sukoon, Shadda & Madd',
    subtitle: 'One written letter. Two joined sounds.', sound: 'double',
    instruction: 'Shadda doubles a consonant. Close onto the first, then release the second with its vowel. Do not insert a vowel between them.',
    steps: ['Find the small w-shaped shadda.', 'Hold the first part of the consonant.', 'Release into the vowel on the doubled letter.'],
    tip: 'Noon and meem with shadda have an extra nasal quality. They get their own gentle steps after natural madd.',
  },
  {
    id: 'madd', title: 'Madd', arabic: 'بَا', phase: 'Sukoon, Shadda & Madd',
    subtitle: 'Natural madd. A calm two counts.', sound: '2 counts',
    instruction: 'A fatha before alif, kasra before a quiet ya, or damma before a quiet waw makes a long vowel. Hold natural madd for two counts.',
    steps: ['Find the long-vowel pair.', 'Keep one smooth sound for two even counts.', 'Return to short vowels without rushing.'],
    tip: 'Not every alif, waw or ya is a madd letter. Small alif and small waw/ya can also show long vowels in Quranic spelling.',
  },
  {
    id: 'heavy-light', title: 'Heavy and light letters', arabic: 'خ ص ض غ ط ق ظ', phase: 'Heavy & Light',
    subtitle: 'A full sound. A gentle contrast.', sound: 'heavy / light',
    instruction: 'The seven heavy letters are خ ص ض غ ط ق ظ. Raise the back of your tongue gently for a fuller sound. Keep the other letters in these examples light; do not make the whole word heavy.',
    steps: ['Find any of the seven heavy letters.', 'Listen, then read the word slowly.', 'Compare with a light example and let the tongue relax.'],
    tip: 'Tafkhim means a full, heavy sound; tarqiq means a light sound, not a quieter volume. The seven letters stay heavy even with kasra, though the degree varies. Alif follows the preceding letter. Ra and the lam in Allah have their own rules; those exceptions are excluded here. A teacher should model tongue position.',
  },
  {
    id: 'ra-heavy-light', title: 'Heavy and light Ra', arabic: 'رَ رُ رِ', phase: 'Heavy & Light',
    subtitle: 'One letter. Two clear sounds.', sound: 'heavy / light Ra',
    instruction: 'For these first examples, Ra with fatha or damma is heavy: رَ رُ. Ra with kasra is light: رِ. Listen to Ra itself, even when another letter in the word is heavy.',
    steps: ['Find Ra and look at its vowel.', 'Use a full Ra for fatha or damma, and a light Ra for kasra.', 'Read through Ra into the next letter without adding an extra vowel.'],
    tip: 'This is an introduction to vowelled Ra only. Every example has one Ra, with a clear short vowel and another written letter after it, so word-final stopping does not change the target Ra. Ra with sukoon, temporary kasra, neighbouring heavy letters and stopping exceptions require later instruction with a qualified teacher.',
  },
  {
    id: 'noon-shadda', title: 'Ghunna Noon', arabic: 'نّ', phase: 'Ghunna',
    subtitle: 'Give noon a soft, resonant hum.', sound: '2-count ghunnah',
    instruction: 'A doubled noon has ghunnah: a nasal resonance held for two counts. Let the sound resonate through the nose without forcing it.',
    steps: ['Spot noon with shadda.', 'Keep the nasal sound for two counts.', 'Release into the vowel naturally.'],
    tip: 'Ghunnah is best learned by listening to a qualified teacher. Written transliteration cannot represent its full quality.',
  },
  {
    id: 'meem-shadda', title: 'Ghunna Meem', arabic: 'مّ', phase: 'Ghunna',
    subtitle: 'The same gentle hum, with the lips.', sound: '2-count ghunnah',
    instruction: 'A doubled meem also has two counts of ghunnah. Close the lips naturally, allowing the sound to resonate through the nose.',
    steps: ['Spot meem with shadda.', 'Close your lips gently and hold the nasal sound.', 'Continue into the vowel after two counts.'],
    tip: 'Compare noon and meem with shadda. Their articulation differs, but both need a clear, unforced ghunnah.',
  },
  {
    id: 'iqlab', title: 'Iqlab', arabic: 'نْ ← ب', phase: 'Noon Sakinah & Tanween',
    subtitle: 'Before ba, noon becomes a hidden meem.', sound: 'turn · hum',
    instruction: 'When noon sakinah or tanween comes before ba, change the noon sound to a concealed meem with two counts of ghunnah.',
    steps: ['Find noon sakinah or tanween before ba.', 'Change the noon sound toward meem.', 'Hold the nasal sound for two counts, then read ba.'],
    tip: 'A tiny meem in the Mushaf often marks this rule. These examples keep noon and ba inside one word so one recording contains the whole transition.',
    connection: true,
  },
  {
    id: 'ikhfa', title: 'Ikhfa of noon', arabic: 'نْ', phase: 'Noon Sakinah & Tanween',
    subtitle: 'Soften the noon. Keep its gentle hum.', sound: 'hide · hum',
    instruction: 'Before ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك, conceal noon sakinah or tanween between clear pronunciation and merging, with two counts of ghunnah.',
    steps: ['Find noon sakinah or tanween and the next letter.', 'Prepare the mouth for the following letter.', 'Conceal noon with ghunnah, then continue.'],
    tip: 'Do not pronounce a full clear noon, and do not double the next letter. A teacher can help with the subtle articulation.',
    connection: true,
  },
  {
    id: 'idgham-ghunnah', title: 'Idgham with ghunnah', arabic: 'ي ن م و', phase: 'Noon Sakinah & Tanween',
    subtitle: 'Let two words flow together.', sound: 'merge · hum',
    instruction: 'Across word boundaries, noon sakinah or tanween merges into ي ن م و with two counts of ghunnah.',
    steps: ['Notice the end of the first word.', 'Join into the next letter instead of saying a separate noon.', 'Keep two counts of nasal resonance.'],
    tip: 'This exercise needs connected reading. The single-word exceptions such as دُنْيَا keep their noon clear.',
    connection: true,
  },
  {
    id: 'idgham-clear', title: 'Idgham without ghunnah', arabic: 'ل ر', phase: 'Noon Sakinah & Tanween',
    subtitle: 'A clean merge, without the hum.', sound: 'merge',
    instruction: 'Across word boundaries, noon sakinah or tanween merges into lam or ra without holding a nasal sound.',
    steps: ['Find noon sakinah or tanween before lam or ra.', 'Merge directly into lam or ra.', 'Do not hold a two-count ghunnah here.'],
    tip: 'Compare this with the previous step. The difference is not speed: it is whether nasal resonance is held.',
    connection: true,
  },
  {
    id: 'izhar', title: 'Izhar of noon', arabic: 'ء ه ع ح غ خ', phase: 'Noon Sakinah & Tanween',
    subtitle: 'Sometimes the clearest sound is the right one.', sound: 'clear noon',
    instruction: 'Before ء ه ع ح غ خ, pronounce noon sakinah or tanween clearly. Do not merge it or add an extended ghunnah.',
    steps: ['Find the noon or tanween.', 'Notice the throat letter after it.', 'Keep both sounds clear and separate.'],
    tip: '“Izhar” is also written “Idhar”. The letters come from the throat; avoid squeezing or exaggerating them.',
    connection: true,
  },
  {
    id: 'meem-idgham', title: 'Idgham of meem', arabic: 'مْ م', phase: 'Meem Sakinah',
    subtitle: 'Two meems become one held meem.', sound: 'merge · hum',
    instruction: 'When meem sakinah meets another meem, merge them into one doubled meem with two counts of ghunnah.',
    steps: ['Find the two meems meeting.', 'Close your lips once, not twice.', 'Hold the nasal sound for two counts.'],
    tip: 'Read the two words together. You may see a shadda on the second meem in the Mushaf.',
    connection: true,
  },
  {
    id: 'meem-ikhfa', title: 'Ikhfa of meem', arabic: 'مْ ب', phase: 'Meem Sakinah',
    subtitle: 'A soft lip transition before ba.', sound: 'conceal · hum',
    instruction: 'When meem sakinah meets ba, conceal the meem with two counts of ghunnah before moving into ba. This is ikhfa shafawi.',
    steps: ['Find meem sakinah before ba.', 'Use a gentle lip position, without pressing.', 'Hold ghunnah for two counts and continue to ba.'],
    tip: 'Lip technique needs a live model. Follow a qualified teacher rather than trying to infer it from transliteration.',
    connection: true,
  },
  {
    id: 'muttasil', title: 'Madd wajib muttasil', arabic: 'جَاءَ', phase: 'Madd',
    subtitle: 'A long vowel meets hamza in one word.', sound: '4–5 counts',
    instruction: 'When a madd letter is followed by hamza in the same word, lengthen the madd. In the commonly taught Hafs route, use four or five counts consistently.',
    steps: ['Find the long vowel.', 'Check that hamza follows in the same word.', 'Hold the madd evenly for your teacher’s chosen count.'],
    tip: 'Do not confuse hamza with a bare alif. Follow one recitation route and your teacher’s consistent count.',
  },
  {
    id: 'munfasil', title: 'Madd jaiz munfasil', arabic: 'بِمَا أُنزِلَ', phase: 'Madd',
    subtitle: 'A long vowel reaches into the next word.', sound: '4–5 counts',
    instruction: 'When a word ends in a madd letter and the next word begins with pronounced hamza, lengthen the madd when joining. Four or five counts are commonly taught in Hafs via Shatibiyyah.',
    steps: ['Find the madd at the end of the first word.', 'Find hamza at the start of the next word.', 'Join the words with a steady extended madd.'],
    tip: 'Other authenticated Hafs routes differ. This course does not prescribe one duration for every route. The rule does not apply across a stop.',
    connection: true,
  },
  {
    id: 'lazim', title: 'Madd lazim', arabic: 'ٱلضَّآلِّينَ', phase: 'Madd',
    subtitle: 'An original sukoon. Six steady counts.', sound: '6 counts',
    instruction: 'A madd letter followed by an original sukoon, including the first half of a shadda, needs six counts. This remains when joining or stopping.',
    steps: ['Find the madd before an original quiet or doubled letter.', 'Hold one smooth sound for six counts.', 'Release clearly into the next consonant.'],
    tip: 'This rare rule has fewer simple words. Later examples include opening letters, which are read by their letter names with a teacher.',
  },
  {
    id: 'arid', title: 'Madd arid lis-sukoon', arabic: 'ٱلرَّحِيمِ', phase: 'Madd',
    subtitle: 'A gentle lengthening when you stop.', sound: '2 · 4 · 6 counts',
    instruction: 'When stopping makes the last consonant quiet and a madd letter comes immediately before it, hold the madd for two, four or six counts.',
    steps: ['Read to the end of the example.', 'Stop without sounding the final short vowel.', 'Hold the preceding madd for a consistent two, four or six counts.'],
    tip: 'This step is specifically for stopping, not joining. Word-by-word audio and transliteration may preserve connected endings; use the full verse and a teacher to model a stop.',
    stopping: true,
  },
  {
    id: 'advanced-words', title: 'Mixed words', arabic: 'كَلِمَات', phase: 'Advanced reading',
    practice: true,
    subtitle: 'Bring the sounds together in longer words.', sound: 'read · blend',
    instruction: 'Read longer Quranic words using the vowel marks, quiet letters, doubled letters and long vowels you have practised. Work through the letters, then blend the whole word.',
    steps: ['Notice the vowels and long sounds.', 'Build the word a few letters at a time.', 'Read the whole word smoothly without rushing.'],
    tip: 'Length alone does not determine difficulty. Revisit earlier lessons whenever a sound needs more practice.',
  },
  {
    id: 'sentences', title: 'Sentences', arabic: 'آيَات', phase: 'Advanced reading',
    practice: true,
    subtitle: 'Read a short Quran verse, one word at a time.', sound: 'read · connect',
    instruction: 'These examples are complete short Quran verses. Read each word carefully, then join the words with the tajweed rules you have learned. Follow your teacher for connected reading and the final stop.',
    steps: ['Read each word slowly.', 'Notice where sounds meet between words.', 'Read the whole verse together, then stop with your teacher’s guidance.'],
    tip: 'A complete verse is not always a complete grammatical sentence. These are unaltered Quran verses, not assembled phrases. Listen to Sheikh Husary Muallim for a complete recording of the displayed verse.',
    connection: true,
  },
]
