// The normal detector, with fixed Hann windows and a fixed sample hop.
// An analyser polled by the display would give a different event list
// every time a frame was dropped. Compute this list once off the UI thread.
import { detector } from '../stray-signals-audio.js'

function spectrum(n) {
  const real = new Float32Array(n),
    imag = new Float32Array(n)
  const cos = Float32Array.from(real, (_, i) => Math.cos((2 * Math.PI * i) / n))
  const sin = Float32Array.from(real, (_, i) => Math.sin((2 * Math.PI * i) / n))
  const db = new Float32Array(n / 2)
  const reverse = Uint16Array.from(real, (_, i) => {
    let j = 0
    for (let bit = 1; bit < n; bit *= 2) j = 2 * j + Number(Boolean(i & bit))
    return j
  })
  return (data, end) => {
    for (let i = 0; i < n; ++i) real[reverse[i]] = (data[end - n + i] || 0) * (0.5 - 0.5 * cos[i])
    imag.fill(0)
    for (let size = 2; size <= n; size *= 2) {
      const half = size / 2
      for (let start = 0; start < n; start += size) {
        for (let j = 0; j < half; ++j) {
          const i = start + j,
            k = i + half,
            tw = (j * n) / size
          const re = cos[tw] * real[k] + sin[tw] * imag[k]
          const im = cos[tw] * imag[k] - sin[tw] * real[k]
          real[k] = real[i] - re
          imag[k] = imag[i] - im
          real[i] += re
          imag[i] += im
        }
      }
    }
    for (let i = 0; i < db.length; ++i)
      db[i] = 10 * Math.log10((real[i] ** 2 + imag[i] ** 2) / (n * n))
    return db
  }
}

export function analyse(samples, rate) {
  const detect = detector(rate)
  const fast = spectrum(1024),
    slow = spectrum(4096)
  const pulses = []
  for (let end = 0; end < samples.length; end += Math.round(rate / 50))
    pulses.push(...detect(end / rate, fast(samples, end), slow(samples, end)).pulses)
  return pulses.sort((a, b) => a.t - b.t)
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  self.onmessage = ({ data }) => postMessage(analyse(data.mono, data.rate))
