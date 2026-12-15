import sharp from 'sharp'

async function mask(path, invert = false) {
  const {
    data,
    info: { width, height },
  } = await sharp(path).extractChannel('red').raw().toBuffer({ resolveWithObject: true })
  return { width, height, data: data.map((r) => Number(invert ? r < 120 : r > 120)) }
}

// Keep each region in original image coordinates so a Jev decision maps back to the puzzle.
export function regions({ width, height, data }) {
  const seen = new Uint8Array(data.length)
  const result = []
  for (let i = 0; i < data.length; i++) {
    if (!data[i] || seen[i]) continue
    const points = [i]
    seen[i] = 1
    let left = width,
      right = 0,
      top = height,
      bottom = 0
    for (const p of points) {
      const x = p % width,
        y = Math.floor(p / width)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      for (let yy = Math.max(0, y - 1); yy <= Math.min(height - 1, y + 1); yy++) {
        for (let xx = Math.max(0, x - 1); xx <= Math.min(width - 1, x + 1); xx++) {
          const q = yy * width + xx
          if (data[q] && !seen[q]) {
            seen[q] = 1
            points.push(q)
          }
        }
      }
    }
    if (points.length < 60) continue
    const w = right - left + 1,
      h = bottom - top + 1
    const pixels = Buffer.alloc(w * h)
    for (const p of points) pixels[(Math.floor(p / width) - top) * w + (p % width) - left] = 255
    result.push({ box: { left, top, width: w, height: h }, pixels, area: points.length })
  }
  return result
}

function raw(region) {
  const { width, height } = region.box
  return sharp(region.pixels, { raw: { width, height, channels: 1 } })
}

export function render(region, size = 280) {
  const side = Math.round(size * 0.8)
  const border = Math.floor((size - side) / 2)
  return raw(region)
    .resize(side, side, { fit: 'contain' })
    .extend({
      top: border,
      left: border,
      right: size - side - border,
      bottom: size - side - border,
    })
    .png()
    .toBuffer()
}

export async function load() {
  const board = await mask('assets/puzzle.jpg')
  const [reference] = regions(await mask('assets/ref.png', true))
  const candidates = regions(board).filter(({ box: b }) => Math.min(b.width, b.height) >= 12)
  return { board, reference, candidates }
}

// Flood-fill the background. Loops in the mark enclose pockets of negative space.
// Use four neighbors because foreground components use eight.
export function holes({ box: { width: w, height: h }, pixels }) {
  const seen = new Uint8Array(pixels.length)
  let count = 0
  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i] || seen[i]) continue
    const queue = [i]
    seen[i] = 1
    let outer = false
    for (const p of queue) {
      const x = p % w
      if (!x || x === w - 1 || p < w || p >= pixels.length - w) outer = true
      for (const q of [p - w, p + w, p - 1, p + 1]) {
        if (q < 0 || q >= pixels.length || pixels[q] || seen[q]) continue
        seen[q] = 1
        queue.push(q)
      }
    }
    if (!outer && queue.length >= 3) count++
  }
  return count
}
