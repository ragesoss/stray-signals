// Autumn leaves composite, after Sage Ross. Sixteen photographs, one sheet.
import { performance, photos, patterns } from './mix.js'
import { lightTable, width, height } from './light.js'

const name = (i) => `./photos/${String(i).padStart(2, '0')}-${photos[i]}.webp`

function paint(c, reduced = false) {
  const surface =
    typeof OffscreenCanvas === 'undefined'
      ? Object.assign(document.createElement('canvas'), { width, height })
      : new OffscreenCanvas(width, height)
  const table = lightTable(surface)
  const played = performance(reduced)
  let last, loaded, still
  c.fillStyle = '#6b4a30'
  c.fillRect(0, 0, width, height)

  function show() {
    const mix = played.mix(last.t, last.values?.drift ?? 1, last.values?.pattern)
    if (loaded && !(still && mix.resting)) {
      table.expose(mix)
      c.drawImage(surface, 0, 0)
      still = mix.resting
    }
    return mix.name
  }
  function draw({ t, reset, pulses = [], values }) {
    if (reset || !last || t < last.t) {
      played.reset()
      still = false
    }
    for (const p of pulses) if (p.t <= t) played.strike(p)
    last = { t, values }
    return show()
  }
  draw.ready = Promise.all(
    photos.map(async (_, i) => {
      const response = await fetch(new URL(name(i), import.meta.url))
      if (!response.ok) throw Error('Missing photograph ' + name(i))
      table.add(i, await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' }))
    }),
  ).then(() => {
    table.finish()
    loaded = true
    if (last) show()
  })
  return draw
}

const composite = 'https://www.flickr.com/photos/ragesoss/3124651478'
export const studies = [
  {
    name: 'Autumn leaves composite',
    artist: 'Sage Ross',
    href: composite,
    source: 'https://www.flickr.com/photos/ragesoss/albums/72157603050156971',
    code: '16 photographs and an average',
    license: 'CC-BY-SA-2.0',
    date: '2008-12-20',
    description:
      'Sixteen photographs of autumn leaves share one sheet. Each gives a sixteenth of the light at every point. The leaves disappear into the average and leave their colour behind.',
    response:
      'Each photograph wanders along a slow path of its own. A note gives one a push, and a strong melody note brings it into focus for a moment. Chords change how the photographs bend and turn. As the music swells the mix narrows, and only at its height does one photograph stand alone. In a long rest they all go home and the 2008 print comes back.',
    patternPlacards: {
      Ensemble: { description: 'Everything at once. The louder the passage, the fewer photographs share the sheet.' },
      'Equal parts': { description: 'All sixteen keep their sixteenth throughout. Notes and chords only move them.' },
      Focus: { description: 'All sixteen stay. A strong melody note brings one of them into focus where it falls.' },
    },
    patterns,
    width,
    height,
    paint,
  },
]
