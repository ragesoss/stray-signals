// Hold the musical inputs and time fixed while comparing identical sheets.
export function check(cases, initial, mount, scoreFor, render, tolerance) {
  const find = (id) => document.getElementById(id)
  const pick = find('pick'),
    run = find('run'),
    status = find('status')
  for (const label of cases.keys()) pick.add(new Option(label, label))
  pick.value = initial
  const split = find('split')
  const figure = document.querySelector('figure')
  split.oninput = () => figure.style.setProperty('--split', split.value + '%')
  function place(event) {
    const box = figure.getBoundingClientRect()
    split.value = ((event.clientX - box.left) / box.width) * 100
    split.oninput()
  }
  figure.onpointerdown = (event) => {
    figure.setPointerCapture(event.pointerId)
    place(event)
  }
  figure.onpointermove = (event) => {
    if (figure.hasPointerCapture(event.pointerId)) place(event)
  }
  // Compare the two painters directly, without workers or frame coalescing.
  const view = mount(find('gpu'), false, (error) => {
    throw error
  })
  const canvas = find('cpu')
  const ctx = canvas.getContext('2d')
  const { width, height } = canvas
  const image = ctx.createImageData(width, height)
  const rgb = new Uint32Array(image.data.buffer)
  const output = new Uint8Array(image.data.length)
  const score = scoreFor(),
    paint = render()
  const gl = view?.canvas.getContext('webgl2')
  const hit = (name, t, pitch) => ({ name, t, pitch, amount: 0.9, duration: 0.65 })
  const notes = [
    hit('chord', 0.1, 0),
    hit('chord', 0.1, 700),
    hit('melody', 0.3, 900),
    hit('bass', 1.73, -700),
    hit('pluck', 1.94, 400),
    hit('drum', 1.98, 500),
    hit('melody', 2.07, 1300),
  ]

  function compare(label) {
    const values = { pattern: cases.get(label) }
    const first = { t: 0, pulses: [], values, reset: true }
    const phrase = { t: 2.3, pulses: notes, values, reset: false }
    view.draw(first)
    score(first)
    const state = score(phrase)
    const details = {}
    const title = paint(state, rgb, false, details)
    ctx.putImageData(image, 0, 0)
    view.draw(phrase)
    const blend = details.blend ?? [{ pattern: title, weight: 1 }]
    if (
      view.canvas.dataset.pattern !== title ||
      JSON.stringify(blend) !== JSON.stringify(view.display.blend)
    )
      throw Error(label + ' has a different blend or title')
    // The test reads back a frame synchronously. Playback never does this.
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, output)
    if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL error in ' + label)
    let total = 0,
      changed = 0
    for (let y = 0; y < height; y++) {
      let i = y * width * 4,
        j = (height - 1 - y) * width * 4
      for (let x = 0; x < width; x++, i += 4, j += 4) {
        let peak = 0
        for (let c = 0; c < 3; c++) {
          const d = Math.abs(image.data[i + c] - output[j + c])
          total += d
          peak = Math.max(peak, d)
        }
        if (peak > 8) changed++
      }
    }
    const mean = total / (width * height * 3)
    const percent = (100 * changed) / (width * height)
    find('result').textContent =
      'Mean absolute difference ' +
      mean.toFixed(4) +
      ' / 255 per channel · ' +
      percent.toFixed(3) +
      '% of pixels differ by over 8 in any channel'
    return { mean, percent }
  }

  if (!gl) {
    view?.dispose()
    status.textContent = 'WebGL 2 unavailable. Playback will use Canvas.'
    document.querySelector('figure').hidden = true
    run.disabled = pick.disabled = split.disabled = true
  } else {
    pick.onchange = () => compare(pick.value)
    pick.onchange()
    run.onclick = async () => {
      const saved = pick.value
      pick.disabled = run.disabled = true
      let max = 0,
        n = 0
      try {
        for (const label of cases.keys()) {
          pick.value = label
          const { mean, percent } = compare(label)
          const [limit, area] = typeof tolerance === 'function' ? tolerance(label) : [tolerance, 1]
          if (mean > limit || percent > area)
            throw Error('Check ' + label + ' for visible differences')
          max = Math.max(max, mean)
          status.textContent = 'Checked ' + ++n + ' of ' + cases.size
          await new Promise(requestAnimationFrame)
        }
        status.textContent =
          n + ' passed. Largest mean channel difference ' + max.toFixed(4) + ' / 255.'
      } catch (error) {
        status.textContent = error.message
        throw error
      } finally {
        pick.disabled = run.disabled = false
        pick.value = saved
        compare(saved)
      }
    }
  }
}
