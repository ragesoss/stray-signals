import { libraries } from '../upstream/palettes/colors.js'

const sources = {
  MetBrewer:
    'https://github.com/BlakeRMills/MetBrewer/tree/36eef961106cfe1ae86115df1f5c829989b8d04a',
  MoMAColors:
    'https://github.com/BlakeRMills/MoMAColors/tree/0cc37c9231d18c99063c14974c3f5ddecb8fb8c2',
  PNWColors:
    'https://github.com/jakelawlor/PNWColors/tree/f16a14fcb0a1f93741e1acec221ce6391d93f0fa',
}

// These positions are our choices. All indices refer to the original color
// list, except the four brush indices which refer to the author's short list.
const prints = {
  Hokusai2: {
    name: 'Lake Suwa',
    title: 'Lake Suwa in Shinano Province',
    object: 56240,
    wash: [2, 3, 0, 0, 1, 3, 5, 2, 4, 0, 5],
    brush: [1, 2, 3, 0],
  },
  Hokusai3: {
    name: 'Yōrō Falls',
    title: 'Yōrō Waterfall in Mino Province',
    object: 56146,
    wash: [3, 2, 3, 0, 1, 4, 5, 1, 5, 0, 4],
    brush: [3, 2, 1, 0],
  },
  Hokusai1: {
    name: 'Sadaie',
    title: 'Poem by Gon-Chūnagon Sadaie',
    object: 56157,
    wash: [3, 5, 5, 4, 2, 1, 0, 5, 6, 4, 0],
    brush: [3, 2, 0, 1],
  },
  Hiroshige: {
    name: 'Yabase',
    title: 'Sailing Boats Returning to Yabase, Lake Biwa',
    object: 36534,
    wash: [0, 6, 5, 4, 7, 8, 9, 2, 8, 3, 9],
    brush: [2, 3, 0, 1],
  },
}

const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
const byLight = (a, b) => luminance(a) - luminance(b)

// For the larger collections, keep the strongest contrast for line work.
// Reserve a contrasting hue for the small buildings against the hills.
function landscape(colors) {
  const sorted = colors.slice().sort(byLight)
  const tone = (value) => sorted[Math.round((sorted.length - 1) * value)]
  const slope = tone(0.6)
  const distance = (color) => color.reduce((sum, v, i) => sum + (v - slope[i]) ** 2, 0)
  const accent = sorted
    .slice(Math.floor(colors.length / 2))
    .sort((a, b) => distance(b) - distance(a))[0]
  return [
    tone(0.72),
    tone(0.45),
    tone(0.84),
    tone(1),
    slope,
    tone(0.24),
    tone(0),
    tone(0.42),
    tone(0.12),
    accent,
    tone(0),
  ]
}

function adapt(collection, key, [hex, ranks]) {
  const rgb = hex.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)))
  // All three R packages keep ranks 1–4 in their original display order.
  const four = rgb.filter((_, i) => ranks[i] <= 4)
  const print = prints[key]
  const [sky, water, far, foot, slope, summit, line, tree, leaf, detail, wood] = print
    ? print.wash.map((i) => rgb[i])
    : landscape(rgb)
  const sorted = four.slice().sort(byLight)
  const brush = print
    ? print.brush.map((i) => four[i])
    : [sorted[2], sorted[1], sorted[0], sorted[3]]
  const pnw = collection === 'PNWColors'
  return {
    collection,
    key,
    hex,
    brush,
    wash: { sky, water, far, foot, slope, summit, line, tree, leaf, detail, wood },
    author: pnw ? 'Jake Lawlor' : 'Blake Robert Mills',
    name: print?.name ?? key,
    source: sources[collection] + '#' + (pnw ? 'palettes' : key.toLowerCase()),
    title: print?.title,
    url: print && 'https://www.metmuseum.org/art/collection/search/' + print.object,
  }
}

export const palettes = Object.fromEntries(
  Object.entries(libraries).flatMap(([collection, table]) =>
    Object.entries(table).map(([key, data]) => [key, adapt(collection, key, data)]),
  ),
)

export const groups = {
  'MetBrewer · Ukiyo-e': Object.keys(prints),
  MoMAColors: Object.keys(libraries.MoMAColors),
  PNWColors: Object.keys(libraries.PNWColors),
  MetBrewer: Object.keys(libraries.MetBrewer).filter((key) => !prints[key]),
}

export const presets = {
  mixed: ['Hokusai2', 'Hokusai1', 'VanGogh', 'Sunset'],
  prints: ['Hokusai2', 'Hokusai3', 'Hokusai1', 'Hiroshige'],
  modern: ['VanGogh', 'OKeeffe', 'Klein', 'Picasso'],
  pnw: ['Shuksan', 'Cascades', 'Sunset', 'Bay'],
}
