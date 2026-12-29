import { renderDynamic, snapshotPainter } from './surface.js'
import { paintWorkerFrame } from './canvas.js'
import { mapBuffers, relief } from './soundings/relief.js'

let render, paint, width, height
self.onmessage = ({ data }) => {
  if (data.raise) {
    const map = relief(data.raise)
    self.postMessage(map, mapBuffers(map))
  } else if (data.prepare) {
    render.prepare(data.prepare)
  } else if (data.canvas) {
    render = renderDynamic(data.canvas.getContext('2d'), data.name, data.reducedMotion)
  } else if (!render && data.width) {
    width = data.width
    height = data.height
    paint = snapshotPainter(data.name)
  } else if (paint) {
    const pixels = data.buffer ? new Uint32Array(data.buffer) : new Uint32Array(width * height)
    const details = {}
    const pattern = paint(data.state, pixels, false, details)
    const bitmap = new ImageData(new Uint8ClampedArray(pixels.buffer), width, height)
    self.postMessage({ id: data.id, pattern, blend: details.blend, bitmap }, [pixels.buffer])
  } else {
    paintWorkerFrame(render, data)
  }
}
