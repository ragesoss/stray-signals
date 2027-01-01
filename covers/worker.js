import { engine } from './engine.js'
import { opening } from './opening.js'
import { bends } from './bends.js'

let setup, lastPoint, lastDeep, base
async function load() {
  const [draw, data] = await Promise.all([
    engine(),
    fetch(new URL('./openings.json', import.meta.url)).then((r) => r.json()),
  ])
  return { draw, data }
}
self.onmessage = async ({ data: { id, score, state, options } }) => {
  try {
    const start = performance.now()
    const { draw, data } = await (setup ??= load())
    if (score) {
      lastPoint = opening(data, score)
      base = await draw(lastPoint.z)
      lastDeep = '[]'
      postMessage({ id, opening: base, weights: lastPoint.weights, ms: performance.now() - start })
      return
    }
    const key = options.mode === 'recent' ? '[]' : JSON.stringify(state.deep.marks)
    const reuse = key === lastDeep
    const changes = bends(state, options, reuse)
    const shouldDraw = key !== '[]' || Object.keys(changes).length
    const pixels = shouldDraw ? await draw(lastPoint.z, changes, reuse) : base.slice()
    if (shouldDraw) lastDeep = key
    postMessage({ id, pixels, reuse, ms: performance.now() - start }, [pixels.buffer])
  } catch (e) {
    postMessage({ id, error: e.message })
  }
}
