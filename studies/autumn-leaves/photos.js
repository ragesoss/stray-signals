// Resolve from the page's module, even if the player keeps the drawing worker
// in a blob. Only an actual mount decodes the sixteen photographs.
import { combinePictures } from '../../canvas.js'
import { width, height } from './light.js'

async function decode(id, index, signal) {
  const file = String(index).padStart(2, '0') + '-' + id + '.webp'
  const embedded = import.meta.autumnPhotos
  let blob
  if (embedded) {
    const data = atob(embedded[file])
    const bytes = new Uint8Array(data.length)
    for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i)
    blob = new Blob([bytes], { type: 'image/webp' })
  } else {
    const url = new URL((import.meta.photoRoot ?? './photos/') + file, import.meta.url)
    const response = await fetch(url, { signal })
    if (!response.ok) throw Error('Missing photograph ' + url.href)
    blob = await response.blob()
  }
  const image = await createImageBitmap(blob, { colorSpaceConversion: 'none' })
  if (image.width !== width || image.height !== height) {
    image.close()
    throw Error('Unexpected photograph dimensions for ' + file)
  }
  return image
}

// Hold the first paint until every texture is available. A stopped or paused
// player still gets the complete print, and a seek replaces the pending phrase.
export function withPhotos(surface, photos, fail) {
  const controller = new AbortController()
  const { signal } = controller
  let pending,
    loaded = false
  const images = []
  function cancel() {
    controller.abort()
    pending = null
    for (const image of images) image?.close()
    images.length = 0
  }
  Promise.all(
    photos.map(async (id, i) => {
      const image = await decode(id, i, signal)
      if (signal.aborted) image.close()
      else images[i] = image
    }),
  )
    .then(() => {
      if (signal.aborted) return
      surface.prepare(images, images)
      images.length = 0
      loaded = true
      if (pending) surface.draw(pending)
      pending = null
    })
    .catch((error) => {
      if (signal.aborted) return
      cancel()
      fail(error)
    })
  return {
    ...surface,
    draw(frame) {
      if (loaded) surface.draw(frame)
      else pending = combinePictures(pending, frame)
    },
    dispose() {
      cancel()
      surface.dispose()
    },
  }
}
