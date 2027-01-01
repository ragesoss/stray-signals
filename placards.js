import { series } from './studies/series.js'
import { codeFor } from './code-credits.js'

// Dates identify the evidence linked here. A source date belongs to the
// upstream code, even when a print or an earlier sketch may predate it.
const source = (value, href) => Object.freeze({ value, kind: 'source', href })
export const gartDate = (day, revision) =>
  source(day, 'https://github.com/igr/gart/commit/' + revision)
const swirlDate = (day, revision) =>
  source(day, 'https://github.com/Protonk/swirl/commit/' + revision)
const repo = 'https://git.ediblemonad.dev/art-playground-love/'
const nairDate = (day, revision) => source(day, repo + 'commit/?id=' + revision)
const sketch = (path) => repo + 'tree/art/' + path + '?id=0b30f1d0e66e3019f94b929cf1a2f54d788e108f'

function card(
  title,
  artist,
  collection,
  href,
  date,
  description,
  response,
  code = codeFor(title, collection, href),
) {
  return Object.freeze({ title, artist, collection, href, date, description, response, code })
}

const nair = 'Akshay Nair'
const gallery = 'https://ediblemonad.dev/creative-coding/'
const entropyDate = nairDate('2026-12-22', '3922da767876b5d9e38457237b58d1b61b241a1e')
const earlyFlow = nairDate('2026-12-19', 'a5c9f30ed1ac5f5fa26de86c475356e7ada72e21')
const laterFlow = nairDate('2026-12-19', 'a175beb6d274749134285bafec6fe1c5c89452e1')
const substrate = 'https://www.jaredstarbell.com/algorithms/substrate/'

