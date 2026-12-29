// Glider and In Passing by Protonk · Swirl. See upstream/swirl/LICENSE.
// The host supplies time. The caller may also supply a set of stable pitches.
import {
  Drawing,
  Flight,
  Ruler,
  plan,
  ease,
  Impression,
  Journeys,
  Sheets,
  measure,
} from './swirl.js'
import { envelope } from './timing.js'

const clamp = (n, low, high) => Math.max(low, Math.min(high, n))

const pitchClass = (n) => ((n % 1200) + 1200) % 1200
export function outsiders({ pulses, values: { stablePitches, tolerance = 25 } }) {
  if (!stablePitches?.length) return []
  return pulses.filter(
    ({ pitch, amount }) =>
      amount > 0 &&
      Number.isFinite(pitch) &&
      !stablePitches.some((note) => {
        const distance = Math.abs(pitchClass(pitch) - pitchClass(note))
        return Math.min(distance, 1200 - distance) <= tolerance
      }),
  )
}

// A lone traveller has no table. Mirror the slip and put a new table
// exactly two calls ahead. These values can lie between Fibonacci marks.
function split([a, b]) {
  const left = a > b ? a : b
  const right = a > b ? b : a
  return {
    table: left + left + right,
    seated: null,
    queue: [
      [left, right],
      [right, left],
    ],
  }
}

// Adapted from site/glider/watch.js. Advance the queue even across skipped
// paints. A path and its call belong to the move, never to a music event.
export function gliderClock(turned = false) {
  const opening = Flight.opening(turned)
  const ruler = new Ruler(),
    paths = [],
    words = []
  let age = -0.84,
    step = 0,
    action,
    frame,
    duration,
    camera
  let field,
    pending = false
  function cue(state) {
    field = state
    action = Flight.move(field)
    frame = plan(field, action, ruler)
    duration = frame.meeting ? 2.34 : 1.18
  }
  cue(opening)
  camera = frame.address - 1

  function arrive() {
    words.push(action.word)
    if (words.length > 5) words.shift()
    if (!pending) return
    if (frame.meeting) {
      // Turn the incoming guest at the table. Flight still decides the
      // outcome, including the opposite result for a turned opening.
      const [a, b] = field.queue[0]
      const flipped = { ...field, queue: [[b, a]] }
      action = Flight.move(flipped)
      frame = { ...plan(flipped, action, ruler), start: frame.start }
      pending = false
    } else if (!frame.table) {
      action.after = split(action.guest)
      const next = plan(action.after, Flight.move(action.after), ruler)
      frame.fork = next.address
      duration = 2.34
      pending = false
    }
  }
  function advance(seconds) {
    while (seconds > 0) {
      // The paired camera has a stationary aim. The lone traveller moves the
      // aim continuously, so sample it during gaps between host frames.
      const boundary = age < 0.9 ? 0.9 : duration
      const dt = Math.min(seconds, boundary - age, frame.table ? Infinity : 1 / 60)
      for (const path of paths) path.age += dt
      const before = age
      age = dt === boundary - age ? boundary : age + dt
      seconds -= dt
      if (before < 0.9 && age >= 0.9) arrive()
      const aim = frame.table
        ? frame.address - 1
        : frame.address + (frame.dest[1] - frame.address) * ease(age / 0.9)
      camera += (aim - camera) * (1 - Math.exp(-dt * (frame.table ? 1.45 : 2.5)))
      if (age >= duration) {
        paths.unshift({ a: frame.start[0], b: frame.dest, age: duration - 0.9 })
        if (frame.meeting && !frame.next)
          paths.unshift({ a: [0, frame.address], b: frame.end[0], age: 0 })
        paths.length = Math.min(paths.length, 4)
        age = 0
        step++
        cue(action.after)
      }
    }
  }

  // Events already heard in a skipped frame still act at their onset. A
  // cluster of outside notes arms one change, never a frame-rate-dependent count.
  return (seconds, notes = [], now = seconds) => {
    let cursor = now - seconds
    for (const note of notes) {
      const at = clamp(note.t, cursor, now)
      advance(at - cursor)
      cursor = at
      pending = true
    }
    advance(now - cursor)
    return {
      frame,
      ruler,
      camera,
      paths,
      step,
      words,
      opening,
      pending,
      t: ease(age / 0.9),
      open: frame.meeting || frame.fork ? ease((age - 1.08) / 1.03) : 0,
    }
  }
}

