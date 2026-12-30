// A small electric piano for the study. Make the note once, including its
// release, so a seek can resume in the middle of it on the same audio clock.
const colours = {
  melody: [0.18, 2.3, 0.41],
  bass: [0.14, 1.8, 0.24],
  chord: [0.043, 1.6, 0.12],
  pluck: [0.095, 7, 0.55],
  drum: [0.085, 34, 0.65],
}
function tone(ctx, event, midi) {
  const [level, loss, bright] = colours[event.name]
  const beat = event.name === 'drum'
  const hz = 440 * 2 ** ((midi - 69) / 12)
  const length = Math.min(event.duration, 5)
  const rate = ctx.sampleRate
  const note = ctx.createBuffer(1, Math.ceil((length + 0.55) * rate), rate)
  const data = note.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      a = 2 * Math.PI * hz * t
    const hit = bright * Math.exp(-9 * t)
    const s = beat
      ? Math.sin(a * 4.7 + 2 * Math.sin(a * 9.4)) * Math.sin(a * 2.3)
      : Math.sin(a + hit * Math.sin(a * 2.003)) +
        0.19 * Math.sin(2 * a) +
        hit * 0.45 * Math.sin(5.03 * a)
    data[i] = s * level * Math.min(1, t * 160) * Math.exp(-loss * t - 13 * Math.max(0, t - length))
  }
  return note
}

export function transport() {
  let context,
    gain,
    bus,
    track,
    timer,
    origin,
    muted = false
  const tones = new Map()
  function stop() {
    clearInterval(timer)
    if (bus) {
      bus.gain.setTargetAtTime(0, context.currentTime, 0.005)
      const old = bus
      track?.stop(context.currentTime + 0.05)
      track = undefined
      setTimeout(() => old.disconnect(), 60)
      bus = undefined
    }
  }
  function mute(value) {
    muted = value
    if (gain) gain.gain.setTargetAtTime(value ? 0 : 0.85, context.currentTime, 0.01)
  }
  function start({ events, buffer }, time) {
    stop()
    if (!context) {
      context = new AudioContext()
      gain = context.createGain()
      gain.connect(context.destination)
      mute(muted)
    }
    const ready = context.resume()
    bus = context.createGain()
    bus.connect(gain)
    origin = context.currentTime + 0.04 - time
    function play(audio, t, level) {
      const start = origin + t
      const offset = Math.max(0, context.currentTime - start)
      if (offset >= audio.duration) return
      const source = context.createBufferSource(),
        volume = context.createGain()
      source.buffer = audio
      volume.gain.value = level
      source.connect(volume).connect(bus)
      source.start(start + offset, offset)
      if (audio === buffer) track = source
    }
    if (buffer) {
      play(buffer, 0, 1)
    } else {
      let next = events.findIndex((e) => e.t >= time - 5.55)
      function schedule() {
        const until = context.currentTime - origin + 0.55
        while (next >= 0 && next < events.length && events[next].t < until) {
          const p = events[next++]
          if (!p.midi || p.t + p.duration + 0.55 <= time) continue
          for (const key of p.midi) {
            const id = p.name + '/' + key + '/' + p.duration.toFixed(5)
            if (!tones.has(id)) {
              if (tones.size >= 160) tones.delete(tones.keys().next().value)
              tones.set(id, tone(context, p, key))
            }
            play(tones.get(id), p.t, p.amount)
          }
        }
      }
      schedule()
      timer = setInterval(schedule, 90)
    }
    return ready
  }
  function time() {
    const audible = context.getOutputTimestamp?.().contextTime
    return (audible ?? context.currentTime) - origin
  }
  return { start, stop, mute, time }
}
