// The local gallery includes studies still in development.
import { original, prints } from './gart.js'
import { isDynamic } from './surface.js'
import { gartCard, gartDate } from './placards.js'
import { codeCredit } from './code-credits.js'
import files from './preview-files.js'
import { placardFor, studies, studyInfo } from './stray-signals.js'
export { mountPrint as mountGallery } from './gart.js'

export const catalogue = [
  'Glider',
  'In Passing',
  ...Object.keys(prints),
  ...studies.filter((name) => !Object.hasOwn(prints, name) && isDynamic(name)),
]
export const galleryControls = Object.fromEntries(
  studies.filter((name) => studyInfo(name).control).map((name) => [name, studyInfo(name).control]),
)

// Credit and renderer are independent. The two Swirl studies
// resize with their host, while the other studies use a fixed sheet.
export function onPaper(name) {
  return Object.hasOwn(prints, name) || isDynamic(name)
}

export function reference(name) {
  const published = studyInfo(name)
  if (published) return published.credit
  if (Object.hasOwn(prints, name)) return { artist: 'Igor Spasić · Gȧrt', href: original(name) }
  return null
}

// These prints can be tried in the gallery but have no mount in the kit.
const previews = {
  TapesB: [
    gartDate('2025-09-23', 'fdb6328264057b48f4426b3d47625fcb0874b9fe'),
    'Two loops visit seven and eight points in a shuffled order. Each turn folds a wide strip of tape. Thousands of short scratches stop at the edges of each fold, leaving a different grain where layers overlap.',
    'Bass catches the pale tape and melody picks out the rust-coloured tape.',
  ],
  Flight: [
    gartDate('2026-04-04', '777e2bf672070133be5208edfe4a037dad2dfab8'),
    'A grid of offset tiles and hairline scratches wraps around a point. Angle chooses the column and the logarithm of distance chooses the row. Equal steps through the grid become ever wider rings.',
    'Bass lights the inner ring and melody lights a wider circle.',
  ],
  Butterfly: [
    gartDate('2026-06-25', 'fb824cc798bd9a4e1018493a2f89d33c829040ae'),
    'Divide the page into cells by assigning each point to its nearest seed. These Voronoi cells become scales. A dark pupil sits inside each scale. Waves of colour pass across whole groups of cells.',
    'The two voices pick out the eyespots and the wings separately.',
  ],
  'Rects Over': [
    gartDate('2024-05-28', 'fc297cea3b65068feb3d46195e4e6e5b6966a376'),
    'A grid of fourteen rows and fourteen columns holds irregular squares. Each corner shifts independently. Drawing the shapes in shuffled order and clipping neighbours to each outline reveals the intersections.',
    'Low and high notes brighten opposite sides of the field.',
  ],
  Fractions: [
    gartDate('2026-11-29', '66ac0492920ff44bdf3d3ba8ddb3460f30ca2efc'),
    'Put a circle at each reduced fraction p/q with diameter 1/q². These Ford circles can touch but their interiors never overlap. A second row reflects the small circles across the sheet.',
    'Bass contracts the two largest circles. Melody opens gaps between the smaller ones.',
  ],
  'SF11 A': [
    gartDate('2026-07-05', '57e646753a6e11351615cd2ac391ecc0315b5e3c'),
    'Rings of narrow rays share a single origin. Each ray samples a smoothly varying field at its tip. Nearby tips take similar colours, forming patches across the spokes.',
    'The sign of the field splits the rays into two groups that catch the light independently.',
  ],
}
export function galleryPlacard(name, pattern) {
  if (Object.hasOwn(previews, name))
    return gartCard(name, original(name), ...previews[name], codeCredit(files[name], true))
  return placardFor(name, pattern) ?? placardFor(name)
}
