import { pathFor } from './glyph.js'
import { generator } from '../evolution.js'

export function sculpture(el, still) {
  const c = el.getContext('2d')
  const size = 1300
  el.width = el.height = size
  const surface = document.createElement('canvas')
  surface.width = surface.height = size
  const s = surface.getContext('2d')
  const rand = generator(817)
  const r = () => rand(100000) / 100000
  const noise = () => r() + r() + r() - 2 + r()
  const path = new Path2D(pathFor())
  s.translate(650, 650)
  function dot(ctx, x, y, radius, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  // Pointillist nebula. A dense field near the figure fades to individual particles.
  for (let i = 0; i < 11500; i++) {
    const theta = r() * Math.PI * 2,
      distance = 180 + 460 * r()
    const x = Math.cos(theta) * distance,
      y = Math.sin(theta) * distance
    s.globalAlpha = (1 - distance / 650) * (0.3 + 0.7 * r())
    dot(s, x, y, 0.4 + r() ** 4 * 2.7, '#ff3481')
  }
  s.globalAlpha = 1
  for (let i = 0; i < 4; i++) {
    s.beginPath()
    s.setLineDash(i % 2 ? [1.5, 9] : [])
    s.ellipse(0, 0, 530 + i * 9, 210 + i * 6, -0.51 + i * 0.024, 0, Math.PI * 2)
    s.strokeStyle = ['#ff409442', '#ff6cb372', '#ff46821a', '#ff468220'][i]
    s.lineWidth = i % 2 ? 2 : 1
    s.stroke()
  }
  s.setLineDash([])
  s.save()
  s.scale(3.16, 3.16)
  s.translate(-200, -200)
  // Cast a deep pink edge behind the top face, then shade its dot matrix.
  s.globalCompositeOperation = 'lighter'
  for (const [blur, width, alpha] of [
    [80, 17, 0.5],
    [25, 16, 0.45],
    [0, 19, 0.16],
  ]) {
    s.shadowBlur = blur
    s.shadowColor = '#ff136c'
    s.lineWidth = width
    s.strokeStyle = 'rgba(178,0,64,' + alpha + ')'
    s.stroke(path)
  }
  s.shadowBlur = 0
  s.restore()
  const mask = document.createElement('canvas')
  mask.width = mask.height = size
  const m = mask.getContext('2d')
  m.translate(650, 650)
  m.scale(3.16, 3.16)
  m.translate(-200, -200)
  m.lineWidth = 19
  m.stroke(path)
  const data = m.getImageData(0, 0, size, size).data
  const inside = (x, y) => data[4 * ((Math.round(y) + 650) * size + 650 + Math.round(x)) + 3] > 100
  const sparks = []
  s.globalCompositeOperation = 'lighter'
  for (let row = -98; row <= 98; row++) {
    for (let j = -64; j <= 64; j++) {
      const y = row * 5.1,
        x = j * 5.9 + (row % 2) * 2.95
      const face = inside(x, y)
      if (!face && !inside(x - 16, y - 22)) continue
      const hot = face && (!inside(x + 4, y + 4) || !inside(x - 4, y - 4))
      const power = 0.5 + 0.5 * Math.sin(0.013 * x - 0.007 * y + Math.cos(0.01 * y))
      const p = r()
      const color = face
        ? hot
          ? '#ffb9d4'
          : p < 0.17
            ? '#ff99c1'
            : p < 0.5
              ? '#ff417d'
              : '#ff095b'
        : '#930338'
      s.globalAlpha = face ? 0.59 + 0.39 * r() : 0.32 + 0.44 * r()
      dot(s, x, y, face ? 1.49 + 0.72 * power + 0.53 * r() : 1.65, color)
      if (face && r() < 0.045) sparks.push([x, y, r()])
      if (r() < 0.32) {
        s.globalAlpha = r() * 0.77
        dot(s, x + noise() * 44, y + noise() * 39, 0.6 + r() * 1.35, '#ff418b')
      }
    }
  }
  s.globalAlpha = 1
  const dust = Array.from({ length: 320 }, () => [r() * 6.283, 210 + 390 * r(), r(), r()])
  function flare(x, y, b) {
    const light = c.createRadialGradient(x, y, 0, x, y, 22 * b)
    light.addColorStop(0, '#fff')
    light.addColorStop(0.19, '#ff76b5')
    light.addColorStop(1, '#ff147400')
    dot(c, x, y, 22 * b, light)
    c.fillStyle = '#ffafd4'
    c.fillRect(x - 14 * b, y - 0.75, 28 * b, 1.5)
    c.fillRect(x - 0.75, y - 14 * b, 1.5, 28 * b)
  }
  let frame = 0,
    dx = 0,
    dy = 0,
    tx = 0,
    ty = 0
  el.onpointermove = (e) => {
    const box = el.getBoundingClientRect()
    tx = ((e.clientX - box.left) / box.width - 0.5) * 38
    ty = ((e.clientY - box.top) / box.height - 0.5) * 38
  }
  el.onpointerleave = () => {
    tx = ty = 0
  }
  function paint(ms) {
    const t = ms / 1000
    dx += (tx - dx) * 0.06
    dy += (ty - dy) * 0.06
    c.clearRect(0, 0, size, size)
    c.save()
    c.translate(650 + dx, 650 + dy + 7 * Math.sin(t * 1.3))
    c.drawImage(surface, -650, -650)
    c.globalCompositeOperation = 'lighter'
    for (const [x, y, f] of sparks) {
      c.globalAlpha = Math.max(0, Math.cos(t * 3 + f * 34)) ** 9
      dot(c, x, y, 2.4, '#ffa4c9')
    }
    for (const [a, d, f, v] of dust) {
      const u = a + t * (0.02 + 0.07 * f),
        k = d + 13 * Math.sin(t + v * 8)
      c.globalAlpha = (0.4 + 0.55 * Math.sin(t * 2 + a * 9) ** 2) * (1 - d / 750)
      dot(c, k * Math.cos(u) - dx * 1.5, k * Math.sin(u) - dy, 1 + 3 * v, '#ff458a')
    }
    c.globalAlpha = 1
    for (const [x, y] of [
      [-495, 144],
      [222, -338],
      [372, 29],
      [-264, -292],
      [304, 273],
      [-6, -427],
      [-144, 221],
    ])
      flare(x, y, 0.68 + 0.3 * Math.cos(x + t * 2))
    c.restore()
    if (!still) frame = requestAnimationFrame(paint)
  }
  paint(0)
  return () => cancelAnimationFrame(frame)
}
