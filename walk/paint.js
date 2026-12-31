import { view } from './view.js'
import { papers } from './paper.js'
import { snapshotFrame } from '../parallel.js'

let draw, paint, width, height
self.onmessage = ({ data }) => {
  if (data.canvas) draw = view(data.canvas, data.options)
  else if (data.width) {
    width = data.width
    height = data.height
    paint = papers[data.name].paint(width, height)
  } else if (paint) snapshotFrame(paint, width, height, data)
  else self.postMessage(draw(data))
}
