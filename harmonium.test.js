import test from 'node:test'
import assert from 'node:assert/strict'
import { plate, harmonium, side, reviser } from './harmonium.js'
import { listenHarmonium as listen } from './harmonium-opening.js'
import { listen as legacy, restore } from './walk/listen.js'
import { combinePictures } from './canvas.js'
import { pictureFor, studyInfo, placardFor } from './stray-signals.js'

const hit = (name, t = 0, pitch = 0) => ({ name, t, pitch, amount: 1 })
const seed = (line) => line.points[line.seed]
const frame = (t, pulses = [], reset = false) =>
  pictureFor(studyInfo('Harmonium'), t, pulses, {}, reset)
function phrase(late) {
  const sheet = plate()
  const send = (...args) => sheet.strike(hit(...args))?.group
  send('chord')
  const bass = send('bass')
  const before = JSON.stringify(bass.lines)
  if (!late) send('drum', 0.9)
  const d = send('melody', 1, 200)
  if (late) send('drum', 1.1)
  const a = send('melody', 2, 900)
  const arp = send('pluck', 2.5, 200)
  assert.equal(JSON.stringify(bass.lines), before)
  return { bass, d, a, arp }
}

test('moving a drum across D turns exactly one group, from D to A, and keeps prior ink', () => {
  const first = phrase(false),
    second = phrase(true)
  assert.deepEqual(first.bass, second.bass)
  assert.deepEqual([first.d.turn, first.a.turn, first.arp.turn], [true, false, false])
  assert.deepEqual([second.d.turn, second.a.turn, second.arp.turn], [false, true, false])
  const left = seed(first.d.spine),
    right = seed(second.d.spine)
  assert.deepEqual([left.x, left.y], [right.x, right.y])
  assert.ok(Math.abs(left.dx * right.dx + left.dy * right.dy) < 1e-9)
  assert.notEqual(first.d.spine.ink, first.bass.spine.ink)
  assert.notEqual(first.d.spine.ink, first.arp.spine.ink)
})

test('a chord restores a field, including octave equivalents, without removing earlier lines', () => {
  const sheet = plate()
  const bass = () => sheet.strike(hit('bass')).group
  const opening = bass()
  sheet.strike(hit('chord', 1, 500))
  const away = bass()
  sheet.strike(hit('chord', 2, -1200))
  const home = bass()
  assert.equal(away.root, 5)
  assert.equal(home.root, opening.root)
  assert.notDeepEqual(seed(home.spine), seed(opening.spine))
  assert.equal(sheet.count, 3)
  const fresh = plate()
  fresh.strike(hit('chord', 0, 500))
  fresh.strike(hit('chord', 1, 1200))
  assert.deepEqual(fresh.strike(hit('bass')).group, opening)
})

test('pitch locates different stations on the same bass contour and all lines taper', () => {
  const draw = (pitch) => {
    const sheet = plate()
    sheet.strike(hit('bass'))
    return sheet.strike(hit('melody', 1, pitch)).group
  }
  const d = draw(200)
  const a = draw(900)
  assert.deepEqual(d, draw(1400))
  const s = seed(d.spine),
    t = seed(a.spine)
  assert.ok(Math.hypot(s.x - t.x, s.y - t.y) > side / 5)
  for (const { points } of d.lines) {
    const radius = (p) => Math.hypot(p.nx, p.ny)
    assert.ok(radius(points[0]) < 1e-6 && radius(points.at(-1)) < 1e-6)
    assert.ok(radius(points[Math.floor(points.length / 2)]) > 0.2)
  }
})

test('open strokes reach both edges and a closed path stops at its own ink', () => {
  const stroke = (name) => plate().strike(hit(name), 0).group.spine.points
  const open = stroke('pluck')
  for (const { x, y } of [open[0], open.at(-1)]) {
    const edge = Math.min(x, y, side - x, side - y)
    assert.ok(edge > 0 && edge < 6)
  }
  const loop = stroke('bass')
  const first = loop[0],
    last = loop.at(-1)
  assert.ok(Math.hypot(first.x - last.x, first.y - last.y) < 8)
  assert.ok(loop.some((p) => Math.hypot(first.x - p.x, first.y - p.y) > side / 4))
})

test('drums wait across chord and clock changes, and breadth only affects new neighbours', () => {
  const p = plate()
  p.strike({ name: 'clock', t: 0 })
  p.strike(hit('drum'))
  p.strike(hit('drum'))
  p.strike(hit('chord', 0.1, 500))
  p.strike({ name: 'clock', t: 0.125, beats: 0.25 })
  const { group: one } = p.strike(hit('bass', 0.2), 0)
  const { group: many } = p.strike(hit('pluck', 0.4), 1.5)
  assert.equal(one.root, 5)
  assert.equal(one.turn, true)
  assert.equal(one.beat, 0.5)
  assert.equal(one.lines.length, 1)
  assert.equal(many.turn, false)
  assert.ok(many.lines.length > 1)
})

