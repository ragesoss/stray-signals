// Inserted into the host script by integrate.js. Only read the host's existing
// clock and attacks. The iframe has its own layout, animation and Stop button.
function attachSignals(host) {
  let view,
    ready = false,
    previous,
    epoch,
    button
  function close() {
    ready = false
    view?.remove()
    view = null
    previous = null
    epoch = undefined
    button.hidden = false
    button.focus()
  }
  function start() {
    button = document.createElement('button')
    button.type = 'button'
    button.textContent = 'Stray Signals'
    button.style.cssText =
      'position:fixed;bottom:12px;right:12px;z-index:9999;background:#102024;color:white;border:1px solid #ffffff55;border-radius:24px;padding:9px 16px;font:14px sans-serif'
    document.body.append(button)
    button.onclick = () => {
      view = document.createElement('iframe')
      view.title = 'Stray Signals'
      view.allowFullscreen = true
      view.style.cssText =
        'position:fixed;inset:0;width:100%;height:100%;border:none;z-index:10000;background:#080d11'
      view.src = './stray-signals/index.html?live=' + host
      document.body.append(view)
      button.hidden = true
      view.focus()
    }
    window.addEventListener('message', (event) => {
      if (!view || event.source !== view.contentWindow || event.origin !== location.origin) return
      if (event.data === 'signals-ready') ready = true
      if (event.data === 'signals-close') close()
    })
    window.addEventListener('keydown', (e) => {
      if (view && e.key === 'Escape') close()
    })
  }
  if (document.body) start()
  else document.addEventListener('DOMContentLoaded', start, { once: true })
  return () => {
    if (!ready || document.hidden) return
    try {
      const band = host === 'ud'
      const now = band ? clock() : heardNow()
      const running = band
        ? !!(st?.playing && (!st.listen || st.learn?.play_along) && now - lastTick <= 3)
        : !!(status?.playing && clockOffset != null)
      const id = band ? engineId : null
      const reset = previous == null || previous > now || now - previous > 0.25 || epoch !== id
      if (previous == null && !running && epoch === id) return
      const events = []
      if (running && band) {
        if (typeof beatAt !== 'undefined' && beatAt?.spb > 0) {
          const { t, spb } = beatAt
          const current = t + Math.floor((now - t) / spb) * spb
          if (now - current < 0.25) events.push(['beat', Math.round(current * 1000) / 1000, 1])
        }
        for (const part of ['bass', 'guitar', 'banjo', 'fiddle', 'mandolin', 'dobro']) {
          for (const { t, v } of notes[part] || []) if (t >= now - 0.25) events.push([part, t, v])
        }
      } else if (running) {
        for (const { kind, t, v, seq, ghost } of queue) {
          if (!ghost && (kind === 'bass' || kind === 'melody') && t >= now - 0.25)
            events.push({ kind, t, v, seq: seq ?? kind + '/' + t })
        }
      }
      view.contentWindow.postMessage(
        { type: 'signals-frame', now, running, reset, events },
        location.origin,
      )
      previous = running ? now : null
      epoch = id
    } catch {
      close()
    }
  }
}
