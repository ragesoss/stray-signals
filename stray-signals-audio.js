// Optional browser adapter. The player owns the transport. Nothing here
// imports a study or changes the meaning of the public pulse fields.
const clamp = (x, hi = 1) => Math.min(hi, Math.max(0, x))
const cents = (hz) => 900 + 1200 * Math.log2(hz / 440) // C4 is zero.
const sensitivity = (levels, name) => clamp(levels[name] ?? 1, 2)

// A short window keeps the leading edge of an attack. A longer window
// separates neighbouring notes and gives us a better view of the bass.
function monitors(context, source) {
  return [1024, 4096].map((size) => {
    const node = context.createAnalyser()
    node.fftSize = size * (context.sampleRate > 64000 ? 2 : 1)
    node.smoothingTimeConstant = 0
    source.connect(node)
    const data = new Float32Array(node.frequencyBinCount)
    return () => {
      node.getFloatFrequencyData(data)
      return data
    }
  })
}

export function analyseAudio(element) {
  const context = new AudioContext()
  const source = context.createMediaElementSource(element)
  const volume = context.createGain()
  source.connect(volume).connect(context.destination)
  const [short, long] = monitors(context, source)
  let detect, closed
  function reset() {
    detect = detector(context.sampleRate)
  }
  reset()
  element.addEventListener('seeking', reset)
  element.addEventListener('emptied', reset)
  return {
    reset,
    resume: () => context.resume(),
    setVolume(value) {
      volume.gain.setTargetAtTime(clamp(value), context.currentTime, 0.01)
    },
    read(levels = {}) {
      const time = element.currentTime
      if (element.paused || element.seeking || element.readyState < 2)
        return { time, pulses: [], bpm: null }
      return detect(time, short(), long(), levels)
    },
    dispose() {
      element.removeEventListener('seeking', reset)
      element.removeEventListener('emptied', reset)
      source.disconnect()
      return (closed ??= context.close())
    },
  }
}

// The microphone is never connected to the speakers. Stopping releases the
// device, and its clock resumes from the same moment on the next start.
export function analyseMicrophone(onEnded) {
  const context = new AudioContext()
  const input = context.createGain()
  const [short, long] = monitors(context, input)
  let stream,
    source,
    detect,
    since,
    closed,
    elapsed = 0,
    request = 0
  const now = () => elapsed + (source ? context.currentTime - since : 0)
  function release(media) {
    for (const track of media?.getTracks() ?? []) {
      track.onended = null
      track.stop()
    }
  }
  async function stop() {
    request++
    elapsed = now()
    source?.disconnect()
    release(stream)
    source = stream = undefined
    if (!closed) await context.suspend()
  }
  function reset() {
    elapsed = 0
    since = context.currentTime
    detect = roomDetector(context.sampleRate)
  }
  return {
    reset,
    stop,
    get time() {
      return now()
    },
    get active() {
      return !!source
    },
    // Resolves to the input's name, or undefined if stopped while waiting.
    async start(constraints) {
      if (closed) throw new DOMException('This input has been disposed.', 'InvalidStateError')
      stop()
      const turn = request
      // Voice processing for calls removes much of the music.
      const media = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          ...constraints,
        },
      })
      if (turn === request) {
        stream = media
        try {
          await context.resume()
        } catch (error) {
          release(media)
          throw error
        }
      }
      if (turn !== request) {
        release(media)
        return
      }
      const [track] = media.getAudioTracks()
      track.onended = () => {
        stop()
        onEnded?.()
      }
      source = context.createMediaStreamSource(media)
      source.connect(input)
      since = context.currentTime
      detect = roomDetector(context.sampleRate)
      return track.label || 'Microphone'
    },
    read(levels = {}) {
      const time = now()
      return source ? detect(time, short(), long(), levels) : { time, pulses: [], bpm: null, level: 0 }
    },
    dispose() {
      stop()
      return (closed ??= context.close())
    },
  }
}

