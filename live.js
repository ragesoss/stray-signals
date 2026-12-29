import { band, synth } from './signals.js'

// The parent sends overlapping snapshots just before its own animation frame.
// Translate only once per run. Retain cue IDs across overlapping snapshots.
export function liveClock(host) {
  let origin, previous
  return ({ now, events, running, reset }) => {
    if (!running) {
      origin = previous = undefined
      return { running: false, time: 0, cues: [], reset: true }
    }
    if (reset || origin == null || now < previous || now - previous > 0.5) {
      origin = now
      reset = true
    }
    previous = now
    const cues =
      host === 'ud'
        ? events.flatMap((row) => band(row[0] + '/' + row[1], [row], origin))
        : synth(events).map((cue) => ({ ...cue, t: cue.t - origin }))
    return { time: now - origin, running, reset, cues }
  }
}

export function connect(host, receive) {
  const clock = liveClock(host)
  const send = (message) => parent.postMessage(message, location.origin)
  window.addEventListener('message', (event) => {
    if (
      event.origin !== location.origin ||
      event.source !== parent ||
      event.data?.type !== 'signals-frame'
    )
      return
    receive(clock(event.data))
  })
  const close = () => send('signals-close')
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('.expanded'))
        close()
    },
    true,
  )
  send('signals-ready')
  return close
}
