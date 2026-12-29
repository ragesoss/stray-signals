// Local development preview. The release has a separate three-study entry point.
import { mountPrint, original, prints } from './gart.js'
import { installSwitcher } from './stray-signals.js'
export { chamberPulses } from './stray-signals.js'

export function installStage() {
  const stage = document.getElementById('stagebody')
  const selected = new URLSearchParams(location.search).get('study')
  const names = ['Tidal', 'Epicycle', ...Object.keys(prints)]
  return installSwitcher(
    stage,
    selected,
    names,
    (name) => (Object.hasOwn(prints, name) ? original(name) : null),
    mountPrint,
  ).frame
}
