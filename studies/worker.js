import { render, sampler } from './catalogue.js'
import { paintWorkerFrame } from '../canvas.js'

let paint, sample
self.onmessage = ({ data }) => {
  if (data.sample) {
    sample ??= sampler(data.name, (w, h) => new OffscreenCanvas(w, h))
    const image = sample(data.sample)
    self.postMessage(image, [image.data.buffer])
  } else if (data.prepare) {
    paint.prepare(data.prepare)
  } else if (data.canvas) {
    paint = render(data.canvas.getContext('2d'), data.name, data.reducedMotion)
  } else {
    paintWorkerFrame(paint, data)
  }
}