const groups = [
  card(
    'Gȧrt',
    'Igor Spasić',
    null,
    'https://github.com/igr/gart/tree/5ce5e32c4b71554bc7caf7dec7965dd1b4e0d7b5',
    gartDate('2022-01-25', '749d8ee57ec805c9646d20bb0de539840d294f3b'),
    'Spasić’s Kotlin toolkit doubles as a collection of prints. A repeated mark makes a hidden quantity visible. The spacing of bubbles records momentum, the size of a leaf gives the order of a harmonic, and dots of colour measure depth below a wave.',
    'The prints unfold in time. Each voice can change the rule that places the next marks.',
  ),
  card(
    'Swirl',
    'Protonk',
    null,
    'https://github.com/Protonk/swirl',
    swirlDate('2026-12-10', '89befe75ac4e23f4f804824131feeba711026e09'),
    'What does a traveller need to remember? Two numbers on a slip, or the road just taken and which way to turn, are enough to run these machines. Repeating a small local rule brings distant travellers back into step.',
    'The host can choose a set of pitches that preserves the rule. A note outside it can upset a meeting or a shared return.',
  ),
  card(
    'Entropy',
    nair,
    null,
    gallery + 'entropy',
    entropyDate,
    'Each point on the sheet gets a number. Following equal values reveals contours, like the lines of elevation on a map. Noise at several scales breaks the lines into fibres and flecks of ink.',
    'Each melody note bends the contours towards both edges. Higher notes start higher on the sheet. The player can give each print a chord. Shared notes then blend the prints. When the player also supplies the written tune, each variation reshapes the prints themselves.',
  ),
  card(
    'Flow',
    nair,
    null,
    gallery + 'flow',
    nairDate('2026-11-08', '90fd44e4f063b712ba6cd4e4f08cca43bb823a79'),
    'A grid of 192 × 108 arrows tells passing particles which way to accelerate. Each carries its previous velocity into the next cell, up to a speed limit. The lines on the page record those journeys.',
    'Bass releases particles, melody stirs vortices and drum hits can fork a trail. The currents mix as the patterns change. When the player supplies the written tune, each performance can move the sources of ink and redirect the current.',
  ),
  card(
    'Circles',
    nair,
    null,
    gallery + 'circles',
    nairDate('2026-11-17', '4eac50f0c5231072b37db1db0dabb58b5f814582'),
    'Nair explores what a circular boundary can do. Circles can pack together, cut across one another or enclose a mirror. In the mirror, the normal at every point on the wall runs straight through the centre.',
    'The selection here explores the mirror. Notes move the source and trace the paths of reflected light.',
  ),
]
// Pattern dates refer to the named print or sketch, as documented in
// studies/<series>/README.md. Each list follows the pattern menu order.
const revisions = {
  Harmongraph: [
    '96eed7f45f0d43d9d4832c7770608f8fb0d2badf',
    '821b90955c9b8720ce6054bb614d84bca313a19c',
    '5fc49798fa4d520985790e986a1f7f8716d1e628',
    'f11e2418e244a638301d7a532ef64cdabd97a56b',
    '6728613ff24d9b3e073fea99816ab99cc9bead4c',
    'd8729dcdb5b30dca114aeb2528b399aa7fe61507',
    'd8729dcdb5b30dca114aeb2528b399aa7fe61507',
    'd8729dcdb5b30dca114aeb2528b399aa7fe61507',
  ],
  Kaleidoblot: [
    '92872f1bf3c04bb1261a59757f6061c7bca52a44',
    'a9f17735f5269bf59a82cfbd648d12876f4f894e',
    '051fba7f8374f43dbced322208b7c767cb0a4f7d',
    '84f1426fbb6289022aa4e9796bc1550e81bbdb8a',
    '43de89657d07f1f60505bc5155ac2a881e11380e',
    '43de89657d07f1f60505bc5155ac2a881e11380e',
  ],
  Fractals: [
    'da907d5bf58dd8a98f1fd1f5b1fe8a2bf87d75a1',
    '1eaa18ffeca4b23963e956487dbba6ffad48f193',
    '6493d97083a16bdafe7af5888d6c994b70550947',
  ],
  Constraints: Array(8).fill('a320440aab82e00c3346aea22074cdbbb80cd863'),
  Systems: [
    '0a20def70606f0a3dac162e8ced0a57e1e48ff67',
    '8cedf9a352e944ab43f05f0674b220702e3bdc41',
    'c551ccb3f7bb4a0bb72c5b0f3841d37c1c327de8',
    '8cedf9a352e944ab43f05f0674b220702e3bdc41',
    'c551ccb3f7bb4a0bb72c5b0f3841d37c1c327de8',
    '8cedf9a352e944ab43f05f0674b220702e3bdc41',
    '76f507cb37750fdffe29e2df0434ccc98dad7e1d',
    '052d0c44e3e36a9d592a0466c689905d35f50144',
    '76f507cb37750fdffe29e2df0434ccc98dad7e1d',
    '76f507cb37750fdffe29e2df0434ccc98dad7e1d',
  ],
}
const seriesByName = new Map(series.map((entry) => [entry.name, entry]))
const printRevisions = {
  'Pale Circles': '5c3ab78491eea89c7580b723bf2a78b2c9a2c50e',
  Rugae: '5188fda9a4581463be9522f0e6c8a5484477888e',
  Awaking: 'bcc954430b49e12d2752d23ac033fac5d6da6d63',
  Orb2: 'd3c395b35c5765cec04e9e3875e45708257cfd2f',
  'Rects Over': 'fc297cea3b65068feb3d46195e4e6e5b6966a376',
  Autobiography: 'cbb365248e3ef5ae4c19046882873059ec42fc62',
}
const liciumDate = gartDate('2026-12-09', 'd90c5771387c60b98a08b30d7a6abab4ef570730')
function seriesDate(entry, index) {
  if (entry.photos) return Object.freeze({ kind: 'artwork', value: entry.date, href: entry.href })
  const date = entry.patternPlacards[entry.patterns[index]].date
  const revision = revisions[entry.name][index]
  return entry.name === 'Harmongraph' ? gartDate(date, revision) : nairDate(date, revision)
}
for (const entry of series) {
  const { name, artist, href, description, response } = entry
  if (entry.patterns) {
    const first = entry.patterns.findIndex((p) => entry.patternPlacards[p].date === entry.date)
    groups.push(card(name, artist, null, href, seriesDate(entry, first), description, response))
  } else if (name === 'Licium') {
    groups.push(
      card(
        name,
        artist,
        null,
        href,
        liciumDate,
        description,
        'One version lets notes disturb the sort. In the other, the threads hang straight until a wave carries the bends of the sort along them.',
      ),
    )
  }
}
const groupByName = new Map(groups.map((group) => [group.title, group]))