class Glider extends Drawing {
  resize(w, h, d) {
    this.caption = Math.min(h * 0.14, clamp(w * 0.053, 29, 46))
    super.resize(w, h - this.caption, d, h)
  }
  dot(point, size = 1) {
    // Drawing paints the waiting guest first, then the moving one. On
    // release the new pair departs in queue order. One survivor hears both.
    const amount = this.solo ? Math.max(...this.levels) : this.levels[this.voice++ % 2]
    if (amount && size) {
      const [u, v] = point
      this.glow(this.x(u), this.y(v), this.radius * 3.25 * size, amount * 0.84)
    }
    super.dot(point, size)
  }
  table(v, size = 1) {
    super.table(v, size)
    if (this.pending) {
      this.ink.strokeStyle = '#ffae60'
      this.ink.stroke()
    }
  }
  fork({ dest: [u, v], fork }, open) {
    const g = this.ink
    g.save()
    if (this.wide) {
      g.translate(this.w, 0)
      g.rotate(Math.PI / 2)
    }
    const twin = [u * (1 - 2 * open), v + 0.18 * Math.sin(Math.PI * open)]
    this.wing(fork, [u, v], open)
    this.wing(fork, twin, open)
    this.dot(twin, open)
    this.table(fork, open)
    g.restore()
  }
  paint(dt, levels, values, reset, notes, now) {
    const turned = values.turned === true
    if (reset || turned !== this.turned) {
      this.clock = gliderClock(turned)
      this.turned = turned
      dt = 0
    }
    const { frame, ruler, camera, paths, t, open, words, opening, step, pending } = this.clock(
      dt,
      notes,
      now,
    )
    this.pending = pending
    const solo = frame.meeting && open ? !frame.next : !frame.table && !frame.fork
    this.status = solo ? (pending ? 'splitting' : 'solo') : pending ? 'turning' : 'paired'
    this.levels = levels
    this.solo = !frame.table || (open && !frame.next)
    this.voice = open ? 0 : (step + 1) % 2
    const g = this.ink
    g.clearRect(0, 0, this.w, this.h + this.caption)
    super.draw(frame, ruler, camera, paths, t, open)
    if (frame.fork && open) this.fork(frame, open)
    g.save()
    g.globalCompositeOperation = 'destination-over'
    g.fillStyle = '#090909'
    g.fillRect(0, 0, this.w, this.h + this.caption)
    g.globalCompositeOperation = 'source-over'
    g.font = this.caption * 0.53 + 'px Georgia, serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#f4f3ee'
    const labels = words.length
      ? words.map((n) => {
          const s = String(n)
          return s.length > 5 ? s.slice(0, 2) + '…' + s.slice(-2) : s
        })
      : opening.queue.map((pair) => '(' + pair.join(', ') + ')')
    const gap = this.caption * 0.6
    const width = () => labels.reduce((sum, s) => sum + g.measureText(s).width + gap, -gap)
    while (labels.length > 1 && width() > this.w - 10) labels.shift()
    let x = (this.w - width()) / 2
    for (const [i, label] of labels.entries()) {
      const len = g.measureText(label).width
      g.globalAlpha = 1 - (labels.length - 1 - i) * 0.15
      g.fillText(label, x + len / 2, this.h + this.caption * 0.45)
      x += len + gap
    }
    g.restore()
  }
}

const titles = ['Three', 'Four', 'Five', 'Six']
const paper = '#faf8f1'
export function quartetMove(seconds, offset = 0) {
  const time = 8.43 + seconds / 1.45 + offset
  return time - (0.73 * Math.sin(2 * Math.PI * time)) / (2 * Math.PI)
}

// An out-of-set pitch bends one pencil's clock over 1.2 seconds. Keep
// completed offsets so a rest cannot erase what happened to the drawing.
export function pencilClock() {
  const settled = new Float64Array(7)
  let changes = []
  return (elapsed, notes = [], now = elapsed) => {
    for (const { pitch, t, amount, name } of notes) {
      const index = (Math.round(pitchClass(pitch) / 100) % 12) % 7
      changes.push({ index, t, delta: (name === 'flare' ? -1 : 1) * 1.5 * amount })
    }
    const offsets = settled.slice()
    changes = changes.filter(({ index, t, delta }) => {
      const progress = ease((now - t) / 1.2)
      offsets[index] += progress * delta
      if (progress === 1) settled[index] += delta
      return progress < 1
    })
    return offsets.map((offset) => quartetMove(elapsed, offset))
  }
}

// Adapt site/quartet.js to a single visible canvas. Keep the four surfaces
// and their depth buffers alive across focus changes, all on one playhead.
function makePlate(n) {
  const figure = document.createElement('figure')
  figure.dataset.points = n
  for (let i = 0; i < 3; i++) figure.append(document.createElement('canvas'))
  return new Impression(figure)
}

function accentEnds(g, plate, move, levels) {
  const pen = plate.unit
  for (const [f, walk] of plate.model.map.faces.entries()) {
    if (plate.solo >= 0 && f !== plate.solo) continue
    const { distance } = Sheets.state(walk.length, move[f])
    for (const [end, power] of levels.entries()) {
      if (power < 0.002) continue
      const [x, y, , front] = plate.view(f, ...Journeys.pencil(distance, end))
      const r = (end ? 10 : 11) * pen
      g.globalAlpha = power * (front ? 1 : 0.56)
      g.strokeStyle = '#d83920'
      g.lineWidth = 3.8 * pen
      g.beginPath()
      if (end) g.rect(x - r, y - r, r * 2, r * 2)
      else g.arc(x, y, r, 0, Math.PI * 2)
      g.stroke()
    }
  }
  g.globalAlpha = 1
}

