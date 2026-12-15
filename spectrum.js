import FFT from 'fft.js'
const N = 32
const fft = new FFT(N)
const row = fft.createComplexArray(),
  wave = fft.createComplexArray()

// Fit to a common square without stretching. Average 4x4 samples per cell.
export function spectrum({ box: { width: w, height: h }, pixels }) {
  const step = Math.max(w, h) / 24
  const plane = new Float64Array(2 * N * N)
  const mag = new Float32Array(N * N)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let sum = 0
      for (let v = 0; v < 4; v++) {
        const yy = Math.floor((y - N / 2 + (v + 0.5) / 4) * step + h / 2)
        if (yy < 0 || yy >= h) continue
        for (let u = 0; u < 4; u++) {
          const xx = Math.floor((x - N / 2 + (u + 0.5) / 4) * step + w / 2)
          if (xx >= 0 && xx < w) sum += pixels[yy * w + xx]
        }
      }
      row[2 * x] = sum / (16 * 255)
      row[2 * x + 1] = 0
    }
    fft.transform(wave, row)
    plane.set(wave, y * 2 * N)
  }
  for (let x = 0; x < N; x++) {
    for (let y = 0; y < N; y++) {
      const i = 2 * (y * N + x)
      row[2 * y] = plane[i]
      row[2 * y + 1] = plane[i + 1]
    }
    fft.transform(wave, row)
    for (let y = 0; y < N; y++) {
      const i = ((y + N / 2) % N) * N + ((x + N / 2) % N)
      mag[i] = Math.sqrt(wave[2 * y] ** 2 + wave[2 * y + 1] ** 2)
    }
  }
  return mag
}
// Exclude average brightness and the highest frequencies, which are noisy at this scale.
function similarity(a, b) {
  let ab = 0,
    aa = 0,
    bb = 0
  for (let y = -8; y <= 8; y++)
    for (let x = -8; x <= 8; x++) {
      const r = x * x + y * y
      if (r === 0 || r > 64) continue
      const i = (y + N / 2) * N + x + N / 2
      ab += a[i] * b[i]
      aa += a[i] ** 2
      bb += b[i] ** 2
    }
  return ab / Math.sqrt(aa * bb) || 0
}
export function rank(reference, candidates) {
  const target = spectrum(reference)
  return candidates
    .map((region) => {
      const mag = spectrum(region)
      return { region, mag, similarity: similarity(target, mag) }
    })
    .sort((a, b) => b.similarity - a.similarity)
}
