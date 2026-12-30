import { view } from './view.js'

let draw
self.onmessage = ({ data }) => {
  if (data.canvas) draw = view(data.canvas, data.options)
  else {
    self.postMessage(draw(data))
  }
}
