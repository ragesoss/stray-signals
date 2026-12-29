import { renderDynamic } from './surface.js'

let render
self.onmessage = ({ data }) => {
  if (data.canvas)
    render = renderDynamic(data.canvas.getContext('2d'), data.name, data.reducedMotion)
  else {
    render(data)
    self.postMessage('ready')
  }
}
