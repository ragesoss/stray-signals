import { brushes } from './studies/playback.js'
import { mountFlowGL } from './flow-gl.js'
import { mountEntropyGL } from './entropy-gl.js'
import {
  studies as mirrors,
  kaleidoblotScore,
  renderKaleidoblot,
} from './studies/kaleidoblot/index.js'
import { series } from './studies/series.js'
import { mountSurface, touchDisplay } from './canvas.js'
import { combineCollection } from './patterns.js'
import { parallel } from './parallel.js'
import { reflections, size as reflectionSize } from './reflections.js'
import { flow, renderFlow, flowScore, flowWidth, flowHeight } from './flow.js'
import { entropy, renderEntropy, entropyScore, sheetWidth, sheetHeight } from './entropy.js'
import { plate } from './sf12.js'
import { overtone } from './overtone.js'
import { lagoon } from './lagoon.js'
import { harmonium, side as harmoniumSize } from './harmonium.js'
import { substrate, paperWidth } from './substrate.js'
import { mountScroll } from './redsky/mount.js'
import { movingPaint } from './redsky/river.js'
import { paperSurface } from './redsky/display.js'
import { soundings } from './soundings/index.js'
import { print as islandPrint } from './soundings/print.js'
import { withPhotos } from './studies/autumn-leaves/photos.js'

const paintings = {
  ...Object.fromEntries(series.map((entry) => [entry.name, entry])),
  Reflections: { paint: reflections, width: reflectionSize, height: reflectionSize },
  Flow: {
    paint: flow,
    combine: combineCollection,
    score: flowScore,
    snapshot: renderFlow,
    width: flowWidth,
    height: flowHeight,
  },
  Kaleidoblot: {
    ...mirrors[0],
    combine: combineCollection,
    score: kaleidoblotScore,
    snapshot: renderKaleidoblot,
  },
  Entropy: {
    paint: entropy,
    combine: combineCollection,
    score: entropyScore,
    snapshot: renderEntropy,
    width: sheetWidth,
    height: sheetHeight,
  },
  SF12: { paint: plate, width: 1024 },
  Overtone: { paint: overtone, width: 1024 },
  Harmonium: { paint: harmonium, width: harmoniumSize, height: harmoniumSize },
  Substrate: { paint: substrate, width: paperWidth },
  Soundings: { paint: islandPrint },
  'The painted scroll': { paint: movingPaint },
  'Aestus Lagoon': { paint: lagoon, width: 1656 },
}

export function isDynamic(name) {
  return Object.hasOwn(paintings, name)
}

export function renderDynamic(context, name, reducedMotion) {
  if (!isDynamic(name)) throw Error('Unknown study ' + name)
  return paintings[name].paint(context, reducedMotion)
}

export function snapshotPainter(name, width, height) {
  return paintings[name].snapshot(width, height)
}

export function mountDynamic(root, name, reducedMotion, fail, quality, renderer) {
  const mount = name === 'Flow' ? mountFlowGL : name === 'Entropy' ? mountEntropyGL : brushes[name]
  if (renderer === 'webgl2' && mount) {
    const gpu = mount(root, reducedMotion, fail, quality === 'playback')
    if (gpu) return gpu
  }
  const url = new URL('./stray-signals-worker.js', import.meta.url)
  if (name === 'The painted scroll')
    return mountScroll(
      paperSurface(root, url, fail, quality === 'playback'),
      url,
      reducedMotion,
      fail,
    )
  // Without WebGL, every pixel of Kaleidoblot needs a chain of mirror
  // inversions in JS. Scale both the worker's grid and its output buffer.
  const painting =
    name === 'Kaleidoblot' && quality === 'playback' && !reducedMotion && touchDisplay()
      ? { ...paintings[name], width: 480, height: 360 }
      : paintings[name]
  if (
    quality === 'playback' &&
    painting.score &&
    !reducedMotion &&
    typeof Worker !== 'undefined' &&
    typeof ImageData !== 'undefined' &&
    typeof requestAnimationFrame === 'function' &&
    globalThis.navigator?.hardwareConcurrency >= 4
  ) {
    const work = parallel(root, painting, name, url, fail)
    if (work) return work
  }
  const surface = mountSurface(
    root,
    name,
    reducedMotion,
    fail,
    renderDynamic,
    url,
    painting.width,
    painting.height,
    painting.combine,
    quality === 'playback',
  )
  if (painting.photos) return withPhotos(surface, painting.photos, fail)
  return name === 'Soundings' ? soundings(surface, root, url, reducedMotion, fail) : surface
}

export { mountSurface, combinePictures } from './canvas.js'
