import { envelope } from './timing.js'

const { sin, cos, PI } = Math
const colors = ['110,236,211', '255,152,96']

function ribbon(x, q, t, side) {
  const a = x * 7 + t * 0.25 + side * 0.8
  const wave = sin(a + q * 1.35 + 0.45 * sin(2 * a - t * 0.33))
  return [x, 0.5 + (side ? -1 : 1) * (0.21 * wave + q * 0.072 + 0.043 * cos(11 * x - t * 0.4))]
}

function orbit(x, q, t, side) {
  const a = x * 2 * PI + q * 0.55 + t * 0.12
  const r = 1 + 0.17 * sin(a * 3 + q * 2 + t * 0.3)
  return [
    0.5 + 0.3 * r * cos(a) + 0.04 * q,
    0.5 + (side ? -1 : 1) * (0.24 * r * sin(a + q * 0.86) + 0.12 * cos(a)),
  ]
}

function drawVoice(ctx, curve, w, h, time, side, power) {
  const color = colors[side]
  const scale = Math.min(w, h * 2)
  ctx.lineWidth = 0.8
  for (let i = -30; i <= 30; i++) {
    const q = i / 30
    ctx.strokeStyle =
      'rgba(' + color + ',' + (0.08 + 0.36 * (1 - Math.abs(q)) ** 2 + power * 0.13) + ')'
    ctx.beginPath()
    for (let j = 0; j <= 260; j++) {
      const [x, y] = curve(j / 260, q, time, side)
      ctx.lineTo(x * w, y * h)
    }
    ctx.stroke()
  }
  const pos = (side ? 0.69 : 0.31) + 0.14 * sin(time * 0.45 + side)
  const [u, v] = curve(pos, 0, time, side)
  const x = u * w,
    y = v * h
  const radius = scale * (0.075 + power * 0.1)
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius)
  for (const [p, alpha] of [
    [0, 1],
    [0.09, 0.65],
    [0.3, 0.17],
    [1, 0],
  ]) {
    glow.addColorStop(p, 'rgba(' + color + ',' + alpha + ')')
  }
  ctx.fillStyle = glow
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.arc(x, y, 3 + scale * (0.003 + power * 0.008), 0, 2 * PI)
  ctx.fill()
}

export function study(id) {
  const curve = id === 'Tidal' ? ribbon : orbit
  return {
    api: 0,
    id,
    controls: ['flare', 'reply'].map((name) => ({ name, type: 'pulse' })),
    mount(root, { reducedMotion = false } = {}) {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw Error('Canvas unavailable')
      root.append(canvas)
      const levels = [envelope(), envelope()]
      let w, h
      return {
        canvas,
        resize(width, height, ratio) {
          w = width
          h = height
          const d = Math.min(2, ratio)
          canvas.width = w * d
          canvas.height = h * d
          ctx.scale(d, d)
        },
        draw(picture) {
          ctx.clearRect(0, 0, w, h)
          ctx.globalCompositeOperation = 'lighter'
          levels.forEach((level, i) =>
            drawVoice(
              ctx,
              curve,
              w,
              h,
              reducedMotion ? 0 : picture.t,
              i,
              level(picture, i ? 'reply' : 'flare'),
            ),
          )
        },
        dispose() {
          canvas.remove()
        },
      }
    },
  }
}
