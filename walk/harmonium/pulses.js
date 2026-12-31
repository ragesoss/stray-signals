import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { pictureFor } from '../../frames.js'

export async function translator(mc) {
  // The host probes for WebGL at import. Only its pulse translator is needed.
  globalThis.document = { createElement: () => ({ getContext: () => null }) }
  const { Backbeat, signals, LEADS } = await import(pathToFileURL(resolve(mc, 'web/art.js')))

  return function translate(events, seconds) {
    const drums = new Backbeat(),
      out = []
    let chord
    events.sort((a, b) => a.t - b.t)
    for (let k = 0; k < events.length; ) {
      let end = k + 1
      while (end < events.length && events[k].t === events[end].t) end++
      const at = events.slice(k, end)
      const given = signals(at, chord).filter((s) => LEADS.Harmonium.includes(s.name))
      chord = at.findLast((e) => e.kind === 'chord') ?? chord
      out.push(...drums.turn(at, given, chord?.key))
      k = end
    }
    return pictureFor({ name: 'Harmonium', inputs: LEADS.Harmonium, credit: {} }, seconds, out, {})
      .pulses
  }
}
