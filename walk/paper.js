// A single still has the same resolution, inks and absence of transients
// in the gallery, the player and a downloaded sheet.
import {
  entropyScore,
  renderEntropy,
  patterns,
  rotation,
  sheetWidth,
  sheetHeight,
} from '../entropy.js'
import {
  flowScore,
  renderFlow,
  patterns as winds,
  rotation as order,
  flowWidth,
  flowHeight,
} from '../flow.js'
import {
  studies as mirrors,
  kaleidoblotScore,
  renderKaleidoblot,
} from '../studies/kaleidoblot/index.js'

const [kaleido] = mirrors
export const papers = {
  Kaleidoblot: {
    patterns: kaleido.patterns,
    rotation: kaleido.rotation,
    width: kaleido.width,
    height: kaleido.height,
    score: kaleidoblotScore,
    paint: renderKaleidoblot,
  },
  Entropy: {
    patterns,
    rotation,
    width: sheetWidth,
    height: sheetHeight,
    score: entropyScore,
    paint: renderEntropy,
  },
  Flow: {
    patterns: winds,
    rotation: order,
    width: flowWidth,
    height: flowHeight,
    score: flowScore,
    paint: renderFlow,
  },
}

export function printStill(name, context) {
  const { width, height, rotation, score, paint } = papers[name]
  const image = context.createImageData(width, height)
  const pixels = new Uint32Array(image.data.buffer)
  const painter = paint()
  const states = new Map(
    rotation.map((pattern) => [
      pattern,
      score(true)({ t: 0, reset: true, pulses: [], values: { pattern } }),
    ]),
  )
  return (pattern, variation, phrases, { movingCenter, zoom } = {}) => {
    painter({ ...states.get(pattern), variation, phrases, movingCenter, zoom }, pixels, true)
    return image
  }
}
