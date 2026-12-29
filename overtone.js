// A playable adaptation of Igor Spasić's Overtone.kt (upstream/gart/LICENSE).
// The paper, the 1/k spacing and the k antinodes are the resting print.
const { sin, cos, exp, PI, abs, tanh, min, max } = Math
const count = 45
const radius = 348.16
const bell = (x) => exp(-x * x)
const clamp = (x) => min(1, max(0, x))

// Steps in MC are unswung sixteenths. In the band we receive whole beats.
// Coast through brief gaps at the last tempo. A missed burst of steps
// mustn't be interpreted as one very long beat.
export function beatClock() {
  let last,
    beats = 0,
    period
  const coast = (seconds) => Math.min(seconds, 2) / period
  return (now, ticks) => {
    for (const tick of ticks) {
      if (tick.t > now || tick.t <= last) continue
      if (last != null) {
        const dt = tick.t - last
        const measured = dt / tick.beats
        if (period && measured > 1.4) {
          beats += coast(dt)
        } else {
          // A large tempo edit takes effect here, keeping the orbit continuous.
          beats += period && abs(measured - period) > 0.02 ? coast(dt) : tick.beats
          period = measured
        }
      }
      last = tick.t
    }
    return beats + (period ? coast(max(0, now - last)) : 0)
  }
}

function note(pulse, index) {
  const { name, t, source, pitch } = pulse
  const degree = Number.isFinite(pitch) ? (((pitch / 1200) % 1) + 1) % 1 : (index * 0.382) % 1
  const sustain = min(6, max(0, pulse.duration || 0))
  const low = source === 'kick' || source === 'heart' || source === 'tom'
  const high = source === 'hat' || source === 'ohat'
  const hold =
    name === 'chord' && source === 'chord'
      ? sustain
      : name === 'bass' || name === 'melody'
        ? min(1.5, sustain) * 0.55
        : 0
  const tail = { bass: 2.2, chord: 3.4, melody: 2.5, pluck: 1.4, drum: 0.72 }[name]
  return {
    name,
    t,
    degree,
    low,
    high,
    hold,
    tail,
    amount: clamp(pulse.amount),
    end: t + hold + tail,
  }
}

// Sample damped modes at the audible time. No state depends on how many
// intermediate pictures were painted. Keep a short history for each part.
export function resonator(reduced = false) {
  let clock, last, history, serial
  return ({ t, pulses, reset, values }) => {
    if (!clock || reset || t < last) {
      clock = beatClock()
      history = []
      serial = {}
    }
    last = t
    const beat = clock(
      t,
      pulses.filter((p) => p.name === 'clock'),
    )
    for (const p of pulses) {
      if (p.name === 'clock' || p.t > t || !(p.amount > 0)) continue
      serial[p.name] = (serial[p.name] || 0) + 1
      history.push(note(p, serial[p.name]))
    }
    history = history.filter((p) => t < p.end)
    const strings = Array.from({ length: count }, () => ({ mix: 0, shift: 0, pressure: 0 }))
    const strikes = []
    let chord = 0,
      swell = 0
    for (const hit of history) {
      const age = t - hit.t
      const fade = clamp((age - hit.hold) / hit.tail)
      // Ease into the impact over a few frames, especially on rolling bass.
      const rise = 1 - (hit.name === 'drum' ? 0.4 : 0.87) * exp(-age * 36)
      const power = hit.amount * rise * (1 - fade) ** 2
      const { name, degree } = hit
      if (name === 'drum') {
        // A narrow opening runs down the strings. Hats just brush the fine end.
        strikes.push({
          y: hit.low ? 0.84 - age * 1.6 : 0.13 + age * 1.52,
          width: hit.high ? 0.038 : 0.09,
          high: hit.high,
          power,
        })
        continue
      }
      if (name === 'chord') {
        chord += power * (1 - exp(-3 * age)) * cos(2 * PI * degree)
      }
      if (name === 'bass') swell += power
      for (let i = 0; i < count; i++) {
        const k = i + 1,
          s = strings[i]
        if (name === 'bass') {
          if (k > 7) break
          const pull = power * bell(i / 2.2)
          s.mix += 2.4 * pull * cos(5.8 * age - 0.56 * i + degree * 1.5)
          s.pressure += pull
        } else if (name === 'melody') {
          // A node moves between the middle strings, picked out by pitch class.
          const pull = power * bell((k - 3 - 7 * degree - 3 * age) / 2.6)
          s.shift += pull * 1.75 * cos(4 * age - 0.48 * k)
          s.mix += pull * sin(4 * age - 0.48 * k)
          s.pressure += pull
        } else if (name === 'pluck') {
          const pull = power * bell((k - 10 - 8 * degree - 36 * age) / 4.4)
          s.shift += pull * 2.5
          s.pressure += pull * 2
        } else if (name === 'chord') {
          const pull = power * bell((k - 10) / 9)
          s.shift += 0.62 * pull * sin(0.6 * k - 2 * PI * degree - 1.7 * age)
          s.pressure += pull * 0.5
        }
      }
    }
    const theta = (beat * 2 * PI) / 24
    const lens = reduced ? 0 : min(1.5, max(0, values?.lens ?? 1))
    const sun = {
      x: 512 + (reduced ? 0 : 110 * sin(theta)),
      y: 573.44 - (reduced ? 0 : 78 * (1 - cos(theta)) + 5 * sin(2 * PI * beat)),
      strength: min(
        0.96,
        max(
          -0.68,
          lens *
            (clamp(beat / 2) * (0.24 + 0.19 * sin(2 * theta)) +
              0.54 * tanh(chord) +
              0.12 * tanh(swell)),
        ),
      ),
    }
    // Changing the exponent changes the curvature of the channels of paper
    // between strings. Renormalize so the frame never moves.
    const exponent = 1 + 0.14 * lens * tanh(chord)
    let room = 0
    for (const [i, s] of strings.entries()) {
      s.width = (i + 1) ** -exponent
      room += s.width
      s.mix = reduced ? 0 : 0.89 * tanh(s.mix)
      s.shift = reduced ? 0 : 0.85 * tanh(s.shift)
      s.pressure = tanh(s.pressure)
    }
    let x = 40
    for (const s of strings) {
      s.width *= 944 / room
      s.x = x + s.width / 2
      x += s.width
    }
    return { strings, sun, strikes, reduced, active: history.length > 0, beat }
  }
}

