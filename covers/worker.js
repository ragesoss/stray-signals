import { engine } from './engine.js'
import { opening } from './opening.js'
import { bends } from './bends.js'

let setup, point, base
self.onmessage = async ({ data: { id, score, state, options } }) => {
  try {
    const start = performance.now()
    const { draw, profiles, gains } = await (setup ??= engine())
    if (score) {
      const { z, weights } = opening(profiles, score)
      point = z
      base = draw(point)
      // Keep the original in the worker for a byte-exact return.
      postMessage({ id, opening: base, weights, ms: performance.now() - start })
      return
    }
    const change = bends(state, options, gains)
    const reuse = !change.shape && !change.ink
    const pixels = reuse ? base.slice() : draw(point, change)
    postMessage({ id, pixels, reuse, ms: performance.now() - start }, [pixels.buffer])
  } catch (e) {
    postMessage({ id, error: e.message })
  }
}