// Follow the quiet moments in every bin. The floor falls quickly and rises
// slowly, so a held note stays above it for several seconds. Only sound well
// clear of the floor passes, raised to the level of a typical recording.
function noiseGate() {
  let floor,
    out,
    frames = 0
  return (db, dt, settling) => {
    floor ??= new Float32Array(db.length)
    out ??= new Float32Array(db.length)
    if (settling) frames++
    for (let i = 0; i < db.length; i++) {
      const v = Math.max(-140, db[i])
      // Start from an average, set down to where these rates will hold it.
      if (settling) floor[i] += (v - 8 - floor[i]) / frames
      else floor[i] += Math.max(-30 * dt, Math.min(3 * dt, v - floor[i]))
      out[i] = !settling && v > floor[i] + 26 ? v + 24 : -Infinity
    }
    return out
  }
}

// The detector for live input, which has room tone and no mastered level.
// It listens to the room for a moment before sending any pulses.
export function roomDetector(rate) {
  const detect = detector(rate),
    quick = noiseGate(),
    tonal = noiseGate()
  let last, opened
  return (time, fast, slow, gains) => {
    let top = -Infinity
    for (const v of slow) if (v > top) top = v
    // Zero means digital silence. Even the quietest live input shows a trace.
    const level = top > -Infinity ? Math.max(0.01, clamp((top + 95) / 70)) : 0
    if (level) opened ??= time
    // Some devices open with digital silence. A window that is still filling
    // would also teach us a floor well below the real one.
    if (opened == null || time - opened < 0.2) return { time, pulses: [], bpm: null, level }
    const dt = Math.min(0.1, time - (last ?? time))
    last = time
    const settling = time - opened < 0.7
    const heard = detect(time, quick(fast, dt, settling), tonal(slow, dt, settling), gains)
    return { ...heard, level }
  }
}

// Positive spectral flux in a band, with a decaying reference level. Energy
// changes near the noise floor should not keep retriggering a study.
function band(lo, hi) {
  let peak = 0.001,
    last = 0
  return (spectrum, prior, hz, dt) => {
    let power = 0,
      rise = 0,
      max = 0,
      index = 0,
      rising = 0
    const end = Math.min(spectrum.length, Math.ceil(hi / hz))
    for (let i = Math.max(1, Math.ceil(lo / hz)); i < end; i++) {
      const a = spectrum[i]
      power += a * a
      if (a > prior[i]) rise += (a - prior[i]) ** 2
      // Track the strongest *new* peak, even under a held louder tone.
      if (
        a > spectrum[i - 1] &&
        a >= spectrum[i + 1] &&
        a - prior[i] > (rising ? spectrum[rising] - prior[rising] : 0)
      )
        rising = i
      if (a > max) {
        index = i
        max = a
      }
    }
    const rms = Math.sqrt(power)
    peak = Math.max(0.001, rms, peak * Math.exp(-dt / 2.5))
    // When a note stops the spectrum spreads out, making distant bins
    // brighter. Require a rise in level or a genuine new spectral peak.
    const onset = rms > last || (rising && spectrum[rising] - prior[rising] > 0.05 * peak)
    last = rms
    return { rms, index, rising, max, level: rms / peak, flux: onset ? Math.sqrt(rise) / peak : 0 }
  }
}

// Wait for a local maximum and stamp the pulse at the peak, even though
// it is delivered on the following frame. A refractory interval and a
// moving threshold keep one sustained note from becoming a row of notes.
function attacks(name, gap, floor) {
  let last = -Infinity,
    average = 0,
    previous = 0,
    candidate
  return (t, dt, flux, level, pitch, gain) => {
    let hit
    if (candidate && flux < previous && gain > 0) {
      last = candidate.t
      hit = candidate
      if (pitch != null && hit.pitch == null) hit.pitch = pitch
    }
    const threshold = (floor + 1.65 * average) / Math.sqrt(Math.max(0.05, gain))
    candidate = undefined
    if (gain && flux >= previous && flux > threshold && t - last >= gap) {
      const amount = clamp(gain * (0.62 * level + 0.38 * flux))
      candidate = { name, t, amount }
      if (pitch != null) candidate.pitch = pitch
    }
    average += (flux - average) * (1 - Math.exp(-dt / 0.36))
    previous = flux
    return hit
  }
}

