// Autumn leaves composite, after Sage Ross. Sixteen photographs, one sheet.
import { knobs, performance, photos, patterns, ways } from './mix.js'
import { lightTable, width, height } from './light.js'

const name = (i) => `./photos/${String(i).padStart(2, '0')}-${photos[i]}.webp`

function paint(c, reduced = false) {
  const surface =
    typeof OffscreenCanvas === 'undefined'
      ? Object.assign(document.createElement('canvas'), { width, height })
      : new OffscreenCanvas(width, height)
  const table = lightTable(surface)
  const played = performance(reduced)
  let last, loaded, still, shown
  c.fillStyle = '#6b4a30'
  c.fillRect(0, 0, width, height)

  function show() {
    const mix = played.render(last.t, shown)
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
      shown = null
    }
    for (const p of pulses) if (p.t <= t) played.strike(p)
    // A setting or a pattern changed by hand takes a second to arrive.
    const aim = played.aim(t, values?.drift, values?.pattern, values?.tune)
    const near = shown ? 1 - Math.exp((last.t - t) / 0.5) : 1
    for (const k in shown ?? {}) if (typeof aim[k] === 'number') aim[k] = shown[k] + (aim[k] - shown[k]) * near
    shown = aim
    last = { t }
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
      'Each photograph wanders along a slow path of its own, and a note gives one a push. The patterns run from pure movement, where all sixteen stay equal, to a photograph for every note. The slider takes any of them further either way. In a long rest they all go home and the 2008 print comes back.',
    patternPlacards: {
      'Equal parts': { description: 'All sixteen keep their sixteenth throughout. Notes and chords only move them.' },
      Siblings: { description: 'Each note sends a photograph to a new place, angle and size. The same sixteen make a print nobody has seen.' },
      Sixteenths: { description: 'A note is a bloom of one photograph’s colour, out of focus. A chord tips the whole mix.' },
      Embers: { description: 'A note asks for a colour. At each point the photographs that have it speak louder.' },
      Focus: { description: 'All sixteen stay. A strong melody note brings one of them into focus where it falls.' },
      Ensemble: { description: 'Focus for the strong notes, and the louder the passage, the fewer photographs share the sheet.' },
      Surfacing: { description: 'Every note brings a photograph into focus. Bass has the trunks and limbs, melody the maples, pluck the small leaves.' },
    },
    // One slider for the whole picture, then one for each thing a pattern does.
    tuning: { dial: { key: 'photos', from: 'Abstract', to: 'Photos', initial: 0.5 }, knobs, presets: ways },
    patterns,
    width,
    height,
    paint,
  },
]
