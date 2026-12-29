import { parts } from './voices.js'

// These switches only gate the drawing. Let earlier attacks finish their gestures.
export function withVoices(work, reduced, settings, bar, surface, { key, label }, redraw) {
  const toggle = document.createElement('button')
  toggle.type = 'button'
  toggle.className = 'chip'
  toggle.textContent = 'Voices'
  toggle.setAttribute('aria-expanded', 'false')
  toggle.setAttribute('aria-controls', 'signals-voices')
  const panel = document.createElement('div')
  panel.id = 'signals-voices'
  panel.setAttribute('role', 'group')
  panel.setAttribute('aria-label', 'Visual voices only')
  panel.style.cssText =
    'display:none;gap:5px;align-items:center;flex-wrap:wrap;margin:6px 0 0;font-size:12px'
  const buttons = {}
  for (const [name, label] of Object.entries(parts)) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'chip'
    button.textContent = label
    button.title = 'Show ' + label.toLowerCase() + ' in the drawing. Audio stays on.'
    const update = () => {
      const on = !settings.muted.has(name)
      button.setAttribute('aria-pressed', String(on))
      button.classList.toggle('sel', on)
    }
    button.onclick = () => {
      if (settings.muted.has(name)) settings.muted.delete(name)
      else settings.muted.add(name)
      update()
    }
    update()
    panel.append(button)
    buttons[name] = button
  }
  const control = document.createElement('label')
  control.style.cssText = 'display:flex;gap:6px;align-items:center'
  control.innerHTML = '<input type="range" min="0" max="150" style="width:92px"> <output></output>'
  control.prepend(label)
  const slider = control.querySelector('input')
  slider.setAttribute('aria-label', label)
  const value = control.querySelector('output')
  slider.value = settings.value
  value.textContent = slider.value + '%'
  slider.oninput = () => {
    settings.value = slider.valueAsNumber
    value.textContent = settings.value + '%'
    redraw()
  }
  if (!reduced) panel.append(control)
  toggle.onclick = () => {
    settings.open = !settings.open
    reveal()
  }
  function reveal() {
    panel.style.display = settings.open ? 'flex' : 'none'
    toggle.setAttribute('aria-expanded', String(settings.open))
    toggle.classList.toggle('sel', settings.open)
  }
  reveal()
  // Some hosts replace the supplied toolbar with their own study buttons.
  // Keep the visual mixer reachable without depending on their markup.
  let overlay
  if (bar.isConnected) {
    bar.querySelector('select').after(toggle)
    bar.after(panel)
  } else {
    overlay = document.createElement('div')
    overlay.className = 'signals-mixer'
    overlay.append(toggle, panel)
    surface.append(overlay)
  }
  const until = {}
  return {
    ...work,
    draw(frame) {
      const pulses = frame.pulses.filter((p) => !settings.muted.has(p.name))
      if (settings.open && !reduced) {
        if (frame.reset) for (const name in until) delete until[name]
        for (const p of pulses) until[p.name] = p.t + 0.14
        for (const [name, button] of Object.entries(buttons)) {
          const active = frame.t < until[name]
          if (active !== button.classList.contains('ss-hit')) {
            button.classList.toggle('ss-hit', active)
            button.style.boxShadow = active ? 'inset 0 -3px #c7572a' : ''
          }
        }
      }
      work.draw({ ...frame, pulses, values: { ...settings.values, [key]: settings.value / 100 } })
    },
    dispose() {
      overlay?.remove()
      panel.remove()
      toggle.remove()
      work.dispose()
    },
  }
}
