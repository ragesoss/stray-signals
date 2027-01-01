import * as ort from './runtime/ort.wasm.min.mjs'

ort.env.wasm.numThreads = 1
ort.env.wasm.wasmPaths = new URL('./runtime/', import.meta.url).href

async function resource(name) {
  const r = await fetch(new URL(name, import.meta.url))
  if (!r.ok) throw Error('Could not load ' + name)
  return r
}
const tensor = (data, shape) => new ort.Tensor('float32', data, shape)
function free(obj) {
  if (obj) for (const v of Object.values(obj)) v.dispose()
}

function kernel(shape, half) {
  const [rows, cols] = shape
  const data = new Float32Array(half.length)
  const base = Float32Array.from(half, (x) => {
    const exponent = (x >> 10) & 31
    return (
      (x & 32768 ? -1 : 1) *
      ((x & 1023) + (exponent ? 1024 : 0)) *
      2 ** (Math.max(1, exponent) - 25)
    )
  })
  const rms = Math.sqrt(base.reduce((s, v) => s + v * v, 0) / base.length)
  const power = new Float32Array(rows * cols)
  // The demodulator multiplies the squared styles by [input, output].
  // Every modified connection contributes its new power, even at 6x.
  function update(change) {
    data.set(base)
    change?.(data, rms, base)
    if (rows === 3) return
    let i = 0
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        let ss = 0
        for (let j = 0; j < 9; j++, i++) ss += data[i] * data[i]
        power[col * rows + row] = ss
      }
  }
  return { values: tensor(data, shape), power: tensor(power, [cols, rows]), update }
}

export async function engine() {
  const shapes = await (await resource('kernels.json')).json()
  const options = { executionProviders: ['wasm'], enableCpuMemArena: true }
  const [field, ink, bytes] = await Promise.all([
    ...['field.onnx', 'ink.onnx'].map(async (file) =>
      ort.InferenceSession.create(await (await resource(file)).arrayBuffer(), options),
    ),
    resource('brushes.bin').then((r) => r.arrayBuffer()),
  ])
  const kernels = {},
    head = {},
    tail = {}
  let offset = 0,
    cache
  for (const [key, shape] of Object.entries(shapes)) {
    const n = shape.reduce((a, b) => a * b, 1)
    const k = kernel(shape, new Uint16Array(bytes, offset, n))
    offset += n * 2
    const inputs = field.inputNames.includes(key) ? head : tail
    const layer = key.slice(1)
    kernels[layer] = k
    inputs[key] = k.values
    if (layer !== 'rgb') inputs['p' + layer] = k.power
  }
  if (offset !== bytes.byteLength) throw Error('Invalid kernel pack')
  return async function draw(z, changes = {}, reuse = false) {
    if (!reuse || !cache) {
      for (const r of [8, 32, 128]) kernels[r].update(changes[r])
      free(cache)
      const point = tensor(z, [1, 512])
      cache = await field.run({ ...head, z: point })
      point.dispose()
    }
    for (const r of [256, 'rgb']) kernels[r].update(changes[r])
    const { rgb } = await ink.run({ ...tail, ...cache })
    const pixels = new Uint8ClampedArray(65536 * 4)
    for (let i = 0; i < 65536; i++) {
      for (let c = 0; c < 3; c++) {
        const x = rgb.data[65536 * c + i]
        if (!Number.isFinite(x)) throw Error('Invalid colour')
        pixels[4 * i + c] = Math.floor(x * 127.5 + 128)
      }
      pixels[4 * i + 3] = 255
    }
    rgb.dispose()
    return pixels
  }
}
