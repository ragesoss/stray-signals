// The wheel remains mounted. Mode Collapse owns the transport, queue and clock.
import { studyInfo } from './stray-signals.js'
import { study } from './art.js'
import { catalogue, galleryControls, mountGallery, reference, onPaper } from './catalogue.js'
import { modeVoices } from './voices.js'
import { withVoices } from './voice-controls.js'
import { synth, twoLights } from './signals.js'

// SF12 also hears held bass onsets and small plucked figures. The pitch
// is the slot's pitch class in cents, not an estimate of absolute height.
export function chamberPulses(events) {
  const pulses = []
  for (const { kind, t, v, at } of events) {
    const name =
      kind === 'bass' || kind === 'bassheld'
        ? 'flare'
        : kind === 'melody'
          ? 'reply'
          : kind === 'arp' || kind === 'glint'
            ? 'knock'
            : null
    if (name) pulses.push({ name, t, amount: v ?? (name === 'flare' ? 1 : 0.65), pitch: at })
  }
  return pulses
}

// Read the due prefix only. MC drains it immediately afterwards. Keep a
// short history for overlapping snapshots and clear it on a new clock.
export function modeFrames(name) {
  const mapEvents = galleryControls[name] ? modeVoices : name === 'SF12' ? chamberPulses : null
  const mapping = twoLights('melody')
  const seen = new Map()
  let previous
  return (now, queue = []) => {
    if (!Number.isFinite(now)) {
      previous = undefined
      seen.clear()
      return mapping.map({ t: 0, reset: true, state: 'stopped', cues: [] })
    }
    const reset = previous == null || now < previous || now - previous > 0.25
    previous = now
    if (reset) seen.clear()
    for (const [seq, t] of seen) if (now - t >= 0.25) seen.delete(seq)
    const due = []
    for (const e of queue) {
      if (e.t > now) break
      if (e.ghost || !Number.isFinite(e.t) || now - e.t >= (reset ? 0.05 : 0.25)) continue
      if (e.seq != null) {
        if (seen.has(e.seq)) continue
        seen.set(e.seq, e.t)
      }
      due.push(e)
    }
    const running = { t: now, reset, state: 'running' }
    if (mapEvents) return { ...running, pulses: mapEvents(due), values: {} }
    return mapping.map({ ...running, cues: synth(due) })
  }
}

const installed = new WeakMap()

// Playground only. The published API leaves the player and event wiring to the host.
export function installStage() {
  const stage = document.getElementById('stagebody')
  const query = new URLSearchParams(location.search)
  return installSwitcher(stage, query).frame
}