// Estimate the frequency of an isolated local maximum between FFT bins.
// A noise burst or a peak outside the band is not a reliable pitch.
function pitchAt(bins, i, hz) {
  const left = bins[i - 1],
    top = bins[i],
    right = bins[i + 1]
  if (!(top > left && top >= right && top > -72)) return
  const offset = (0.5 * (left - right)) / (left - 2 * top + right)
  return cents(hz * (i + (Number.isFinite(offset) ? offset : 0)))
}

// Fold tonal peaks into twelve pitch classes. Fire one chord gesture when
// a changed profile persists. Its pitch is the strongest class.
function harmony() {
  const now = new Float32Array(12),
    smooth = new Float32Array(12),
    held = new Float32Array(12)
  let last = -Infinity,
    since,
    quiet = 0
  return (t, dt, bins, amplitudes, hz, peak, gain) => {
    now.fill(0)
    let total = 0
    for (let i = Math.ceil(90 / hz); i * hz < 1550 && i < bins.length - 2; i++) {
      const a = amplitudes[i]
      if (a < Math.max(0.00035, peak * 0.11) || bins[i] - Math.max(bins[i - 2], bins[i + 2]) < 6)
        continue
      const pitch = pitchAt(bins, i, hz)
      if (pitch == null) continue
      const pc = (Math.round(pitch / 100) + 120) % 12
      now[pc] += a
      total += a
    }
    quiet = total ? 0 : quiet + dt
    if (quiet > 0.35) held.fill(0)
    let top = 0,
      count = 0,
      change = 0
    const weight = 1 - Math.exp(-dt / 0.115)
    for (let i = 0; i < 12; i++) {
      smooth[i] += ((total ? now[i] / total : 0) - smooth[i]) * weight
      if (smooth[i] > smooth[top]) top = i
      if (smooth[i] > 0.1) count++
      change += Math.abs(smooth[i] - held[i])
    }
    if (!total || count < 2 || change < 0.57 || t - last < 0.55) {
      since = undefined
      return
    }
    since ??= t
    if (t - since < 0.14) return
    held.set(smooth)
    last = t
    since = undefined
    if (gain) return { name: 'chord', t, amount: clamp(gain * change * 0.65), pitch: top * 100 }
  }
}

// Look for repeated intervals among recent attacks. Keep phase through
// small timing errors and brief gaps. Without support, stop ticking.
function beatTracker() {
  let hits = [],
    period,
    next,
    support = -Infinity
  return (time, hit, pulses) => {
    if (period && time - support > period * 2.35) period = undefined
    if (hit && hit.t - (hits.at(-1) ?? -Infinity) > 0.11) {
      const t = hit.t
      hits = hits.filter((h) => t - h < 5)
      hits.push(t)
      if (period) {
        const offset = t - next - Math.round((t - next) / period) * period
        if (Math.abs(offset) < 0.075) {
          next += offset * 0.25
          if (t - support > period * 0.7 && t - support < period * 1.3)
            period += (t - support - period) * 0.18
          support = t
        }
      } else {
        // Fit four onsets, allowing other attacks between the beats.
        let best = Infinity
        for (const start of hits) {
          const p = (t - start) / 3
          if (p < 0.32 || p > 1) continue
          const error = (n) => Math.min(...hits.map((h) => Math.abs(h - start - n * p)))
          const cost = error(1) + error(2)
          if (cost > Math.min(0.09, p * 0.16)) continue
          const score = cost + Math.abs(p - 0.5) * 0.12
          if (score >= best) continue
          best = score
          period = p
          next = support = t
        }
      }
    }
    if (period && next <= time) {
      pulses.push({ name: 'clock', t: next, beats: 1 })
      next += period
    }
    return period ? Math.round(60 / period) : null
  }
}

