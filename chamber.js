// A time-based adaptation of Igor Spasić’s SF12.kt (upstream/gart/LICENSE).
// Chamber distances use the original 1024-unit plate. Only the clock and
// collisions come from the player. There are no per-frame random draws.
const { sin, cos, PI, max, min, abs, floor, hypot } = Math
const STEP = 1.5
const RADIUS = 22
const LOSS = 0.0045
const GAP = 3.4
const margin = 60

export function randomSource(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

const clamp = (x, a, b) => min(b, max(a, x))
const gaussian = (rnd) => (rnd() + rnd() + rnd() + rnd() + rnd() + rnd() - 3) * Math.SQRT2

// Integrate in space, as in fly(). Cache the possible flight, but expose
// only the arc length travelled so far. A hit cuts the path at that length.
function flight(rnd, kind, t, start, h, p, q, speed, red, life) {
  const light = kind === 'light' || kind === 'delta'
  const loss = LOSS * (light ? 1 : 0.12)
  const weight = (1 + 0.4 * min(1, 8 / p)) * (kind === 'delta' ? 0.7 : 1)
  let { x, y } = start
  let acc = 0,
    turned = 0,
    distance = 0
  const points = [{ x, y, h }]
  const dots = []
  while (p > 0.08 && x > -margin && x < 1024 + margin && y > -margin && y < 1024 + margin) {
    const bend = (q * STEP) / (p * RADIUS)
    turned += abs(bend)
    const fade = light ? 1 : clamp((1.2 * PI - turned) / (0.4 * PI), 0, 1)
    if (fade <= 0) break
    h += bend + (gaussian(rnd) * 0.02 * Math.sqrt(STEP)) / max(0.3, p)
    const dx = cos(h),
      dy = sin(h)
    x += STEP * dx
    y += STEP * dy
    points.push({ x, y, h })
    const ion = 1 + 1.6 / p
    p -= STEP * loss * (1 + 0.5 * (ion - 1))
    const spacing = max(0.9, GAP / ion)
    const thin = 0.6 + (0.4 * spacing) / GAP
    acc += STEP
    distance += STEP
    while (acc >= spacing) {
      acc -= spacing
      dots.push({
        x: x - dx * acc + gaussian(rnd) * 0.4,
        y: y - dy * acc + gaussian(rnd) * 0.4,
        r: 1.15 * weight * (0.25 + 0.75 * fade) * thin * (0.75 + 0.5 * rnd()),
        s: distance - acc,
      })
    }
  }
  return { kind, start: t, end: t + distance / speed, speed, points, dots, red, life, light }
}

export function distanceAt(track, t) {
  return max(0, min(track.end, t) - track.start) * track.speed
}

export function positionAt(track, t) {
  const f = distanceAt(track, t) / STEP
  const i = min(floor(f), track.points.length - 1)
  const a = track.points[i],
    b = track.points[i + 1] || a
  return {
    x: a.x + (b.x - a.x) * (f - i),
    y: a.y + (b.y - a.y) * (f - i),
    h: a.h + (b.h - a.h) * (f - i),
  }
}

// A continuous supply of charged particles. In a rest the background
// beam and occasional stray still pass through, without scattering.
export function chamber(seed = 71) {
  const rnd = randomSource(seed)
  const between = (a, b) => a + (b - a) * rnd()
  const sign = () => (rnd() < 0.5 ? -1 : 1)
  let tracks = [],
    vertices = []
  let nextBeam = -16,
    nextStray = -15.8
  let lastAccent = -Infinity,
    lastHit = -Infinity,
    load = 0,
    follow

  function launch(...args) {
    const track = flight(rnd, ...args)
    tracks.push(track)
    return track
  }

  function feed(t) {
    while (min(nextBeam, nextStray) <= t) {
      if (nextStray < nextBeam) {
        const a = (floor(rnd() * 4) * PI) / 2
        const across = between(-460, 460)
        const source = {
          x: 512 - 534 * cos(a) - across * sin(a),
          y: 512 - 534 * sin(a) + across * cos(a),
        }
        launch(
          'stray',
          nextStray,
          source,
          a + between(-0.73, 0.73),
          between(12, 45),
          sign(),
          between(185, 320),
          false,
          11,
        )
        nextStray += between(1.25, 2.4)
      } else {
        const y = clamp(556 + 90 * sin(nextBeam * 0.27) + gaussian(rnd) * 150, 150, 914)
        launch(
          'beam',
          nextBeam,
          { x: -20, y },
          0.12 * sin(nextBeam * 0.4) + gaussian(rnd) * 0.045,
          between(48, 90),
          -1,
          between(244, 322),
          false,
          9,
        )
        nextBeam += between(0.77, 1.13)
      }
    }
    tracks = tracks.filter((track) => track.end + track.life > t)
    vertices = vertices.filter((vertex) => vertex.t + 1 > t)
  }

  // Prefer an incoming beam for a bass attack. A reply can bend the very
  // fragment it follows. Avoid clipping a new shower at the plate edge.
  function target(t, bass, knock) {
    let best,
      high = -Infinity
    const recent = vertices.at(-1)
    for (const track of tracks) {
      if (track.light || t <= track.start || t >= track.end) continue
      const at = positionAt(track, t)
      const edge = min(at.x, at.y, 1024 - at.x, 1024 - at.y)
      if (edge < 18) continue
      const fresh = min(1, distanceAt(track, t) / 118)
      const room = min(1, edge / 245)
      const spacing = recent ? min(1, hypot(recent.x - at.x, recent.y - at.y) / 180) : 1
      const preferred = track.kind === (bass ? 'beam' : 'heavy')
      // Allow the incoming rays to penetrate the field. In a fast
      // passage the branches would otherwise all turn near the entry.
      const entry = clamp((at.x - 145) / 265, 0, 1)
      // When a melody answers a bass, the ear can follow the same
      // fragment into its next change of course.
      const answer =
        track === follow &&
        !bass &&
        !knock &&
        edge > 145 &&
        t - track.start > 0.14 &&
        t - track.start < 1.35
      const score =
        (answer ? 3.4 : 0) +
        2.6 * room +
        1.5 * fresh +
        spacing +
        entry * 2.15 +
        (preferred ? 0.93 : 0) -
        (track.kind === 'stray' ? 0.6 : 0) +
        rnd() * 0.71
      if (score > high) {
        high = score
        best = { track, at }
      }
    }
    return best
  }

  function hit(t, bass, melody, knock) {
    const main = bass || melody
    const source = target(t, !!bass, !main)
    if (!source) return
    const { track, at } = source
    const energy = clamp((main || knock).amount, 0, 1)
    const pitch = (melody || bass || knock).pitch
    const pitchFraction = Number.isFinite(pitch) ? (((pitch % 1200) + 1200) % 1200) / 1200 : rnd()
    // Near an edge the larger fork opens back into the plate.
    const cross = (512 - at.y) * cos(at.h) - (512 - at.x) * sin(at.h)
    const hand = abs(cross) > 185 && rnd() < 0.78 ? Math.sign(cross) : sign()
    const busy = load * Math.exp(-(t - lastHit) / 1.35)
    const space = 1 / (1 + 0.22 * busy)
    const accent =
      !!main && (t - lastAccent > 9 || (t - lastAccent > 5.6 && !!bass && (!!melody || energy > 0.78)))
    if (accent) lastAccent = t
    const red = accent || (track.red && t - lastAccent < 1.1 && !!main)
    const life = red ? 7.3 : 2.8 + 9 * space

    // An arpeggio knocks off a tiny electron without stopping its parent.
    if (!main) {
      launch('delta', t, at, at.h + hand * 0.15, 1 + pitchFraction * 1.3, hand, 380, false, 4)
      vertices.push({ ...at, t, energy: 0.23, red: false })
      return
    }

    load = busy + 1
    lastHit = t
    track.end = t
    if (accent) track.red = true
    if (track.kind === 'stray') track.kind = 'heavy'
    track.life = life
    const joint = bass && melody
    const spread = bass ? between(0.38, 1.04) : between(0.15, 0.57)
    const angle = at.h + hand * spread
    const vertex = {
      ...at,
      t,
      red,
      energy: joint ? 1 : bass ? 0.6 + 0.4 * energy : 0.38 + 0.4 * energy,
    }
    vertices.push(vertex)

    // Continue along a new circular arc. Leave a second broad branch
    // for a strong fork, a charged pair for a shared attack, a curl for a reply.
    const heavy = (heading, q) =>
      launch(
        'heavy',
        t,
        at,
        heading,
        between(9, 23) + energy * 9,
        q,
        between(245, 355) + energy * 94,
        red,
        life,
      )
    const curl = (heading, p, q) =>
      launch('light', t, at, heading, p, q, between(320, 435) + 65 * energy, red, life)
    follow = heavy(angle, hand)
    if (bass && (accent || rnd() < 0.8 * space)) heavy(at.h - hand * between(0.35, 1.55), -hand)
    // Spaced notes have room to unwind. A fast run scatters smaller
    // electrons. Use the pitch class to distinguish repeated contours.
    const momentum = 1.1 + (1 + pitchFraction * 3.7 + energy) * space
    if (melody || accent || rnd() < 0.5 * space) {
      const p = accent ? between(4.5, 6.45) : melody ? momentum : between(0.95, 2.1)
      curl(at.h - hand * between(0.08, 0.48), p, -hand)
    }
    if (accent || (joint && rnd() < space * 0.65))
      curl(at.h + hand * 0.12, between(1.1, 2.85), hand)
    if (accent) heavy(at.h + hand * between(1.7, 2.7), -hand)
  }

  // Start with a developed exposure. The print has no permanent tracks:
  // this earlier history ages out under the same rules as live gestures.
  for (const t of [
    -11, -9.8, -8.6, -7.3, -6.1, -5.4, -4.2, -3.9, -3.45, -3.1, -2.65, -2.1, -1.94, -1.6, -1.24,
  ]) {
    feed(t)
    const pulse = { amount: t === -3.1 ? 1 : 0.68 }
    hit(t, t === -2.1 ? null : pulse, t >= -3.1 ? pulse : null)
  }
  feed(0)
  load = 0
  return function advance(t, pulses = []) {
    // All attacks at one audible instant share a vertex. Never give
    // independent attacks the same time just because a frame was late.
    for (let i = 0; i < pulses.length; ) {
      const when = pulses[i].t
      let bass, melody, knock
      do {
        const p = pulses[i++]
        if (!(p.amount > 0)) continue
        if (p.name === 'flare' && (!bass || p.amount > bass.amount)) bass = p
        if (p.name === 'reply' && (!melody || p.amount > melody.amount)) melody = p
        if (p.name === 'knock') knock = p
      } while (i < pulses.length && pulses[i].t === when)
      if ((bass || melody || knock) && when <= t) {
        feed(when)
        hit(when, bass, melody, knock)
      }
    }
    feed(t)
    return { tracks, vertices }
  }
}
