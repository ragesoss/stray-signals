// The same event stream drives the electric piano and the inks. Recordings
// use the fixed-hop Stray Signals detector, entirely on the listener's device.
import { transport } from '../../walk/audio.js'
import { performanceOf } from '../../walk/score.js'
import { names, pc } from './palette.js'
import { paintAt } from './inks.js'
const $ = (id) => document.getElementById(id)
const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')

export function player({ onFrame, onPlay, tonic }) {
  const bus = transport()
  let source,
    original,
    local = false,
    position = 0,
    playing = false,
    ticket = 0,
    worker,
    render,
    request = 0
  const status = $('status')
  function show(t) {
    position = Math.max(0, Math.min(source?.duration || 0, t))
    $('seek').value = position
    $('stamp').textContent = clock(position) + ' / ' + clock(source?.duration || 0)
    const waves = source ? paintAt(source.events, position) : []
    onFrame(waves)
    const hit = waves.at(-1)
    $('heard').textContent = hit
      ? ['Bass', 'Chord', 'Lead'][hit.voice] + ' · ' + names[pc(Math.round(hit.note))]
      : ''
    $('heard').dataset.note = hit ? pc(Math.round(hit.note)) : ''
  }
  function pause() {
    ticket++
    cancelAnimationFrame(render)
    bus.stop()
    playing = false
    $('play').textContent = 'Play'
    $('play').removeAttribute('data-playing')
  }
  function tick() {
    if (!playing) return
    show(bus.time())
    if (position >= source.duration) pause()
    else render = requestAnimationFrame(tick)
  }
  async function play() {
    if (!source) return
    if (position >= source.duration) position = 0
    onPlay()
    const run = ++ticket
    playing = true
    $('play').textContent = 'Pause'
    $('play').dataset.playing = ''
    try {
      await bus.start(source, position)
      if (ticket === run) tick()
    } catch {
      if (ticket === run) {
        pause()
        status.textContent = 'Playback unavailable. You can still drag the time slider.'
      }
    }
  }
  function transpose() {
    if (!original || local) return
    const diff = pc(tonic() - 9 + 6) - 6
    const events = original.events.map((e) =>
      e.midi && e.name !== 'drum'
        ? { ...e, midi: e.midi.map((n) => n + diff), pitch: e.pitch + diff * 100 }
        : e,
    )
    source = { events, duration: original.duration }
    status.textContent = 'Mode Collapse · ' + names[tonic()] + ' minor · extended'
    if (playing) {
      pause()
      play()
    }
    show(position)
  }
  function ready() {
    $('play').disabled = $('seek').disabled = !source
    $('seek').max = source?.duration || 0
    show(0)
  }
  function reset() {
    pause()
    ++request
    local = false
    worker?.terminate()
    source = null
    position = 0
    transpose()
    if (!original) status.textContent = 'Open a recording to follow its notes.'
    $('demo').hidden = true
    ready()
  }
  $('demo').onclick = reset
  $('play').onclick = () => (playing ? pause() : play())
  $('mute').onclick = () => {
    const muted = $('mute').getAttribute('aria-pressed') !== 'true'
    $('mute').setAttribute('aria-pressed', String(muted))
    $('mute').textContent = muted ? 'Unmute' : 'Mute'
    bus.mute(muted)
  }
  let resume = false
  $('seek').oninput = () => {
    if (playing) {
      resume = true
      pause()
    }
    onPlay()
    show(+$('seek').value)
  }
  $('seek').onchange = () => {
    if (resume) {
      resume = false
      play()
    }
  }
  $('song').onchange = async () => {
    const file = $('song').files[0]
    if (!file) return
    $('song').value = ''
    local = true
    pause()
    source = null
    ready()
    worker?.terminate()
    const id = ++request
    $('demo').hidden = !original
    status.textContent = 'Reading the recording locally…'
    function fail() {
      if (id !== request) return
      worker?.terminate()
      status.textContent = 'Could not read this recording. Try another file.'
    }
    try {
      const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(
        await file.arrayBuffer(),
      )
      if (id !== request) return
      const mono = new Float32Array(buffer.length)
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const samples = buffer.getChannelData(c)
        for (let i = 0; i < mono.length; i++) mono[i] += samples[i] / buffer.numberOfChannels
      }
      status.textContent = 'Finding pitched attacks…'
      worker = import.meta.detector
        ? new Worker(import.meta.detector)
        : new Worker(new URL('../../walk/analyse.js', import.meta.url), { type: 'module' })
      worker.onerror = fail
      worker.onmessage = ({ data: events }) => {
        if (id !== request) return
        worker.terminate()
        source = { buffer, events, duration: buffer.duration }
        status.textContent = file.name + ' · original pitch'
        ready()
      }
      worker.postMessage({ mono, rate: buffer.sampleRate }, [mono.buffer])
    } catch {
      fail()
    }
  }
  window.addEventListener('pagehide', pause)
  // The optional extended performance is bundled for the offline study.
  async function boot() {
    const id = request
    try {
      const piece = import.meta.song ?? (await import('../../walk/mode.js')).default
      if (piece) original = performanceOf(piece, 'main')
    } catch {}
    if (id === request) reset()
  }
  boot()
  return { pause, transpose, reset }
}
