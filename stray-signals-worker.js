import { renderDynamic, snapshotPainter } from './surface.js'

let render, paint, width, height
self.onmessage = ({ data }) => {
  if (data.canvas) {
    render = renderDynamic(data.canvas.getContext('2d'), data.name, data.reducedMotion)
  } else if (data.width) {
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
    const details = {}
    const pattern = render(data, details)
    self.postMessage(typeof pattern === 'string' ? { pattern, blend: details.blend } : null)
  }
}
