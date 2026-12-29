import { pitchAtEdge } from './licium/index.js'

// The audition keyboard labels zero cents as middle C. A host can choose its own tonic.
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

export function playThreads(controls, canvas, strike) {
  const pitch = controls.querySelector('input')
  const label = controls.querySelector('output')
  function readout() {
    const key = pitch.valueAsNumber
    label.value = notes[(key + 24) % 12] + (4 + Math.floor(key / 12))
  }
  function excite(which) {
    const directions = which === 'both' ? ['down', 'up'] : [which]
    strike(
      directions.map((direction) => ({
        name: 'melody',
        pitch: pitch.valueAsNumber * 100,
        amount: 1,
        direction,
      })),
    )
  }
  pitch.oninput = readout
  readout()
  for (const button of controls.querySelectorAll('[data-direction]'))
    button.onclick = () => excite(button.dataset.direction)

  canvas.style.cursor = 'crosshair'
  canvas.title = 'Tap the upper half to send a wave down, or the lower half to send it up.'
  canvas.onclick = (event) => {
    const { left, top, width, height } = canvas.getBoundingClientRect()
    const side = Math.min(width, height)
    const x = (event.clientX - left - (width - side) / 2) / side
    const y = (event.clientY - top - (height - side) / 2) / side
    if (x < 0 || x > 1 || y < 0 || y > 1) return
    const direction = y < 0.5 ? 'down' : 'up'
    pitch.value = pitchAtEdge(x, direction) / 100
    readout()
    excite(direction)
  }
}
