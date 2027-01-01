import { snapshotFrame } from './parallel.js'
import { renderDynamic, snapshotPainter } from './surface.js'
import { drawingContext, paintWorkerFrame } from './canvas.js'
import { mapBuffers, relief } from './soundings/relief.js'
import { paperWorker } from './redsky/display.js'
import { stripPainter } from './redsky/mount.js'

const strip = stripPainter((tile, transfer) => self.postMessage(tile, transfer))
let render, paint, width, height, paper
self.onmessage = ({ data }) => {
  if (paper) paper(data)
  else if (data.paper)
    paper = paperWorker(data.paper, (frame, transfer) => self.postMessage(frame, transfer))
  else if (data.scroll) strip(data.scroll)
  else if (data.raise) {
    const map = relief(data.raise)
    self.postMessage(map, mapBuffers(map))
  } else if (data.prepare) {
    render.prepare(data.prepare)
  } else if (data.canvas) {
    render = renderDynamic(drawingContext(data.canvas, data.scale), data.name, data.reducedMotion)
  } else if (!render && data.width) {
    width = data.width
    height = data.height
    paint = snapshotPainter(data.name, width, height)
  } else if (paint) {
    snapshotFrame(paint, width, height, data)
  } else {
    paintWorkerFrame(render, data)
  }
}
