// Autumn leaves composite, after Sage Ross. Sixteen photographs, one sheet.
import { knobs, performance, photos, patterns, ways } from './mix.js'
import { lightTable, width, height } from './light.js'

function paint(c, reduced = false) {
  const played = performance(reduced)
  let last, still, shown, surface, table

  function draw({ t, reset, pulses = [], values }, details) {
    if (reset || last == null || t < last) {
      played.reset()
      still = false
      shown = null
    }
    for (const p of pulses) if (p.t <= t) played.strike(p)
    const pattern = values?.pattern
    const aim = played.aim(t, values?.drift, pattern, values?.tune, details)
    // The host drives explicit blends directly. Ease adjustments made by hand.
    if (shown && last < t && !pattern?.from && !details?.blend) {
      const near = 1 - Math.exp((last - t) / 0.5)
      for (const k in shown)
        if (typeof aim[k] === 'number') aim[k] = shown[k] + (aim[k] - shown[k]) * near
    }
    shown = aim
    last = t
    const mix = played.render(t, shown)
    if (!(still && mix.resting)) {
      table.expose(mix)
      c.drawImage(surface, 0, 0)
      still = mix.resting
    }
    return mix.name
  }

  draw.prepare = (images) => {
    surface =
      typeof OffscreenCanvas === 'undefined'
        ? Object.assign(document.createElement('canvas'), { width, height })
        : new OffscreenCanvas(width, height)
    table = lightTable(surface)
    images.forEach((image, i) => table.add(i, image))
    table.finish()
  }
  draw.dispose = () => table?.dispose()
  return draw
}

function settings(rows) {
  for (const row of Object.values(rows)) Object.freeze(row)
  return Object.freeze(rows)
}

const composite = 'https://www.flickr.com/photos/ragesoss/3124651478'
export const studies = [
  {
    name: 'Autumn leaves composite',
    artist: 'Sage Ross',
    href: composite,
    source: 'https://www.flickr.com/photos/ragesoss/albums/72157603050156971',
    code: '16 photographs',
    license: 'CC-BY-SA-2.0',
    date: '2008-12-20',
    description:
      'On 8 December 2008, Sage Ross arranged sixteen photographs as a pile of prints in Picasa. On 20 December the same sixteen filled a single 10 × 8 frame in Multiple Exposure. The Picasa.ini files record ten crops, six automatic lighting adjustments and one reduction in saturation. Averaged in equal parts, the leaves disappear and their colour remains.',
    response:
      'Each photograph wanders along a slow path of its own, and a note gives one a push. The patterns run from pure movement, where all sixteen stay equal, to a photograph for every note. In a long rest they all go home and the 2008 print comes back.',
    patternPlacards: {
      'Equal parts': {
        description:
          'All sixteen keep their sixteenth throughout. Notes and chords only move them.',
      },
      Siblings: {
        description:
          'Each note sends a photograph to a new place, angle and size. The same sixteen make a print nobody has seen.',
      },
      Sixteenths: {
        description:
          'A note is a bloom of one photograph’s colour, out of focus. A chord tips the whole mix.',
      },
      Embers: {
        description:
          'A note asks for a colour. At each point the photographs that have it speak louder.',
      },
      Focus: {
        description:
          'All sixteen stay. A strong melody note brings one of them into focus where it falls.',
      },
      Ensemble: {
        description:
          'Focus for the strong notes, and the louder the passage, the fewer photographs share the sheet.',
      },
      Surfacing: {
        description:
          'Every note brings a photograph into focus. Bass has the trunks and limbs, melody the maples, pluck the small leaves.',
      },
    },
    // One slider for the whole picture, then one for each thing a pattern does.
    inputs: Object.freeze(['bass', 'melody', 'chord', 'pluck', 'drum']),
    photos: Object.freeze(photos),
    tuning: Object.freeze({
      dial: Object.freeze({ key: 'photos', from: 'Abstract', to: 'Photos', initial: 0.5 }),
      knobs: settings(knobs),
      presets: settings(ways),
    }),
    patterns,
    width,
    height,
    paint,
  },
]
