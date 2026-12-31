import { listen } from './listen.js'
import { memory } from '../print-melody.js'
export { memory } from '../print-melody.js'

export function planFor(name, pulses, span, binding, mode, phrases) {
  const score = pulses[0]?.score
  if (name === 'Harmonium' || !score || mode === 'eddies' || phrases) return listen(pulses, span)
  const plan = memory(score, span, binding)
  plan.hear(pulses)
  return plan
}