export function gartCard(title, href, date, description, response, code) {
  return card(title, 'Igor Spasić', 'Gȧrt', href, date, description, response, code)
}

const scrollSources = Object.freeze([
  ['Landscape', 'Lingdong Huang · {Shan, Shui}*', 'https://lingdong-.github.io/shan-shui-inf/'],
  ['Oil', 'Adam Hyland (Protonk) · Red Sky', 'https://protonk.github.io/redsky/'],
  ['Noise method', 'Processing and p5.js contributors', 'https://p5js.org/reference/p5/noise/'],
  ['Palettes', 'Blake Robert Mills · MetBrewer', 'https://github.com/BlakeRMills/MetBrewer'],
  ['Palettes', 'Blake Robert Mills · MoMAColors', 'https://github.com/BlakeRMills/MoMAColors'],
  ['Palettes', 'Jake Lawlor · PNWColors', 'https://github.com/jakelawlor/PNWColors'],
  ['Prints', 'Katsushika Hokusai · Lake Suwa', 'https://www.metmuseum.org/art/collection/search/56240'],
  ['Prints', 'Katsushika Hokusai · Yōrō Falls', 'https://www.metmuseum.org/art/collection/search/56146'],
  ['Prints', 'Katsushika Hokusai · Sadaie', 'https://www.metmuseum.org/art/collection/search/56157'],
  ['Prints', 'Utagawa Hiroshige · Yabase', 'https://www.metmuseum.org/art/collection/search/36534'],
  ['Musical adaptation', 'Stray Signals · Far afield', 'https://github.com/ragesoss/stray-signals/tree/main/walk'],
].map(([role, name, href]) => Object.freeze({ role, name, href })))

