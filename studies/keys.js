import { parts } from '../voices.js'
import { pitchAt } from './pale-circles/index.js'

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

// This keyboard only sends pulses. A host can use a different reference pitch.
export function playPrint(panel, canvas, name, strike) {
  const voice = panel.querySelector('select')
  const level = panel.querySelector('input')
  const pitch = panel.querySelector('.pitch')
  const keys = panel.querySelector('.keys')
  const circles = name === 'Pale Circles'
  if (!voice.options.length) {
    for (const [value, label] of Object.entries(parts)) voice.add(new Option(label, value))
    voice.value = 'melody'
  }
  level.oninput = () => (panel.querySelector('output').value = level.value + '%')
  panel.querySelector('p').textContent = circles
    ? 'Tap a stack or drag across the drawing to play its notes.'
    : 'Choose Manual only to play the drawing one note at a time.'
  pitch.textContent = ''
  keys.replaceChildren()
  function hit(cents) {
    const note = cents / 100
    const key = (note + 72) % 12
    pitch.textContent = names[key] + (4 + Math.floor(note / 12))
    const button = keys.children[key]
    button.classList.add('pressed')
    clearTimeout(button.release)
    button.release = setTimeout(() => button.classList.remove('pressed'), 160)
    strike([{ name: voice.value, pitch: cents, amount: level.valueAsNumber / 100 }])
  }
  let white = 0
  names.forEach((label, i) => {
    const button = document.createElement('button')
    button.textContent = label
    button.setAttribute('aria-label', label + '4')
    if (label.length === 1) white++
    else {
      button.className = 'sharp'
      button.style.left = (white * 100) / 7 + '%'
    }
    button.onclick = () => hit(100 * i)
    keys.append(button)
  })

  if (!circles) return
  canvas.style.cursor = 'crosshair'
  canvas.style.touchAction = 'none'
  const fingers = new Map()
  function touch(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect()
    const side = Math.min(width, height)
    const x = (event.clientX - left - (width - side) / 2) / side
    const y = (event.clientY - top - (height - side) / 2) / side
    const cents = pitchAt(x, y)
    if (cents != null && cents !== fingers.get(event.pointerId)) hit(cents)
    fingers.set(event.pointerId, cents)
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