// Hash the actual filled polygons. A worker may receive several frames as
// one batch. The order of disjoint pieces of ink can differ between paints.
function page(reduced = false, rewrite) {
  let strokes = [],
    path
  const ctx = {
    fillRect() {
      strokes = []
    },
    beginPath() {
      path = 0
    },
    moveTo(x, y) {
      this.lineTo(x, y)
    },
    lineTo(x, y) {
      path =
        (Math.imul(path, 31) + Math.round(1000 * x) + Math.imul(7919, Math.round(1000 * y))) | 0
    },
    fill() {
      strokes.push((this.globalAlpha ?? 1) + ':' + this.fillStyle + path)
    },
  }
  const draw = harmonium(ctx, reduced, rewrite)
  return (picture) => {
    draw(picture)
    return strokes.slice().sort()
  }
}

test('pauses hold, rests finish, and batched attacks produce the same ink as reduced motion', () => {
  const start = frame(0, [hit('chord'), hit('bass')], true)
  const middle = frame(0.25, [hit('drum', 0.1), hit('melody', 0.2, 200)])
  const end = frame(0.45, [hit('melody', 0.4, 900)])
  const draw = page()
  draw(start)
  draw(middle)
  const moving = draw(end)
  assert.deepEqual(draw(frame(0.45)), moving)
  const finished = draw(frame(4))
  assert.ok(finished.length > moving.length)
  assert.deepEqual(draw(frame(40)), finished)
  const merged = [start, middle, end].reduce(combinePictures)
  const batched = page()
  assert.deepEqual(batched(merged), moving)
  assert.deepEqual(batched(frame(4)), finished)
  const still = page(true)
  assert.deepEqual(still(merged), finished)
  assert.deepEqual(still(frame(42)), finished)
  assert.equal(draw(frame(0, [], true)).length, 0)
})

test('a busy sheet makes room in order, keeps responding and bounds its working set', () => {
  const sheet = plate()
  let lifted = 0
  for (let i = 0; i < 420; i++) {
    if (i % 24 === 0) sheet.strike(hit('chord', i, 100 * ((i / 24) % 12)))
    if (i % 7 === 0) sheet.strike(hit('drum', i))
    const part = ['bass', 'melody', 'pluck'][i % 3]
    const { group, retired } = sheet.strike(hit(part, i, 100 * ((i * 7) % 12)))
    assert.ok(group.lines.length)
    for (const old of retired) assert.equal(old.index, lifted++)
    assert.ok(sheet.count <= 240 && sheet.coverage < 1)
  }
  assert.ok(lifted > 0)
  assert.equal(sheet.count, 420 - lifted)
})

test('lifting ink fades through a rest and replays identically across skipped paints', () => {
  const rewrite = () => ({
    amount: 0,
    colour: (point, index, ink) => ink,
    forget: () => true,
  })
  const opening = hit('bass')
  const answer = hit('melody', 4, 700)
  const draw = page(false, rewrite)
  const old = draw(frame(3, [opening], true))
  const first = draw(frame(4, [answer]))
  assert.ok(old.every((mark) => first.includes(mark)))
  const middle = draw(frame(5))
  // Fresh tips also start translucent. Track the outlines of the old fan.
  const outline = (mark) => mark.slice(mark.indexOf(':'))
  const fading = new Set(middle.filter((mark) => parseFloat(mark) < 1).map(outline))
  assert.ok(old.length && old.every((mark) => fading.has(outline(mark))))
  assert.deepEqual(draw(frame(5)), middle)
  const seek = page(false, rewrite)
  assert.deepEqual(seek(frame(5, [opening, answer], true)), middle)
  const still = page(true, rewrite)
  assert.deepEqual(draw(frame(8)), still(frame(4, [opening, answer], true)))
  assert.deepEqual(draw(frame(0, [], true)), [])
})

test('the same fast run leaves more individual notes and less ink per note', () => {
  const rules = listen(arrangement()).at(70)
  function run(interval) {
    const sheet = plate(reviser(() => rules))
    let length = 0
    for (let i = 0; i < 80; i++) {
      const p = hit('melody', i * interval, (i * 500) % 1200)
      const { group } = sheet.strike(p)
      assert.ok(group.lines.length > 0)
      for (const line of group.lines) length += line.points.length
    }
    return { count: sheet.count, length }
  }
  const fast = run(0.1)
  const slow = run(0.5)
  assert.ok(fast.count > slow.count)
  assert.ok(fast.length < slow.length)
})