const pieces = {
  'The painted scroll': [
    source('2018-12-11', 'https://github.com/LingDong-/shan-shui-inf/commit/9f754d2b2e73495db7883d4d4055a7b0903b0454'),
    'Follow one ridge from the bare paper on the right. Lingdong Huang’s {Shan, Shui}* draws the mountains, trees and tiny boats from a seed. Colour reaches them a little later. In Adam Hyland’s Red Sky, a brush can lift wet oil and carry it to a neighbouring slope.',
    'Follow the broad brush down the paper and back up. Far afield listens for a new phrase to change the palette, or you can follow the harmony. Melody adds finer strokes in each stretch’s own colours. Bass pulls wet paint sideways.',
  ],
  SF12: [
    gartDate('2026-08-25', '73f777650a6930bb323d18dab44033744c76d272'),
    'A magnetic field in a bubble chamber bends a charged particle’s path. The sign of its charge sets the direction of the turn. As the particle loses momentum, the radius shrinks and the bubbles crowd into a spiral.',
    'Attacks mark collisions. New tracks branch from old ones, crossing and gradually replacing the fading exposure.',
  ],
  Overtone: [
    gartDate('2026-11-20', 'ace13522ccab0f615e99aa96eaf341525647d65b'),
    'Each leaf traces the full sweep of a vibrating string. The second string has two leaves at half scale, the third has three at a third, and so on through 45 strings. Together their edges carve curves out of the white space.',
    'The beat carries the sun around its orbit. Notes mix neighbouring modes of vibration and chords change the spacing and the refraction inside the disc.',
  ],
  'Aestus Lagoon': [
    gartDate('2026-12-18', 'f3f903db959c6b4c195d1ce6931a1e0146bbd9f9'),
    'A field of dots describes the sea. The colour and size of each dot depend on its depth below a smooth crest. A bright band of foam reveals the shape of a wave without an outline.',
    'Bass lifts successive ridges, chords tilt the water and melody throws up spray. Plucks skip along a crest and percussion sends ripples apart.',
  ],
  Glider: [
    swirlDate('2026-12-21', '7e6e72f28f0d091f2bb2e0ba7390c497e2979b6d'),
    'Two slips begin with 5 and 3 in opposite orders. Each replaces the smaller number with the sum. The calls go 8, 8, 13, 13. When the slips meet, both columns add to 21 and the same arrangement returns one Fibonacci step further on.',
    'A pitch outside the chosen set can turn one slip over at the meeting. A lone traveller leaves with 39 and 29. A later intervention can restore a pair.',
  ],
  'In Passing': [
    swirlDate('2026-12-21', 'b643d811b3b2c3142e5b856e3b0506a2de488257'),
    'Join every pair of points in groups of three through six. Seven pencils walk the resulting roads, alternating left and right turns. Each writes for one lap and erases for the next. After 60 moves all are home but only the pencil on the five-point figure is erasing. After 120 even the ink repeats.',
    'Notes light the ends of the pencils. A pitch outside the chosen set can shift one pencil in time and spoil the shared return.',
  ],
  Substrate: [
    Object.freeze({ value: '2003-06', kind: 'artwork', href: substrate }),
    'Straight cracks grow until they reach another crack or the edge of the sheet. A new crack can leave an older one at a right angle. Fine grains of pigment spread up to the next boundary, gradually dividing the page into city blocks.',
    'Each attack starts one line. Strong strikes can break through old seams, and after forty seconds a seam disappears, opening space for the next line.',
  ],
  'Light & Ink': [
    Object.freeze({ value: '2026-12-31', kind: 'artwork', href: 'https://github.com/ragesoss/stray-signals/tree/main/design/unison' }),
    'Three voices trace the opening chords of Mode Collapse. Their pitches draw an M and meet on the tonic. Read the same score backwards, with the gaps between notes setting the width of a curved pen, and an S unfolds from that dot.',
    'Bass travels along the low line, chords along the middle and melody and plucks along the high line. Each note borrows a colour from the key. Watch it cross from light on a screen to ink on paper.',
  ],
  Soundings: [
    source('2019-04-14', 'https://github.com/ragesoss/therubytrader/commit/1115cf5d52c6b97abdadfc1bd257fab5dc0f195f'),
    'In The Ruby Trader, the colour of a pixel helped decide where a town could stand. Ross wanted a new island for every game. Following Amit Patel’s polygonal map method, a Delaunay mesh joins scattered points. The sea floods in from the edges. Rain collects downhill until the streams become rivers. The island retraces its growth, then another takes its place.',
    'The beat sets the pace. Bass pushes the flood inland and drums hurry the runoff. Chords lift the ridges. As the print takes shape, melody notes follow rivers and plucks trace the shore.',
  ],
  Harmonium: [
    Object.freeze({ value: '2022-06-30', kind: 'artwork', href: 'https://jpalmer.dev/2022/07/harmonium/' }),
    'Circles, grids and waves meet on the page. Blending their directions gives each point two paths at right angles. A line follows one of them both ways until it meets earlier ink. New lines start beside it. Long strokes have the broadest middles and each end comes to a point.',
    'Bass draws a contour and melody pitch chooses where the next lines begin. Plucks find gaps. A drum turns the next group by a quarter turn. The opening melody shapes the curves and colours. Follow a band of ink as the next phrases open tight folds into wider sweeps. Fresh colours arrive along new lines. A returning pitch can draw an earlier group into shadow.',
  ],
  Reflections: [
    nairDate('2026-11-23', 'dfdad42106639c1f18f8bc0faecd56cc78732d8d'),
    'A point on the rim sends 2,000 rays across a circular mirror. Each reflects six times, leaving at the angle it arrived and losing light at each bounce. Neighbouring rays gather into bright curves called caustics. Every line drawn is straight.',
    'Bass pulls the light inward. Melody and chords steer it. A pluck lights a narrow fan selected by pitch. A drum sends a broad wave. Both keep travelling along the paths set at launch.',
  ],
}

