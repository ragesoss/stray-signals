export function envelope() {
  let last = 0,
    light = 0
  return (picture, name) => {
    const decay = (dt) => Math.exp(-dt / 0.4)
    light = picture.reset ? 0 : light * decay(picture.t - last)
    for (const pulse of picture.pulses) {
      if (pulse.name === name) {
        light = Math.max(light, pulse.amount * decay(picture.t - pulse.t))
      }
    }
    last = picture.t
    return light
  }
}

// Ticks specify the elapsed fraction of a beat. Coast through short gaps.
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
          beats += period && Math.abs(measured - period) > 0.02 ? coast(dt) : tick.beats
          period = measured
        }
      }
      last = tick.t
    }
    return beats + (period ? coast(Math.max(0, now - last)) : 0)
  }
}