function spectrum() {
  let previous, current
  return (db) => {
    if (!previous) {
      previous = new Float32Array(db.length)
      current = new Float32Array(db.length)
    }
    ;[previous, current] = [current, previous]
    for (let i = 0; i < db.length; i++) current[i] = db[i] > -82 ? 10 ** (db[i] / 20) : 0
    return [current, previous]
  }
}

// Pure detector for a stream of short/long dB spectra, in media seconds.
// Recreate it for each new timeline. No buffers or notes leave the browser.
export function detector(rate) {
  const quick = spectrum(),
    tonal = spectrum()
  const low = band(34, 165),
    mid = band(165, 1550),
    total = band(30, 11000)
  const high = band(1550, 9000),
    wide = band(45, 11000)
  const bass = attacks('bass', 0.13, 0.085),
    melody = attacks('melody', 0.085, 0.092)
  const drum = attacks('drum', 0.095, 0.105),
    pluck = attacks('pluck', 0.09, 0.12)
  const chord = harmony(),
    beat = beatTracker(),
    rhythm = attacks('onset', 0.12, 0.14)
  let last,
    bpm = null
  return (time, fast, slow, gains = {}) => {
    if (time === last) return { time, pulses: [], bpm }
    const dt = Math.min(0.1, time - (last ?? time - 0.016))
    last = time
    const [a, oldA] = quick(fast),
      [b, oldB] = tonal(slow)
    const hz = rate / (2 * b.length),
      quickHz = rate / (2 * a.length)
    const l = low(b, oldB, hz, dt),
      m = mid(b, oldB, hz, dt)
    const h = high(a, oldA, quickHz, dt),
      all = wide(a, oldA, quickHz, dt)
    const energy = total(b, oldB, hz, dt).rms
    const pitched = (v) => {
      const i = v.rising && b[v.rising] > 0.3 * v.max ? v.rising : v.index
      if (b[i] > 0.265 * v.rms && slow[i] - Math.max(slow[i - 2], slow[i + 2]) > 4)
        return pitchAt(slow, i, hz)
    }
    const bassPitch = pitched(l),
      note = pitched(m)
    const peak = Math.max(l.max, m.max)
    const bassHit = bass(
      time,
      dt,
      l.rms > energy * 0.26 ? l.flux : 0,
      l.level,
      bassPitch,
      sensitivity(gains, 'bass'),
    )
    const melodyHit = melody(
      time,
      dt,
      note != null && m.max > peak * 0.09 && m.rms > energy * 0.12 ? m.flux : 0,
      m.level,
      note,
      sensitivity(gains, 'melody'),
    )
    const bright = h.rms > all.rms * 0.075
    const percussion = bright && all.max < 0.53 * all.rms
    const drumHit = drum(
      time,
      dt,
      percussion ? all.flux : 0,
      all.level,
      undefined,
      sensitivity(gains, 'drum'),
    )
    const pluckHit = pluck(
      time,
      dt,
      bright && (!percussion || h.max > 0.32 * h.rms) ? h.flux : 0,
      h.level,
      undefined,
      sensitivity(gains, 'pluck'),
    )
    const movement = chord(time, dt, slow, b, hz, peak, sensitivity(gains, 'chord'))
    const pulses = [bassHit, melodyHit, pluckHit, drumHit, movement].filter(Boolean)
    // Beat inference is independent of which gestures the listener mutes.
    bpm = beat(time, rhythm(time, dt, all.flux, all.level, undefined, 1), pulses)
    if (!sensitivity(gains, 'clock') && pulses.at(-1)?.name === 'clock') pulses.pop()
    pulses.sort((x, y) => x.t - y.t)
    return { time, pulses, bpm }
  }
}