const entropy = {
  Accretion: [
    1,
    'The left and right halves mirror one another. A sine wave twists the polar angle with height. Dividing by the cosine of that angle stretches the contours into long folds wherever the cosine approaches zero.',
    'Bass parts the two centres while a melody bends the seam between them. Chords change how tightly the folds turn.',
  ],
  Stains: [
    2,
    'Two families of wavy stripes cross like warp and weft. One sets the spacing of the lines, the other varies their shade. Small irregularities in both directions leave patches of darker ink.',
    'Melody bows the long threads and plucks send shorter kinks through them. Bass bends the threads crossing underneath.',
  ],
  Mitosis: [
    3,
    'A tangent wave varies with height across a field of concentric rings. Near each point where the tangent would run to infinity, neighbouring lines pull apart and the rings split into rows.',
    'Bass lifts the centre of the rings. Melody bends entire rows while plucks and drums make smaller divisions ripple along them.',
  ],
  Halo: [
    4,
    'Distance from a point sets up a family of rings. Adding the sine of the angle around that point pushes one side in and draws the other out, gathering the rings into nested arches.',
    'Bass lifts the point where the arches meet. Melody slides it sideways and a change of harmony stretches the arch above it.',
  ],
  Separation: [
    5,
    'A band between two concentric circles switches the direction of the grain. Inside the band, contours follow the horizontal coordinate. Outside they follow the vertical one. A common texture crosses both boundaries.',
    'Bass changes the radius and thickness of the band. Chords stretch it into an oval, melody draws out three lobes and plucks add seven smaller ones.',
  ],
  Butterfly: [
    6,
    'A mirrored pair of angular fields forms the wings. The reciprocal of a cosine turns the field faster and faster across each wing, folding lines back on themselves near the outer edges.',
    'Chords open the wings. Bass raises and lowers their hinges, and melody changes the spacing of the outer folds.',
  ],
  Bloom: [
    7,
    'Eight oscillations around a circle turn each ring into a flower. The ripples shrink towards the centre, so a layer can begin at a single point and unfold as it travels outwards.',
    'Chords blend five or eleven lobes into the eight. Melody twists the petals as bass waves travel through them. Reversing the current makes the centre a sink.',
  ],
  Friction: [
    8,
    'A disc, a cubic curve, an exponential curve and a parabola take turns setting the contours. The first boundary that encloses a point wins. Lines change direction abruptly where control passes from one curve to the next.',
    'Melody steers the disc while bass changes its radius. Chords bend the boundaries it passes across.',
  ],
  Echoes: [
    9,
    'At each point, take the smallest signed distance to the rim of any packed circle. Repeating that measurement in bands makes rings echo outwards. Two families of rings meet in a seam where their distances tie.',
    'Melody moves the centres in different directions. Chords let some circles grow at the expense of others. Watch the seams change neighbours.',
  ],
  Bubblegum: [
    10,
    'Multiplying two sine waves at right angles makes a regular grid. A cosine of the product of the two coordinates cuts across it in hyperbolas, stretching the cells into uneven pockets.',
    'Bass and chords change the spacing on different axes. Melody pushes the rows sideways and plucks tilt the grid.',
  ],
}
const flow = {
  Turbulence: [
    'p3',
    earlyFlow,
    'Two currents run tangent to circles. Distance from each centre sets the initial balance. A third point tips that balance by competing with the midpoint between the first two. The two turns pull against one another and open channels between the eddies.',
  ],
  Journey: [
    'p4',
    earlyFlow,
    'A slowly varying field of simplex noise guides ribbons of four widths. A ribbon stops short of an earlier path, so each journey leaves a little clear space for the eye to follow.',
  ],
  Prominence: [
    'p5',
    earlyFlow,
    'Shifting the coordinates samples a different part of the simplex noise field. A stronger push and twice the usual speed limit gather gold and vermilion strokes into sweeping streams.',
  ],
  Spill: [
    'p6',
    laterFlow,
    'Start by pointing towards the centre. Measure the angle to a second, offset point and multiply it by rapidly varying noise. Adding that turn to the first direction breaks a radial fall into a turbulent spill.',
  ],
  Spiral: [
    'p7',
    laterFlow,
    'The starting points lie on an Archimedean spiral, whose radius grows by the same amount each turn. Perlin noise bends the inward current. A pinhead left at each starting point records the original spiral.',
  ],
  Windblown: [
    'p8',
    nairDate('2026-12-20', '3b56402b9e92762207d3d6955dc976f65ed8bac2'),
    'Above the horizon, strokes skim the sun along its tangents and drift into the surrounding air. Below, the field allows only shallow angles. The same moving particles become horizontal strokes of water.',
  ],
  Echoes: [
    'p9',
    nairDate('2026-12-20', '692902e5fa4e431c17c71f6c0c8dfce75f42ea47'),
    'Each path has companions displaced along its local tangent. Their offsets grow in square steps, 1, 4, 9, 16 and so on. Where a path bends, its copies spread into a fan of fine threads.',
  ],
  Flōra: [
    'flora',
    nairDate('2026-11-09', 'f77243d1ce34dbf039967aeab2ab31aa152ee765'),
    'Vines and flowers grow from separate fields. The flower mirrors its currents across a central axis. Launching particles in different regions of that field separates stems, sepals and petals.',
  ],
}