function installSwitcher(stage, query) {
  if (installed.has(stage)) return installed.get(stage)
  const mixers = new Map()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const observer = new ResizeObserver(resize)
  const toolbar = document.createElement('div')
  toolbar.id = 'signals-bar'
  toolbar.innerHTML = `
    <button type="button" class="chip sel" aria-pressed="true">Wheel</button>
    <button type="button" class="chip" aria-pressed="false">Art</button>
    <select aria-label="Stray Signals study"></select>
    <a target="_blank" rel="noopener noreferrer" hidden></a>
    <span role="status"></span>`
  const [wheel, art] = toolbar.querySelectorAll('button')
  const picker = toolbar.querySelector('select')
  const credit = toolbar.querySelector('a')
  const message = toolbar.querySelector('span')
  for (const name of catalogue) {
    picker.add(new Option(name, name))
  }
  const surface = document.createElement('div')
  surface.id = 'signals-stage'
  surface.hidden = true
  stage.before(toolbar)
  stage.append(surface)
  const styles = document.createElement('style')
  styles.textContent = `
    #signals-bar {display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-top:8px}
    #signals-bar select {padding:6px 9px; min-width:0; max-width:45%; font-size:14px; background:var(--chip,#202634);border:1px solid #343b4b;border-radius:10px;color:inherit}
    #signals-bar a {font-size:12px; color:var(--muted); margin-left:auto}
    #signals-bar span:empty {display:none}
    #signals-stage {position:absolute; inset:0; overflow:hidden; border-radius:10px;
      background:radial-gradient(ellipse at center,#102024,#080d11 74%)}
    #signals-stage canvas {width:100%;height:100%;object-fit:contain;display:block}
    #signals-stage:has(canvas:not([data-ready])).print::after {
      content:"Drawing…";position:absolute;top:48%;left:44%;color:#eee}
    #signals-stage .signals-mixer {position:absolute;top:6px;right:6px;max-width:calc(100% - 12px);text-align:right}
    .signals-mixer #signals-voices {background:var(--panel,#131820); padding:8px; border-radius:10px;
      max-width:340px; box-shadow:0 4px 14px #0004;justify-content:center}
    .signals-mixer .chip {font-size:12px;padding:5px 9px}
    #signals-voices input {accent-color:#ee9063}
    #signals-voices output {min-width:4ch;font-variant-numeric:tabular-nums}
    #stagebody.show-art > :not(#signals-stage) {visibility:hidden;pointer-events:none}
  `
  document.head.append(styles)

  let work,
    next,
    picture,
    disposed = false
  function showWheel() {
    work?.dispose()
    work = next = picture = undefined
    stage.classList.remove('show-art')
    surface.hidden = credit.hidden = true
    wheel.classList.add('sel')
    art.classList.remove('sel')
    wheel.setAttribute('aria-pressed', 'true')
    art.setAttribute('aria-pressed', 'false')
    message.textContent = ''
  }
  function failed() {
    showWheel()
    message.textContent = 'Art unavailable'
  }
  function resize() {
    if (!work || !surface.clientWidth || !surface.clientHeight) return
    try {
      work.resize(surface.clientWidth, surface.clientHeight, Math.min(devicePixelRatio, 1.5))
      work.draw({ ...picture, reset: picture.state === 'stopped', pulses: [] })
    } catch {
      failed()
    }
  }
  function showArt() {
    if (disposed) return
    showWheel()
    const name = picker.value
    const source = reference(name)
    const print = onPaper(name)
    surface.classList.toggle('print', print)
    surface.hidden = false
    stage.classList.add('show-art')
    wheel.classList.remove('sel')
    art.classList.add('sel')
    wheel.setAttribute('aria-pressed', 'false')
    art.setAttribute('aria-pressed', 'true')
    credit.hidden = !source
    if (source) {
      credit.href = source.href
      credit.textContent = (source.text ?? source.artist) + ' ↗'
    }
    try {
      work = print
        ? mountGallery(surface, name, motion.matches, failed)
        : study(name).mount(surface, { reducedMotion: motion.matches })
      const control = galleryControls[name]
      if (control) {
        if (!mixers.has(name)) {
          const values =
            studyInfo(name)?.patterns
              ? { pattern: query.get('pattern'), direction: query.get('direction') }
              : {}
          mixers.set(name, { open: false, muted: new Set(), value: 100, values })
        }
        work = withVoices(work, motion.matches, mixers.get(name), toolbar, surface, control, resize)
      }
      next = modeFrames(name)
      picture = next(null)
      resize()
    } catch {
      failed()
    }
  }
  wheel.onclick = showWheel
  art.onclick = () => {
    if (!work) showArt()
  }
  picker.onchange = showArt
  const updateMotion = () => {
    if (work) showArt()
  }
  motion.addEventListener('change', updateMotion)
  observer.observe(surface)

  function frame(now, queue) {
    if (!work) return
    try {
      if (!surface.clientWidth || !surface.clientHeight) {
        if (picture.state !== 'stopped') picture = next(null)
        return
      }
      if (now == null && picture.state === 'stopped') return
      picture = next(now, queue)
      work.draw(picture)
    } catch {
      failed()
    }
  }
  function select(name) {
    if (disposed) return
    name = studyInfo(name)?.name ?? name
    if (!catalogue.includes(name)) return showWheel()
    if (work && picker.value === name) return
    picker.value = name
    showArt()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    observer.disconnect()
    motion.removeEventListener('change', updateMotion)
    showWheel()
    toolbar.remove()
    surface.remove()
    styles.remove()
    installed.delete(stage)
  }
  const controls = {
    frame,
    select,
    dispose,
    get study() {
      return work ? picker.value : null
    },
  }
  installed.set(stage, controls)
  select(query.get('study'))
  return controls
}
