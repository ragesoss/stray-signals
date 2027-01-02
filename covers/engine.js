// Load only inside Unravel's worker. The pinned release owns the SIMD
// kernel, the layout of the weights and the two editable convolutions.
import { renderer } from './spindle/render.mjs'

async function read(name, expected) {
  const r = await fetch(new URL('./spindle/' + name, import.meta.url))
  if (!r.ok) throw Error('Could not load Spindle ' + name)
  const bytes = await r.arrayBuffer()
  if (expected) {
    if (!crypto.subtle) throw Error('Spindle needs HTTPS or localhost to verify the model')
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    if (Array.from(digest, (v) => v.toString(16).padStart(2, '0')).join('') !== expected)
      throw Error('Wrong Spindle file: ' + name)
  }
  return bytes
}

const text = (bytes) => new TextDecoder().decode(bytes)
export async function engine() {
  const pins = new Map(
    text(await read('inputs.sha256'))
      .trim()
      .split('\n')
      .map((line) => {
        const [hash, file] = line.split('  ')
        return [file, hash]
      }),
  )
  const names = ['model.json', 'profiles.json', 'bends.json', 'conv.wasm', 'weights.bin']
  const [model, profiles, bends, wasm, binary] = await Promise.all(
    names.map((name) => {
      if (!/^[a-f0-9]{64}$/.test(pins.get(name)))
        throw Error('Missing Spindle checksum for ' + name)
      return read(name, pins.get(name))
    }),
  )
  const spec = JSON.parse(text(model))
  if (
    spec.id !== 'spindle-v1-spindle-01-8000000' ||
    ['conv.wasm', 'weights.bin'].some((name) => spec.hashes[name] !== pins.get(name))
  )
    throw Error('Mismatched Spindle release')
  const draw = await renderer(wasm, binary, spec)
  return {
    profiles: JSON.parse(text(profiles)),
    gains: JSON.parse(text(bends)),
    draw(z, { shape = 0, ink = 0 } = {}) {
      const rgb = draw(z, shape, ink)
      const out = new Uint8ClampedArray(256 * 256 * 4)
      for (let i = 0, k = 0; i < rgb.length; ) {
        out[k++] = rgb[i++]
        out[k++] = rgb[i++]
        out[k++] = rgb[i++]
        out[k++] = 255
      }
      return out
    },
  }
}