test('phrase travel moves both pigment and contours even if the local turns cancel', () => {
  const rules = listen(arrangement()).at(70)
  const base = { cx: 0, cy: 0, radius: 1, angle: () => 0 }
  function sample(arc) {
    const plan = rules.map((r) => ({ ...r, arc }))
    const { field, colour } = reviser(() => plan)(base, hit('melody'), 0)
    return {
      colour: colour({ x: 320, y: 800 }, 0, '#ffcc88'),
      angles: [200, 640, 980].map((x) => field.angle(x, 540)),
    }
  }
  const start = sample(0)
  const later = sample(4)
  assert.notDeepEqual(later.angles, start.angles)
  assert.notEqual(later.colour, start.colour)
  assert.deepEqual(sample(0), start)
})

test('the placard distinguishes Palmer’s method from the JavaScript interpretation', () => {
  const card = placardFor('Harmonium')
  assert.equal(card.artist, 'Jeff Palmer')
  assert.equal(card.date.value, '2022-06-30')
  assert.equal(card.href, 'https://jpalmer.dev/2022/07/harmonium/')
  assert.equal(card.code.original.files.length, 0)
  assert.ok(card.code.adaptation.byLanguage.JavaScript > 0)
  assert.equal(studyInfo('Harmonium').credit.relation, 'interpretation')
})

test('live phrases and a precomputed walk leave identical ink, including after a reset', () => {
  const attacks = Array.from({ length: 94 }, (_, i) =>
    hit(['chord', 'bass', 'drum', 'melody', 'pluck', 'melody'][i % 6], i * 0.55, (i * 500) % 1200),
  )
  const plan = listen(attacks)
  assert.ok(plan.changes.length > 4)
  const live = page(true)
  const walk = page(true, reviser(plan.at))
  const classic = page(true, () => undefined)
  const start = frame(10, attacks.slice(0, 18), true)
  assert.deepEqual(live(start), classic(start))
  for (let i = 18; i < attacks.length; i += 11) {
    const batch = attacks.slice(i, i + 11)
    live(frame(batch.at(-1).t, batch))
  }
  const end = frame(55, attacks, true)
  const settled = live(frame(55))
  assert.deepEqual(settled, walk(end))
  assert.notDeepEqual(settled, classic(end))
  assert.deepEqual(live(frame(80)), settled)
  assert.deepEqual(live(end), settled)
  assert.deepEqual(live(start), classic(start))
})

test('the same chord and note can trace different contours across phrases', () => {
  const notes = (step) => Array.from({ length: 64 }, (_, i) => hit('melody', i * 0.3, step * i))
  function mark(events) {
    const sheet = plate(reviser(listen(events).at))
    sheet.strike(hit('chord', 23, 200))
    return sheet.strike(hit('bass', 24, 400), 0).group.spine
  }
  const climb = mark(notes(200)),
    fall = mark(notes(-200))
  assert.notDeepEqual(climb.points, fall.points)
  assert.notEqual(climb.ink, fall.ink)
  assert.deepEqual(mark(notes(200).concat(hit('bass', 25, 900))), climb)
})

function arrangement({
  off = false,
  wide = false,
  pedal = false,
  transpose = 0,
  beats = 128,
} = {}) {
  const pulses = []
  for (let i = 0; i < beats; i++) {
    const t = i / 2
    const d = off ? 0.125 : 0
    pulses.push({ name: 'clock', t, beats: 1 })
    pulses.push({ ...hit('bass', t + d, 0), duration: 0.24 })
    pulses.push(hit('chord', t + d, 0))
    const pitch = (wide ? [0, 400, 700, 400] : [0, 200, 400, 600])[i % 4] + transpose
    pulses.push(hit('melody', t, pitch))
    if (pedal) pulses.push(hit('melody', t + 0.25, -200))
  }
  return pulses.sort((a, b) => a.t - b.t)
}

test('most ink survives a busy eight seconds but later passages still replace it', () => {
  const pulses = arrangement({ off: true, beats: 192 })
  const sheet = plate(reviser(listen(pulses).at))
  const ink = new Map()
  let cursor = 0
  function playTo(t) {
    while (pulses[cursor]?.t < t) {
      const result = sheet.strike(pulses[cursor++])
      if (!result) continue
      for (const group of result.retired) ink.delete(group)
      const { group } = result
      ink.set(
        group,
        group.lines.reduce((sum, line) => sum + line.points.length, 0),
      )
    }
  }
  playTo(60)
  const earlier = [...ink.keys()]
  const remaining = () => earlier.reduce((sum, group) => sum + (ink.get(group) ?? 0), 0)
  const start = remaining()
  playTo(68)
  assert.ok(remaining() > start / 2)
  playTo(96)
  assert.ok(remaining() < start / 4)
  assert.ok(sheet.coverage > 0.15)
})

