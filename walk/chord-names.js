export const noteNames = 'C D♭ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')
const qualities = {
  '0,4,7': '',
  '0,3,7': 'm',
  '0,3,6': 'dim',
  '0,5,7': 'sus4',
  '0,4,7,10': '7',
  '0,4,7,11': 'maj7',
  '0,3,7,10': 'm7',
  '0,2,3,7,10': 'm9',
  '0,2,4,7,10': '9',
}
export function chordName(tones) {
  const root = tones[0]
  const notes = tones.map((p) => ((p - root) / 100 + 12) % 12).sort((a, b) => a - b)
  return noteNames[root / 100] + (qualities[notes.join()] ?? '…')
}

// Like Mode Collapse's ByChord with a repeatable first tonic. Equivalent
// voicings have one address. A seventh and its triad have separate plates.
export const chordKey = ([root, ...others]) => [root, ...others.sort((a, b) => a - b)].join()
