import { strum } from './licium/index.js'

// The audition keyboard labels zero cents as middle C. A host can choose its own tonic.
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

export function playThreads(controls, canvas, strike) {
  const pitch = controls.querySelector('[data-pitch]')
  const label = controls.querySelector('[data-key]')
  const strength = controls.querySelector('[data-strength]')
  const power = controls.querySelector('[data-power]')
  function readout() {
    const key = pitch.valueAsNumber
    label.value = notes[(key + 24) % 12] + (4 + Math.floor(key / 12))
    power.value = strength.value + '%'
  }
  function note(direction, cents) {
    return { name: 'melody', pitch: cents, amount: strength.valueAsNumber / 100, direction }
  }
  pitch.oninput = strength.oninput = readout
  readout()
  for (const button of controls.querySelectorAll('[data-direction]')) {
    const which = button.dataset.direction
    const directions = which === 'both' ? ['down', 'up'] : [which]
    button.onclick = () => strike(directions.map((d) => note(d, pitch.valueAsNumber * 100)))
  }

  canvas.style.cursor = 'crosshair'
  canvas.style.touchAction = 'none'
  canvas.title = 'Drag across the top half to send waves down, or the bottom half to send them up.'
  const fingers = new Map()
  function touch(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect()
    const side = Math.min(width, height)
    const x = (event.clientX - left - (width - side) / 2) / side
    const y = (event.clientY - top - (height - side) / 2) / side
    const last = fingers.get(event.pointerId)
    if (!last && (x < 0 || x > 1 || y < 0 || y > 1)) return
    const direction = last?.direction ?? (y < 0.5 ? 'down' : 'up')
    const pitches = strum(last?.x, x)
    if (!pitches.length) return
    fingers.set(event.pointerId, { x, direction })
    pitch.value = pitches.at(-1) / 100
    readout()
    strike(pitches.map((cents) => note(direction, cents)))
  }
  canvas.onpointerdown = (event) => {
    if (event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    touch(event)
  }
  canvas.onpointermove = (event) => {
    if (fingers.has(event.pointerId)) touch(event)
  }
  canvas.onlostpointercapture = (event) => fingers.delete(event.pointerId)
}
