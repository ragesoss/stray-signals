// The stored signed difference follows score time. Unlike the last-layer
// attack, it does not drift while the player repeats the same variation.
const tau = Math.PI * 2
function normalize(x) {
  let mean = 0,
    energy = 0
  for (const v of x) mean += v / x.length
  for (let i = 0; i < x.length; i++) {
    x[i] -= mean
    energy += x[i] * x[i]
  }
  const rms = Math.sqrt(energy / x.length) || 1
  for (let i = 0; i < x.length; i++) x[i] /= rms
  return x
}
function trace({ marks }, n = 32768) {
  const x = new Float32Array(n)
  for (const { start, width, value, pitch, jump } of marks) {
    const end = Math.min(n, Math.ceil((start + width) * n))
    const phase = tau * (pitch / 12 + start)
    for (let i = Math.floor(start * n); i < end; i++) {
      const u = i - start * n
      x[i] +=
        value *
        (Math.sin(phase + u * (0.29 + 0.011 * pitch)) + 0.6 * Math.sin(u * (0.71 - jump * 0.023)))
    }
  }
  return normalize(x)
}
function fromTurn({ amount, marks }) {
  const signal = trace({ marks }, 1 << 16)
  const levels = {}
  for (const [r, k] of [
    [8, 1.38],
    [32, 1.22],
    [128, 0.82],
  ]) {
    levels[r] = (data, rms) => {
      const scale = rms * k * amount ** 0.7,
        step = signal.length / data.length
      for (let i = 0; i < data.length; i++) {
        const j = Math.floor(i * step)
        data[i] += scale * signal[j]
      }
    }
  }
  return levels
}
function signalAt(wave, n) {
  const values = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const x = (i * wave.length) / n,
      k = Math.floor(x)
    values[i] = wave[k] + (x - k) * (wave[(k + 1) % wave.length] - wave[k])
  }
  return normalize(values)
}
export function bends(state, options, reuse = false) {
  const { effect = 'drift', mode = 'both', steer = true, strength = 1 } = options
  const { amount, deep, hit, bass, chord, sound, delta, marks } = state
  const history = mode === 'recent' ? 0 : amount
  const levels = !reuse && mode !== 'recent' && deep.amount ? fromTurn(deep) : {}
  if (mode === 'memory' || (!hit && !history)) return levels
  const signal = trace({ marks })
  // Colour can outlast the instant of a correction. Keep a stable direction
  // through the release and blend in the trailing audio, never a future bar.
  const basic = Float32Array.from(
    { length: 128 },
    (_, i) => Math.sin(i * 0.19) + 0.44 * Math.sin(i * 0.43 + signal[i * 255] * 0.38),
  )
  const audio = steer && sound
  const mixWave = audio ? normalize(Float32Array.from(sound.slice(0, 128))) : basic
  const wave = effect === 'drift' ? basic.map((v, i) => v + 0.26 * mixWave[i]) : mixWave
  const mix = steer ? 1.04 * bass + 0.45 * chord : 0
  const radius = 6 * Math.tanh((0.72 * hit + 0.92 * history) * strength)
  const theta = 2.34 * hit + 3.75 * history + mix
  let a = radius * Math.cos(theta),
    b = radius * Math.sin(theta)
  let color = (0.11 * hit + 0.28 * history) * Math.sin(theta * 1.47)
  if (effect !== 'drift') {
    const limit = Math.min(6, radius * 1.25)
    a = effect === 'negative' ? -limit : effect === 'spectrum' ? 0 : limit
    b = effect === 'spectrum' ? limit : 0
    color = effect === 'rgb' ? (0.85 * limit) / 6 : 0
  }
  const diff = effect === 'difference' || effect === 'rgb'
  const source = diff ? (delta?.some(Boolean) ? delta : signal) : wave
  levels[256] = (w, rms, base) => {
    // A short audio window stretched over 36,864 taps would give
    // hundreds of adjacent filters almost the same DC offset. Sweep the
    // window with a different starting phase for each output channel.
    const motion =
      effect === 'drift'
        ? normalize(
            Float32Array.from(
              { length: w.length },
              (_, i) =>
                source[
                  (i * 47 + Math.floor(i / 9) * 13 + Math.floor(i / 576) * 7) % source.length
                ] +
                0.32 * source[(i + Math.floor(i / 576) * 17) % source.length],
            ),
          )
        : signalAt(source, w.length)
    // Preserve the trained orientation of every 3x3 filter in the spectral
    // direction. Use the played spectrum or the pulse-only contour.
    const bands = new Float32Array(w.length)
    for (let row = 0; row < 64; row++) {
      const band = audio ? sound[128 + (row >> 1)] / 64 : 0
      for (let col = 0; col < 64; col++) {
        const v = audio
          ? band * (0.6 + 0.4 * wave[(col * 2 + row) % 128])
          : signal[(row * 503 + col * 31) % signal.length]
        const start = (row * 64 + col) * 9
        for (let i = start; i < start + 9; i++) bands[i] = base[i] * v
      }
    }
    normalize(bands)
    for (let i = 0; i < w.length; i++) w[i] += rms * (a * motion[i] + b * bands[i])
  }
  if (color)
    levels.rgb = (w, rms) => {
      const shift = signalAt(source, w.length)
      for (let i = 0; i < w.length; i++) w[i] += color * rms * shift[i]
    }
  return levels
}
