import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pitchAt, studies, voiceInks } from './index.js'

const note = (pitch = 0, name = 'melody', t = 0) => ({ name, t, amount: 1, pitch })

function sheet(reduced = false) {
  let arcs, i
  const c = {
    fillRect() {
      arcs = Array.from({ length: 144 }, () => [])
      i = 0
    },
    beginPath() {},
    arc(x, y, r) {
      // Undo the two passes to compare the sets in row-major order.
      const n = Math.floor(i++ / 17)
      this.ring = { x, y, r, ink: [] }
      arcs[((2 * n) % 144) + Math.floor(n / 72)].push(this.ring)
    },
    fill() {
      this.ring.ink.push([this.fillStyle, this.globalAlpha ?? 1])
    },
    stroke() {
      this.ring.width = this.lineWidth
    },
    strokeRect() {},
  }
  const draw = studies[0].paint(c, reduced)
  return (t, pulses = [], drift = 1, reset = false) => {
    draw({ t, pulses, values: { drift }, reset, resetAt: 0 })
    return arcs
  }
}

const still = sheet()(0)
const pitch = (i) => pitchAt(((i % 12) * 66 + 33) / 800, (Math.floor(i / 12) * 66 + 33) / 800)
const motion = (sets, i) =>
  Math.max(
    ...sets[i].map(({ x, y, r }, j) => {
      const a = still[i][j]
      return Math.hypot(x - a.x, y - a.y, r - a.r)
    }),
  )

test('Integer step, jitter, palette, stack order and border follow the print', () => {
  assert.equal(still.flat().length, 2448)
  for (const [i, stack] of still.entries()) {
    for (const [k, { x, y, r, ink, width }] of stack.entries()) {
      const j = 16 - k
      const dx = x - ((i % 12) + 1) * 66 + 2 * j
      const dy = y - Math.floor(i / 12) * 66 - 2 * j
      assert.ok([dx, dy].every((v) => Number.isInteger(v) && v >= -5 && v < 5))
      assert.equal(r, 6 + (66 / 1.6 / 16) * j)
      assert.match(ink[0][0], /^#(ffc6ac|fff6dc|ffa194|1e1f15|ffffff)55$/)
      assert.equal(width, 0.5)
    }
  }
  assert.equal(pitchAt(0.02, 0.5), undefined)
  assert.equal(pitchAt(0.5, 0.97), undefined)
  assert.equal(pitchAt(1.05, 0.1), undefined)
})

test('Every cell owns one semitone and plays back at the same address', () => {
  const keys = still.map((_, i) => pitch(i))
  assert.deepEqual(
    keys.slice().sort((a, b) => a - b),
    still.map((_, i) => 100 * (i - 72)),
  )
  assert.equal(keys[65], 0)
  assert.equal(keys[53], 1200)
  for (const [i, p] of keys.entries()) {
    const arcs = sheet()(0.1, [note(p + 31)])
    assert.ok(motion(arcs, i) > 8)
    assert.equal(arcs.filter((_, j) => motion(arcs, j)).length, 1)
  }
})

test('A curl starts inside and only its immediate neighbours answer weakly', () => {
  const draw = sheet()
  const attack = draw(0.1, [note()])
  assert.deepEqual(attack[65][0], still[65][0])
  assert.notDeepEqual(attack[65][16], still[65][16])
  const peak = draw(0.48)
  assert.notDeepEqual(peak[65][0], still[65][0])
  for (let i = 0; i < still.length; i++) {
    const n = motion(peak, i)
    if (i === 65) assert.ok(n > 15)
    else if ([53, 64, 66, 77].includes(i)) assert.ok(n > 0 && n < 4)
    else assert.equal(n, 0)
  }
  const corner = sheet()(0.5, [note(pitch(11))])
  assert.equal(motion(corner, 12), 0)
  assert.equal(motion(corner, 10) > 0, true)
  assert.deepEqual(draw(4), still)
})

test('Voices, strength, duration, drift and repeated attacks shape an independent curl', () => {
  const voices = ['melody', 'bass', 'chord', 'pluck', 'drum']
  const stack = (pulses, t = 0.32, drift = 1) => sheet()(t, pulses, drift)[65]
  assert.equal(new Set(voices.map((name) => stack([note(0, name)])[16].x)).size, voices.length)
  assert.ok(
    motion(sheet()(0.32, [{ ...note(), amount: 0.3 }]), 65) < motion(sheet()(0.32, [note()]), 65),
  )
  assert.deepEqual(stack([note()], 2), still[65])
  assert.notDeepEqual(stack([{ ...note(), duration: 3 }], 2), still[65])
  assert.deepEqual(stack([note()], 0.64, 0), stack([note()]))
  assert.notDeepEqual(stack([note(), note(0, 'bass', 0.1)]), stack([note()]))
  assert.deepEqual(stack([note(), note(200, 'bass', 0.1)]), stack([note()]))
})

test('Five distinct dyes follow the played notes and preserve the melody in a unison', () => {
  assert.equal(new Set(Object.values(voiceInks)).size, 5)
  for (const [name, ink] of Object.entries(voiceInks)) {
    const frame = sheet()(0.22, [note(0, name)])
    const [colour, opacity] = frame[65][16].ink.at(-1)
    const numbers = ink
      .slice(1)
      .match(/../g)
      .map((pair) => parseInt(pair, 16))
    assert.ok(colour === ink || colour === 'rgb(' + numbers.join(',') + ')')
    assert.ok(opacity > 0.1)
    assert.ok(frame[64][16].ink.at(-1)[1] < opacity * 0.1)
  }
  const unison = sheet()(0.2, [note(), note(0, 'chord'), note(0, 'bass')])[65][16].ink
  assert.equal(unison.at(-1)[0], voiceInks.melody)
  assert.ok(unison.at(-1)[1] > unison.at(-2)[1])
})

test('Rests, clock, seeks, batched pulses and unpitched strikes are deterministic', () => {
  const draw = sheet()
  const events = [
    note(-300),
    { ...note(0, 'drum', 0.12), pitch: undefined },
    note(700, 'chord', 0.33),
  ]
  assert.deepEqual(
    draw(0, [
      { name: 'clock', beats: 1, t: 0 },
      { ...note(), amount: 0 },
    ]),
    still,
  )
  for (const p of events) draw(p.t, [p])
  const frame = draw(0.7)
  assert.deepEqual(frame, sheet()(0.7, events))
  assert.deepEqual(draw(0), still)
  assert.deepEqual(draw(0.7, events, 1, true), frame)
})

test('Reduced motion holds the geometry and changes the translucent ink', () => {
  const draw = sheet(true)
  const scene = draw(0.45, [note()])
  assert.notDeepEqual(scene[65], still[65])
  assert.ok(scene.every((_, i) => motion(scene, i) === 0))
  assert.deepEqual(draw(5), still)
})
