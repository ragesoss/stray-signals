import assert from 'node:assert/strict'
import { art, score, paths, svg } from './marks.js'
import { pc, fifths, lattice, harmony } from './palette.js'
import { paintAt, pigments, spelling, colours } from './inks.js'
import { pdf } from './print.js'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b)
assert.deepEqual(score(), [
  [0, 3, 7],
  [7, 11, 14],
  [0, 3, 7],
  [7, 11, 14],
  [0, 0, 0],
])
assert.equal(svg(), svg({ leap: 7, home: 3, away: 4, collapse: 0 }))
const changed = paths({ home: 4 }),
  initial = paths()
for (let k = 0; k <= 4; k++)
  for (let i = 0; i < 3; i++) {
    const p = initial(i, k),
      q = changed(i, k)
    near(q.pitch - p.pitch, i === 1 && (k === 0 || k === 2) ? 1 : 0)
    for (const side of ['m', 's'])
      assert.equal(JSON.stringify(p[side]) === JSON.stringify(q[side]), q.pitch === p.pitch)
  }
for (const home of [3, 4])
  for (const away of [3, 4])
    for (const leap of [6, 7, 8])
      for (const collapse of [0, 0.37, 1]) {
        const o = { home, away, leap, collapse },
          point = paths(o)
        for (let i = 0; i < 3; i++) {
          const { m, s } = point(i, 4)
          for (const v of [...m, ...s]) near(v, 0)
        }
        for (let j = 0; j <= 120; j++) {
          const t = j / 30
          const [a, b, c] = [0, 1, 2].map((i) => point(i, t))
          for (const v of [b, c]) {
            near((v.m[1] - a.m[1]) / -4.6, v.pitch - a.pitch)
            // Undo the optical slant and width correction to recover the
            // pen-tip distance, in units of 2.82 per semitone.
            const dy = v.s[1] - a.s[1],
              dx = (v.s[0] - a.s[0] + 0.3 * dy) / 1.5
            near(Math.hypot(dx, dy) / 2.82, v.pitch - a.pitch)
            if (collapse === 1) {
              near(v.m[1], a.m[1])
              near(v.s[0], a.s[0])
              near(v.s[1], a.s[1])
            }
          }
        }
        for (const small of [true, false])
          for (const which of ['m', 's', 'pair']) {
            const {
              bounds: [l, t, r, b],
              body,
            } = art({ ...o, small, which })
            assert(!body.includes('NaN') && !body.includes('Infinity'))
            assert.equal(body.match(/<circle/g).length, 1)
            const lines = new Set(
              [...body.matchAll(/data-hand="(.)" data-voice="(.)"/g)].map((m) => m[1] + m[2]),
            )
            assert.equal(lines.size, (small ? 2 : 3) * (which === 'pair' ? 2 : 1))
            const ids = new Set([...body.matchAll(/id="([^"]+)"/g)].map((m) => m[1]))
            for (const [, id] of body.matchAll(/url\(#([^)]+)\)/g)) assert(ids.has(id))
            assert(l < 0 && t < 0 && r > 0 && b > 0)
          }
      }
console.log(
  'Unison · shared notes, pitch and pen intervals, collapse, six exports × 36 settings passed',
)

assert.equal(spelling(9, 11, 7), 'G♯')
assert.equal(spelling(9, 3, 3), 'C')
assert.equal(spelling(6, 4, 3), 'A♯')
assert.equal(spelling(0, 10, 7), 'B♭')
assert.equal(spelling(9, 14, 9), 'B')
const pulses = [
  { name: 'drum', pitch: 2200, amount: 1, t: 0 },
  { name: 'bass', pitch: -1200, amount: 1, t: 0.25 },
  { name: 'pluck', t: 0.3, amount: 1 },
]
const attack = paintAt(pulses, 0.625)
assert.equal(attack.length, 1)
assert.equal(attack[0].note, 0)
assert.deepEqual(paintAt(pulses, 0.2), [])
assert.deepEqual(paintAt(pulses, 5), [])
assert.deepEqual(attack, paintAt(pulses, 0.625))
assert.deepEqual(fifths, [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5])
assert.equal(new Set(lattice.map(({ x, y }) => pc((x - y / 2) * 7 + 4 * y))).size, 12)
const angle = (a, b) => (a - b + 720) % 360
const trio = paintAt(
  [{ t: 0.25, name: 'chord', midi: [52, 56, 59], pitch: -800, amount: 1 }],
  0.625,
)
assert.deepEqual(trio[0].chord, [4, 8, 11])
assert.deepEqual(
  paintAt([{ t: 0.25, name: 'chord', tones: [400, 800, 1100], pitch: -800, amount: 1 }], 0.625),
  trio,
)
assert.equal(
  paintAt([{ t: 0.25, name: 'chord', pitch: -800, amount: 1 }], 0.625)[0].chord,
  undefined,
)
for (const model of ['rgb', 'cmyk']) {
  for (const style of ['split', 'fifths', 'tonal']) {
    for (const tonic of fifths) {
      const opt = { tonic, model, style }
      const { tones, swatch } = harmony(opt)
      const hue = (i) => tones[i].h
      const next = harmony({ ...opt, tonic: pc(tonic + 7) })
      assert.equal(angle(hue(0), next.tones[0].h), 30)
      assert.equal(angle(hue(0), hue(7)), style === 'tonal' ? 8 : 30)
      if (style === 'split') {
        assert.equal(angle(hue(3), hue(7)), 150)
        assert.equal(angle(hue(4), hue(7)), 210)
      } else {
        near((hue(0) + hue(7)) / 2, hue(3))
        near(hue(3), hue(4))
      }
      for (const [i, { values }] of tones.entries()) {
        assert.equal(swatch(i), swatch(i - 12))
        assert.equal(swatch(i), harmony({ ...opt, hue: 438 }).swatch(i))
        assert.match(swatch(i), /^#[0-9a-f]{6}$/)
        assert(values.every((v) => v >= 0 && v <= (model === 'cmyk' ? 1 : 255)))
      }
      const a = paths(opt),
        paint = pigments(opt, score(opt))
      const major = { ...opt, home: 4 }
      const changed = pigments(major, score(major))
      assert.equal(paint(2, 0, 'm'), paint(0, 1, 'm'))
      for (let voice = 0; voice < 3; voice++) {
        assert.equal(paint(voice, 0, 'm') === changed(voice, 0, 'm'), voice !== 1)
        assert.equal(paint(voice, 4, 's'), colours(opt).dot)
        assert.equal(paint(voice, 4, 'm', trio), colours(opt).dot)
        assert.equal(paint(voice, 0, 'm', trio), swatch(trio[0].chord[voice] - tonic))
        for (let t = 0; t < 4; t++) {
          assert.deepEqual(initial(voice, t), a(voice, t))
          assert.equal(paint(voice, t, 'm'), swatch(score()[t][voice]))
          assert.equal(paint(voice, t, 's'), paint(voice, t, 'm'))
        }
        assert.equal(paint(voice, 0, 'm', attack), swatch(voice === 0 ? -tonic : score()[0][voice]))
        assert.equal(paint(voice, 0, 's', attack), paint(voice, 0, 's'))
        assert.equal(paint(voice, 0, 's', paintAt(pulses, 3.825)), paint(voice, 0, 'm', attack))
      }
      const collapsed = { ...opt, collapse: 1 },
        single = pigments(collapsed, score(collapsed))
      for (const hits of [trio, attack, []])
        for (const voice of [0, 2])
          assert.equal(single(voice, 0.1, 'm', hits), single(1, 0.1, 'm', hits))
    }
  }
}
for (const which of ['m', 's', 'pair']) {
  const file = pdf({ which, waves: attack })
  assert.match(file, /\/DeviceCMYK/)
  assert(!file.includes('NaN') && !file.includes('DeviceRGB'))
  assert.equal(file.slice(Number(file.match(/startxref\n(\d+)/)[1]), -1).slice(0, 4), 'xref')
}
console.log(
  'Unison · circle of fifths, Tonnetz, three palettes, twelve keys, chord attacks and PDF passed',
)

// The three palette choices reuse one set of three inks for both chords.
// A played attack must never change the tonic at the join.
for (const [style, step] of [
  ['triad', 120],
  ['complement', 150],
  ['quarter', 90],
]) {
  for (const tonic of fifths)
    for (const leap of [6, 7, 8])
      for (const model of ['rgb', 'cmyk']) {
        const o = { style, tonic, leap, model }
        const { tones, swatch } = harmony(o)
        const colours = new Set(tones.map((_, i) => swatch(i)))
        assert.equal(colours.size, 3)
        assert.equal(angle(tones[3].h, tones[0].h), step)
        assert.equal(angle(tones[0].h, tones[7].h), step)
        for (const third of [3, 4])
          for (const root of [0, leap]) {
            assert.deepEqual(new Set([root, root + third, root + 7].map(swatch)), colours)
          }
        for (const voices of [true, false]) {
          const paint = pigments({ ...o, voices }, score(o))
          for (const voice of [0, 1, 2]) {
            const second = score(o)[voices ? 0 : 1]
            assert.equal(paint(voice, 1, 'm'), swatch(second[voice]))
            for (const side of ['m', 's']) {
              assert.equal(
                paint(voice, 4, side, [{ age: 1.975, note: pc(tonic + 7), voice, strength: 1 }]),
                swatch(0),
              )
            }
          }
        }
      }
}
const both = { model: 'both', voices: true }
const paired = pigments(both, score())
for (const side of ['m', 's']) {
  const o = { ...both, model: side === 'm' ? 'rgb' : 'cmyk' }
  const own = pigments(o, score())
  for (const voice of [0, 1, 2])
    for (const t of [0, 0.25, 1, 2, 3.6, 4]) {
      assert.deepEqual(paired(voice, t, side, trio, true), own(voice, t, side, trio, true))
    }
  for (const style of ['triad', 'duet'])
    for (const mono of [false, true]) {
      const single = art({ ...both, style, mono, which: side })
      assert(single.body.includes('fill="' + harmony({ ...o, style }).swatch(0) + '"/>'))
    }
}
const pair = art(both)
for (const model of ['rgb', 'cmyk'])
  assert(pair.body.includes('stop-color="' + harmony({ model }).swatch(0) + '"'))
const mixed = pdf(both)
assert.equal(mixed.match(/\/DeviceRGB/g).length, 3)
assert.equal(mixed.match(/\/DeviceCMYK/g).length, 48)
assert(!mixed.includes('NaN'))
console.log(
  'Light & ink · three colors per chord, stationary tonic, paired media and mixed PDF passed',
)
