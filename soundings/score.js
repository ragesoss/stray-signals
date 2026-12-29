import { hashString } from '../upstream/ruby-trader/docs/js/utilities/random.js'

export const duration = 22
export const period = 2 * duration + 1.5
const names =
  'Artemisia Gentiana Rosales Poales Amaranthus Leonotis Verbena Myotis Pinus Agave Sedum Acacia Camellia Bellis Viola Vicia Rosa Juniperus Larix'.split(
    ' ',
  )
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value))

function nameFor(index) {
  return names[index % names.length] + ' ' + (1 + (Math.floor(index / names.length) % 99999))
}

// The first name is the game's literal seed. Walk a permutation of the name
// space after it, so even a long seek can find the right island in one step.
export function seedAt(first, cycle) {
  if (cycle === 0) return first
  const start = hashString(first)
  const name = (n) => nameFor(start + n * 7919)
  return name(cycle) === first ? name(0) : name(cycle)
}

// Time always moves forward through envelopes, including the return trip.
export function score(reduced, initial = nameFor(crypto.getRandomValues(new Uint32Array(1))[0])) {
  let now,
    drift,
    travel,
    clock,
    pace,
    waterline,
    heightChange,
    surge,
    tide,
    swell,
    uplift,
    accents,
    trails
  function reset() {
    clock = undefined
    now = drift = travel = waterline = heightChange = surge = tide = swell = uplift = 0
    pace = 1
    accents = []
    trails = []
  }
  reset()

  function strike({ name, amount = 1, pitch = 0, beats = 1 }) {
    if (name === 'clock') {
      const gap = now - clock
      if (gap > 0 && gap < 3) pace = clamp((0.5 * beats) / gap, 0.4, 2.4)
      clock = now
      return
    }
    pitch = (((pitch % 1200) + 1200) % 1200) / 1200
    const hit = { name, t: now, amount, pitch }
    accents.push(hit)
    if (name === 'bass') tide = Math.min(5.2, tide + amount * 2.35)
    else if (name === 'drum') {
      tide = Math.max(-3, tide - amount * 1.65)
      swell = Math.min(5, swell + amount * 2.1)
    } else if (name === 'chord')
      uplift = clamp(uplift + amount * (pitch - 0.38) * 0.39, -0.25, 0.26)
    else trails.push(hit)
  }

  function advance(t, rate, moving) {
    const dt = t - now
    now = t
    const distance = dt * pace * rate
    drift += distance
    if (moving) {
      const previous = Math.floor(travel / period)
      travel += distance
      if (Math.floor(travel / period) !== previous) trails = []
    }
    // Exact attack and decay between onsets, independent of the paint rate.
    function settle(current, force, fall, rise) {
      const m = Math.exp(-dt / rise)
      return current * m + (force * (Math.exp(-dt / fall) - m) * fall) / (fall - rise)
    }
    waterline = settle(waterline, tide, 3.4, 0.32)
    heightChange = settle(heightChange, uplift, 5.2, 0.84)
    surge = settle(surge, swell, 1.2, 0.22)
    tide *= Math.exp(-dt / 3.4)
    uplift *= Math.exp(-dt / 5.2)
    swell *= Math.exp(-dt / 1.2)
  }

  return ({ t, pulses, values, reset: restart }) => {
    if (restart || t < now) reset()
    const first = values.seed ?? initial
    const fixed = reduced || values.hold ? duration : values.position
    if (fixed !== undefined) {
      const returning = travel % period > period / 2 || fixed === duration
      travel =
        Math.floor(travel / period) * period + (returning && fixed > 0 ? period - fixed : fixed)
    }
    if (!reduced) {
      const rate = values.drift ?? 1
      for (const event of pulses) {
        advance(clamp(event.t ?? t, now, t), rate, fixed === undefined)
        strike(event)
      }
      advance(Math.max(0, t), rate, fixed === undefined)
    }
    accents = accents.filter((e) => now - e.t < 1.8).slice(-32)
    trails = trails.filter((e) => now - e.t < (e.name === 'melody' ? 20 : 2.7)).slice(-48)
    const cycle = Math.floor(travel / period)
    const phase = travel % period
    const backwards = phase > period / 2
    return {
      seed: seedAt(first, cycle),
      next: backwards && fixed === undefined ? seedAt(first, cycle + 1) : null,
      position: Math.min(duration, backwards ? period - phase : phase),
      backwards,
      accents,
      trails,
      now,
      drift,
      waterline,
      heightChange,
      surge,
    }
  }
}
