// Packed opaque pixels. Draw all the grains into one buffer so the
// browser only has to upload the finished sheet once per frame.
export function packed(hex) {
  const rgb = parseInt(hex.slice(1), 16)
  return new Uint32Array(Uint8Array.of(rgb >> 16, rgb >> 8, rgb, 255).buffer)[0]
}

export function mix(a, b, t) {
  const r = 256 - t
  return (
    ((((a & 0xff00ff) * r + (b & 0xff00ff) * t) & 0xff00ff00) >>> 8) |
    ((((a >>> 8) & 0xff00ff) * r + ((b >>> 8) & 0xff00ff) * t) & 0xff00ff00)
  )
}