test('a different arrangement changes the spacing while the melody keeps its proportions', () => {
  const straight = listen(arrangement()).at(70)
  const off = listen(arrangement({ off: true })).at(70)
  const jumps = listen(arrangement({ wide: true })).at(70)
  const doubled = listen(arrangement({ pedal: true, transpose: 1200 })).at(70)
  for (const key of ['climb', 'leaps', 'thirds', 'strides']) {
    assert.equal(straight[0][key], off[0][key])
    assert.equal(straight[0][key], doubled[0][key])
  }
  for (const key of ['sustain', 'bassRate', 'chordOff', 'chordSplit', 'bassSplit'])
    assert.equal(straight[0][key], jumps[0][key])
  assert.ok(off[0].bassSplit > straight[0].bassSplit + 0.9)
  assert.ok(jumps[0].leaps > straight[0].leaps + 0.7)
  const sample = (rules) => plate(reviser(() => rules)).strike(hit('bass', 83), 0).group.spine
  assert.notDeepEqual(sample(straight).points, sample(off).points)
  assert.notDeepEqual(sample(straight).points, sample(jumps).points)
})

test('the opening survives later edits, subdivision of batches and a drawing file round trip', () => {
  const a = arrangement({ off: true })
  const b = a.map((p) => (p.t <= 40 ? p : { ...p, pitch: 900, duration: 3 }))
  const walk = listen(a)
  const edited = listen(b)
  const at = walk.at(70)
  const later = edited.at(70)
  for (const key of [
    'climb',
    'leaps',
    'thirds',
    'strides',
    'sustain',
    'bassRate',
    'chordRate',
    'bassOff',
    'chordOff',
  ])
    assert.equal(at[0][key], later[0][key])
  assert.notEqual(at[0].arc, later[0].arc)
  const live = listen()
  for (let i = 0; i < a.length; i += 11) {
    const batch = a.slice(i, i + 11)
    live.hear(batch)
    live.discardPast()
    const t = batch.at(-1).t
    assert.deepEqual(live.at(t), walk.at(t))
    assert.deepEqual(restore(JSON.parse(JSON.stringify(live.at(t)))), live.at(t))
  }
  assert.deepEqual(
    walk.at(70),
    listen(a.map((p) => ({ ...p, source: 'unrelated', title: 'other', genre: 'other' }))).at(70),
  )
  const saved = structuredClone(at)
  saved[2].climb = 1.1
  assert.throws(() => restore(saved))
  delete saved[2].heard
  assert.throws(() => restore(saved))
  const previous = legacy(a).at(70)
  assert.deepEqual(restore(previous), previous)
})

test('strokes stop at the gaps in the current phrase', () => {
  const rules = listen(arrangement({ off: true })).at(70)
  const revise = reviser(() => rules)
  const testSheet = plate(revise)
  const attack = hit('bass', 70)
  const { group } = testSheet.strike(attack)
  const { field } = revise({ cx: 0, cy: 0, radius: 1 }, attack, 0)
  assert.ok(group.lines.length > 1)
  assert.ok(group.lines.every((line) => line.points.every((p) => !field.margin(p.x, p.y))))
  assert.ok(Array.from({ length: 50 }, (_, i) => field.margin(i * 25, 550)).some(Boolean))
})

test('later melody notes gradually close and reopen gaps under the same accompaniment', () => {
  const performance = arrangement({ off: true, beats: 256 })
  function gaps(pitch, t) {
    const line = performance.map((p) => (p.name === 'melody' && p.t > 40 ? { ...p, pitch } : p))
    const { field } = reviser(listen(line).at)({ cx: 0, cy: 0, radius: 1 }, hit('bass', t), 0)
    return Array.from({ length: 32 * 32 }, (_, i) =>
      field.margin((((i % 32) + 0.5) * side) / 32, ((Math.floor(i / 32) + 0.5) * side) / 32),
    )
  }
  const one = gaps(0, 128)
  const other = gaps(900, 128)
  const quiet = gaps(300, 128)
  const opening = gaps(300, 40).filter(Boolean).length
  const halfway = gaps(300, 64).filter(Boolean).length
  assert.ok(halfway < opening && halfway > opening / 3)
  // Merely sliding a narrow slit across the page can't explain the change.
  assert.ok(one.filter((v, i) => v && !other[i]).length > one.length / 5)
  assert.ok(other.filter((v, i) => v && !one[i]).length > one.length / 5)
  assert.ok(quiet.filter(Boolean).length < one.length / 10)
})

test('an empty slot cannot bias the first turn, even before the first pitched note', () => {
  const lead = listen(Array.from({ length: 48 }, (_, i) => hit('bass', i * 0.4)))
  for (const moment of [0, 12, 14, 22])
    for (const slot of lead.at(moment)) {
      for (const key of ['climb', 'leaps', 'thirds', 'strides']) assert.equal(slot[key], 0)
    }
  for (const slot of lead.home) assert.ok(Object.values(slot).every((v) => v === 0))
})