class Quartet {
  constructor(canvas) {
    this.canvas = canvas
    this.ink = canvas.getContext('2d')
    this.plates = titles.map((_, i) => makePlate(i + 3))
  }
  dispose() {
    // Release the extra canvas stores and meshes even if a host retains a
    // disposed view while mounting the next study.
    for (const { base, active } of this.plates) {
      base.width = 0
      active.width = 0
    }
    this.plates.length = 0
  }
  resize(w, h, d) {
    this.w = w
    this.h = h
    this.canvas.width = Math.round(w * d)
    this.canvas.height = Math.round(h * d)
    this.ink.setTransform(d, 0, 0, d, 0, 0)
  }
  paint(dt, levels, { focus, pencil }, reset, notes, now) {
    if (reset) this.clock = pencilClock()
    this.elapsed = reset ? 0 : this.elapsed + dt
    const moves = this.clock(this.elapsed, notes, now)
    const { ink: g, w, h } = this
    const columns = w > 1.24 * h ? 4 : 2,
      rows = 4 / columns
    const gap = Math.min(h * 0.056, 50)
    const label = clamp(Math.min(w / columns / 230, h / 470), 0.45, 1.11)
    const big = clamp(h / 670, 0.38, 1.08),
      small = Math.min(big, 0.7)
    const available = h - 89 * (big + small)
    const companion = Math.min(w / 3, available * 0.23)
    const large = Math.min(w * 0.98, available - companion)
    const normal = Math.min(w / columns, (h - gap * (rows - 1)) / rows - 89 * label)
    const pitch = Math.min(w / columns, normal * 1.31)
    const start = (available - large - companion) * 0.36
    g.fillStyle = paper
    g.fillRect(0, 0, w, h)
    let j = 0,
      first = 0
    for (const [i, plate] of this.plates.entries()) {
      const move = moves.subarray(first, first + plate.model.map.faces.length)
      first += move.length
      const active = focus === plate.n
      let x, y, side, scale
      if (!focus) {
        side = normal
        scale = label
        x = w / 2 + ((i % columns) - (columns - 1) / 2) * pitch
        y =
          (h - 89 * label) / 2 +
          (Math.floor(i / columns) - (rows - 1) / 2) * (normal + 89 * label + gap)
      } else if (active) {
        side = large
        scale = big
        x = w / 2
        y = start + large / 2
      } else {
        side = companion
        scale = small
        x = w / 2 + (j++ - 1) * Math.min(w / 3, companion * 1.92)
        y = h - start - 89 * small - companion / 2
      }
      if (side < 1) continue
      plate.solo = active && pencil >= 1 && pencil <= plate.model.map.faces.length ? pencil - 1 : -1
      plate.resize(side)
      if (plate.dirty) plate.etch()
      plate.draw(move)
      g.save()
      g.translate(x - plate.w / 2, y - plate.w / 2)
      g.drawImage(plate.base, 0, 0, plate.w, plate.w)
      g.drawImage(plate.active, 0, 0, plate.w, plate.w)
      accentEnds(g, plate, move, levels)
      g.translate(plate.w / 2, plate.w)
      g.scale(scale, scale)
      g.fillStyle = '#252a29'
      g.font = 'italic 26px Georgia, serif'
      g.textBaseline = 'middle'
      g.textAlign = 'center'
      g.fillText(titles[i], 0, 20)
      const width = clamp((side * 0.78) / scale, 90, 340)
      g.translate(-width / 2, 41)
      measure(plate, move, g, width, 48)
      g.restore()
    }
  }
}

export function study(id) {
  const Renderer = id === 'Glider' ? Glider : Quartet
  return {
    api: 0,
    id,
    controls: ['flare', 'reply'].map((name) => ({ name, type: 'pulse' })),
    mount(root, { reducedMotion = false } = {}) {
      const canvas = document.createElement('canvas')
      if (!canvas.getContext('2d')) throw Error('Canvas unavailable')
      const work = new Renderer(canvas)
      const levels = [envelope(), envelope()]
      let last
      root.append(canvas)
      return {
        canvas,
        resize(width, height, ratio) {
          work.resize(width, height, Math.min(2.5, ratio || 1))
        },
        draw(picture) {
          const reset = picture.reset || last == null || picture.t < last
          const dt = reset || reducedMotion ? 0 : picture.t - last
          last = picture.t
          const powers = levels.map(
            (level, i) => level(picture, i ? 'reply' : 'flare') * (reducedMotion ? 0.32 : 1),
          )
          work.paint(
            dt,
            powers,
            picture.values,
            reset,
            reducedMotion ? [] : outsiders(picture),
            picture.t,
          )
          if (!canvas.dataset.ready) canvas.dataset.ready = 'true'
          return work.status
        },
        dispose() {
          canvas.remove()
          canvas.width = 0
          work.dispose?.()
        },
      }
    },
  }
}
