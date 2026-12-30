import { createCanvasWorker } from '../canvas.js'
import { sampler, tileSize, studyInfo } from './catalogue.js'
import { workerAddress } from './index.js'

// A single cell is the result of running the formula halfway between a pair.
// Symmetric midpoints can share one paint. A transition that retains earlier
// strokes can give a different picture when you swap the two prints.
const cache = new Map()
export function atlas(name, choose) {
  const info = studyInfo(name)
  const symmetric = ['Harmongraph', 'Fractals', 'Kaleidoblot'].includes(name)
  const dialog = document.querySelector('#atlas')
  const grid = dialog.querySelector('.grid')
  const title = dialog.querySelector('output')
  const { patterns } = info
  dialog.querySelector('h2').textContent = name
  dialog.setAttribute('aria-label', name + ' blend grid')
  grid.style.setProperty('--columns', patterns.length)
  const numbered = patterns.length > 8
  const cells = new Map()
  const jobs = []
  let worker, request, sample
  function label(name, number, side = false) {
    const text = document.createElement('span')
    if (numbered && number != null) {
      text.title = name
      text.textContent = String(number + 1).padStart(2, '0')
      if (side) text.dataset.label = name
    } else text.textContent = name
    grid.append(text)
  }
  grid.replaceChildren()
  label('↘')
  for (const [column, id] of patterns.entries()) label(id, column)
  for (const [row, from] of patterns.entries()) {
    label(from, row, true)
    for (const [column, to] of patterns.entries()) {
      const key = name + '/' + (symmetric ? [from, to].sort() : [from, to]).join('-')
      const button = document.createElement('button')
      const pair = from === to ? from : from + ' → ' + to
      button.setAttribute('aria-label', pair)
      button.title = pair
      button.onfocus = button.onpointerenter = () => (title.value = pair)
      button.onclick = () => {
        dialog.close()
        choose(from, to)
      }
      const canvas = document.createElement('canvas')
      canvas.width = tileSize
      canvas.height = Math.round((tileSize * info.height) / info.width)
      button.append(canvas)
      grid.append(button)
      if (!cells.has(key)) {
        cells.set(key, [])
        if (!cache.has(key))
          jobs.push({ key, pattern: row === column ? from : { from, to, mix: 0.5 } })
      }
      cells.get(key).push(canvas)
      const cached = cache.get(key)
      if (cached) canvas.getContext('2d').putImageData(cached, 0, 0)
    }
  }

  // Show all original drawings first while the rest of the matrix fills in.
  jobs.sort((a, b) => Number(typeof a.pattern !== 'string') - Number(typeof b.pattern !== 'string'))
  grid.setAttribute('aria-busy', String(jobs.length > 0))
  function save(image) {
    const { key } = jobs.shift()
    const tiles = cells.get(key)
    for (const tile of tiles) tile.getContext('2d').putImageData(image, 0, 0)
    cache.set(key, image)
    advance()
  }
  function advance() {
    if (!jobs.length) {
      grid.setAttribute('aria-busy', 'false')
      worker?.terminate()
      return
    }
    const frame = { reset: true, t: 0, values: { pattern: jobs[0].pattern, drift: 0 }, pulses: [] }
    if (worker) worker.postMessage({ name: info.name, sample: frame })
    else
      request = requestAnimationFrame(() => {
        sample ??= sampler(info.name, (width, height) =>
          Object.assign(document.createElement('canvas'), { width, height }),
        )
        save(sample(frame))
      })
  }
  if (jobs.length && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined') {
    worker = createCanvasWorker(workerAddress())
    worker.onmessage = ({ data }) => save(data)
    worker.onerror = (event) => {
      event.preventDefault()
      worker.terminate()
      worker = null
      advance()
    }
  }
  title.value = ''
  dialog.onclose = () => {
    worker?.terminate()
    cancelAnimationFrame(request)
    grid.replaceChildren()
  }
  dialog.showModal()
  advance()
}
