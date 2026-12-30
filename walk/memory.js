import { listen } from './listen.js'
import { memory } from '../entropy-melody.js'
export { memory } from '../entropy-melody.js'

export function planFor(name, pulses, span, binding) {
  const score = pulses[0]?.score
  if (name !== 'Entropy' || !score) return listen(pulses, span)
  const plan = memory(score, span, binding)
  plan.hear(pulses)
  return plan
}
