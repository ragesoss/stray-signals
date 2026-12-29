import { renderDynamic } from './surface.js'

let render
self.onmessage = ({ data }) => {
  if (data.canvas)
    render = renderDynamic(data.canvas.getContext('2d'), data.name, data.reducedMotion)
  else {
    const pattern = render(data)
    self.postMessage(typeof pattern === 'string' ? pattern : null)
  }
}
