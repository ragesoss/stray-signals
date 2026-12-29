import { studies as harmongraph } from './harmongraph/index.js'
import { studies as licium } from './licium/index.js'
import { studies as constraints } from './constraints/index.js'
import { studies as kaleidoblot } from './kaleidoblot/index.js'
import { studies as fractals } from './fractals/index.js'
import { studies as systems } from './systems/index.js'
import { studies as paleCircles } from './pale-circles/index.js'
import { studies as rugae } from './rugae/index.js'
import { studies as awaking } from './awaking/index.js'
import { studies as orb2 } from './orb2/index.js'
import { studies as rectsOver } from './rects-over/index.js'
import { studies as autobiography } from './autobiography/index.js'
import { studies as autumnLeaves } from './autumn-leaves/index.js'

export const gartPrints = [
  ...paleCircles,
  ...rugae,
  ...awaking,
  ...orb2,
  ...rectsOver,
  ...autobiography,
]

export const sets = new Map([
  ['Harmongraph', harmongraph],
  ['Licium', licium],
  ['Constraints', constraints],
  ['Kaleidoblot', kaleidoblot],
  ['Fractals', fractals],
  ['Systems', systems],
  ['Gȧrt', gartPrints],
  // In the study room only. The browser kit has no way to carry photographs yet.
  ['Autumn leaves', autumnLeaves],
])

// The public player selects the eight Harmongraph drawings through pattern.
// The study room also includes a shortcut for each print.
export const series = [
  harmongraph[0],
  ...licium,
  ...constraints,
  ...kaleidoblot,
  ...fractals,
  ...systems,
  ...gartPrints,
]