// Radial displacement is zero and has zero slope at the rim. The bounded
// strength keeps neighbouring curves in order, even at maximum refraction.
export function magnification(sun, dx, dy) {
  const f = max(0, 1 - (dx * dx + dy * dy) / (radius * radius))
  return 1 + sun.strength * f * f
}

export function overtone(ctx, reduced = false) {
  const advance = resonator(reduced)
  // Save one side of the outline so both excursions share a single sample.
  const back = new Float64Array((count * 12 + 1) * 2)
  let previous
  return (frame) => {
    const scene = advance(frame)
    if (
      !frame.reset &&
      !scene.active &&
      previous &&
      !previous.active &&
      scene.beat === previous.beat &&
      scene.sun.strength === previous.sun.strength
    )
      return
    previous = scene
    paint(ctx, scene, back)
  }
}

function paint(c, { strings, sun, strikes, reduced }, back) {
  c.fillStyle = '#cac4a2'
  c.fillRect(0, 0, 1024, 1024)
  const colour = c.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, radius)
  colour.addColorStop(0, '#ca4d23')
  colour.addColorStop(0.999, '#ca4d23')
  colour.addColorStop(1, '#33332d')
  c.fillStyle = colour
  c.beginPath()
  for (let i = 0; i < count; i++) {
    const { x, width, mix, shift, pressure } = strings[i]
    const k = i + 1
    const n = k * max(12, Math.ceil(90 / k))
    // Trace the two signed excursions of a vibrating string. A strong
    // excitation can grow an extra leaf before the fundamental wins back.
    if (reduced) {
      c.beginPath()
      c.globalAlpha =
        1 -
        0.16 *
          tanh(pressure + strikes.reduce((sum, s) => sum + s.power * (s.high ? k / count : 1), 0))
    }
    for (let j = 0; j <= n; j++) {
      const u = j / n,
        angle = PI * u
      const y = 40 + 944 * u
      const phase = k * angle + shift * PI * sin(angle)
      const mode = (1 - abs(mix)) * sin(phase) + mix * sin(phase + angle)
      let cut = 0
      if (!reduced)
        for (const strike of strikes) {
          const d = (u - strike.y) / strike.width
          if (abs(d) < 2.8) cut += strike.power * bell(d) * (strike.high ? k / count : 1)
        }
      const r = width * 0.46 * mode * (1 - (reduced ? 0 : 0.13 * pressure + 0.66 * tanh(cut)))
      const dx = x - sun.x,
        dy = y - sun.y
      const right = magnification(sun, dx + r, dy)
      const left = magnification(sun, dx - r, dy)
      const px = sun.x + (dx + r) * right,
        py = sun.y + dy * right
      if (j === 0) c.moveTo(px, py)
      else c.lineTo(px, py)
      back[2 * j] = sun.x + (dx - r) * left
      back[2 * j + 1] = sun.y + dy * left
    }
    for (let j = n - 1; j >= 0; j--) c.lineTo(back[2 * j], back[2 * j + 1])
    c.closePath()
    if (reduced) c.fill()
  }
  if (!reduced) c.fill()
  c.globalAlpha = 1
}
