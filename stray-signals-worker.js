import { plate } from './sf12.js'

let render
self.onmessage = ({ data }) => {
  if (data.canvas) render = plate(data.canvas.getContext('2d'), data.reducedMotion)
  else {
    render(data)
    self.postMessage('ready')
  }
}
