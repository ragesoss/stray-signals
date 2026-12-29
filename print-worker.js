import { renderPrint } from './gart.js'

let render
self.onmessage = ({ data }) => {
  if (data.canvas) {
    render = renderPrint(data.canvas.getContext('2d'), data.name, data.reducedMotion)
  } else {
    render(data)
    self.postMessage('ready')
  }
}
