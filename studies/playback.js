// The player, embedded host and comparison room use the same brushes.
import { mountFractalsGL } from './fractals/gl.js'
import { mountKaleidoblotGL } from './kaleidoblot/gl.js'
import { mountCirclesGL } from './pale-circles/gl.js'
import { mountOrbGL } from './orb2/gl.js'
export const brushes = {
  Fractals: mountFractalsGL,
  Kaleidoblot: mountKaleidoblotGL,
  'Pale Circles': mountCirclesGL,
  Orb2: mountOrbGL,
}
