import { parts } from '../voices.js'
import { pitchAt, voiceInks } from './pale-circles/index.js'
import { centsAt } from './autumn-leaves/mix.js'

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const label = (note) => names[(note + 72) % 12] + (4 + Math.floor(note / 12))

// This keyboard only sends pulses. A host can use a different reference pitch.
export function playPrint(panel, canvas, name, strike) {
  const voice = panel.querySelector('select')
  const register = panel.querySelector('.register')
  const level = panel.querySelector('input')
  const pitch = panel.querySelector('.pitch')
  const keys = panel.querySelector('.keys')
  const circles = name === 'Pale Circles'
  const leaves = name === 'Autumn leaves composite'
  if (!voice.options.length) {
    for (const [value, label] of Object.entries(parts)) voice.add(new Option(label, value))
    voice.value = 'melody'
    for (let octave = 1; octave <= 7; octave++) register.add(new Option('C' + octave, octave))
    register.value = '4'
  }
  level.oninput = () => (panel.querySelector('output').value = level.value + '%')
  voice.onchange = () => panel.style.setProperty('--voice', circles ? voiceInks[voice.value] : '')
  voice.onchange()
  panel.querySelector('p').textContent = circles
    ? 'Tap or drag to play. Each column holds one pitch class. An octave moves one row up.'
    : leaves
      ? 'Tap or drag on the picture. Every spot has its own pitch, and the pitch chooses the photograph.'
    : name === 'Rugae'
      ? 'Choose Bass and C2 for a deep thump. Switch to Chords to turn the colours.'
      : 'Choose Manual only to play the drawing one note at a time.'
  pitch.textContent = ''
  keys.replaceChildren()
  function hit(cents) {
    const note = cents / 100
    const key = (note + 72) % 12
    pitch.textContent = label(note)
    const button = keys.children[key]
    button.classList.add('pressed')
    clearTimeout(button.release)
    button.release = setTimeout(() => button.classList.remove('pressed'), 160)
    strike([{ name: voice.value, pitch: cents, amount: level.valueAsNumber / 100, source: 'hand' }])
  }
  let white = 0
  names.forEach((label, i) => {
    const button = document.createElement('button')
    button.textContent = label
    if (label.length === 1) white++
    else {
      button.className = 'sharp'
      button.style.left = (white * 100) / 7 + '%'
    }
    button.onclick = () => hit(100 * i + 1200 * (register.value - 4))
    keys.append(button)
  })
  register.onchange = () => {
    for (const key of keys.children)
      key.setAttribute('aria-label', key.textContent + register.value)
    pitch.textContent = ''
  }
  register.onchange()

  if (!circles && !leaves) return
  canvas.style.cursor = 'crosshair'
  canvas.style.touchAction = 'none'
  const fingers = new Map()
  function locate(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect()
    if (leaves) {
      const w = Math.min(width, height * 1.25),
        h = w / 1.25
      return centsAt((event.clientX - left - (width - w) / 2) / w, (event.clientY - top - (height - h) / 2) / h)
    }
    const side = Math.min(width, height)
    const x = (event.clientX - left - (width - side) / 2) / side
    const y = (event.clientY - top - (height - side) / 2) / side
    return pitchAt(x, y)
  }
  function touch(event) {
    const cents = locate(event)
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
    else if (!fingers.size) {
      const cents = locate(event)
      if (cents != null) pitch.textContent = label(cents / 100)
    }
  }
  canvas.onlostpointercapture = (event) => fingers.delete(event.pointerId)
}