function patternCard(group, title) {
  const entry = seriesByName.get(group.title)
  if (entry) {
    const pattern = entry.patternPlacards[title]
    const date = seriesDate(entry, entry.patterns.indexOf(title))
    return card(
      title,
      entry.artist,
      entry.name,
      pattern.href ?? pattern.source ?? entry.href,
      date,
      pattern.description,
      pattern.response ?? entry.response,
      codeFor(title, entry.name, pattern.source),
    )
  }
  if (group.title === 'Entropy') {
    const [number, description, response] = entropy[title]
    const date =
      number === 10
        ? nairDate('2026-12-22', '12ed1414d09000946b56b892003b66d0d4bde2ce')
        : entropyDate
    return card(
      title,
      nair,
      group.title,
      sketch('entropy/p' + number + '.glsl'),
      date,
      description,
      response ?? group.response,
    )
  }
  const [file, date, description] = flow[title]
  return card(
    title,
    nair,
    group.title,
    sketch('flow/' + file + '.fnl'),
    date,
    description,
    group.response,
  )
}

export function labelsFor(name, credit, patterns) {
  if (patterns) {
    const placard = groupByName.get(name)
    const entries = patterns.map((title) => [title, patternCard(placard, title)])
    return { placard, patternPlacards: Object.freeze(Object.fromEntries(entries)) }
  }
  if (credit.collection === 'Licium') {
    const { artist, href, description, response } = seriesByName.get(name)
    return { placard: card(name, artist, 'Licium', href, liciumDate, description, response) }
  }
  if (credit.collection === 'Gȧrt' && seriesByName.has(name)) {
    const { date, description, response } = seriesByName.get(name)
    return {
      placard: gartCard(
        name,
        credit.href,
        gartDate(date, printRevisions[name]),
        description,
        response,
      ),
    }
  }
  const [date, description, response] = pieces[name]
  const placard = card(
    name,
    groupByName.get(credit.collection)?.artist ?? credit.artist,
    credit.collection ?? null,
    credit.href,
    date,
    description,
    response,
  )
  if (name === 'The painted scroll')
    return { placard: Object.freeze({ ...placard, sources: scrollSources }) }
  return { placard }
}

// Derive membership and order from the public selection. The same title
// can belong to different collections, so every entry has a mount target.
export function collectionIndex(studies) {
  const index = new Map()
  for (const placard of groups) {
    const name = placard.title
    const pieces = []
    for (const info of studies) {
      if (info.placard === placard) {
        for (const pattern of info.patterns)
          pieces.push(
            Object.freeze({ study: info.name, pattern, placard: info.patternPlacards[pattern] }),
          )
      } else if (info.placard.collection === name) {
        pieces.push(Object.freeze({ study: info.name, placard: info.placard }))
      }
    }
    index.set(name, Object.freeze({ name, placard, pieces: Object.freeze(pieces) }))
  }
  return index
}
