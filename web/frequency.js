import { glyph } from './glyph.js'
import { icon } from './icons.js'
const data = FREQUENCY
function mapImage(encoded) {
  const values = atob(encoded)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  c.fillStyle = '#0b080f'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 1024; i++) {
    const v = values.charCodeAt(i) / 255,
      x = (i % 32) * 16,
      y = Math.floor(i / 32) * 16
    c.fillStyle =
      'rgb(' +
      [
        Math.round(14 + 241 * Math.min(1, v * 1.65)),
        Math.round(7 + 248 * v ** 3),
        Math.round(24 + 231 * v),
      ].join(',') +
      ')'
    c.fillRect(x, y, 15, 15)
  }
  return canvas
}
const target = mapImage(data.reference)
const maps = data.rows.map((r) => mapImage(r.mag))
const images = data.rows.map((r) => {
  const i = new Image()
  i.src = 'data:image/png;base64,' + r.png
  return i
})
const original = new Image()
original.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(glyph(0, 'white'))

export function spectrumFrame(c, rank, reveal = 1) {
  c.save()
  c.scale(c.canvas.width / 1671, c.canvas.height / 941)
  c.fillStyle = '#09070d'
  c.fillRect(0, 0, 1671, 941)
  c.textAlign = 'center'
  const row = data.rows[rank]
  ;[target, maps[rank]].forEach((map, i) => {
    const x = i ? 1007 : 114
    c.drawImage(map, x, 172, 550, 550)
    c.fillStyle = '#fff'
    c.font = '36px Plex, monospace'
    c.fillText(i ? 'CANDIDATE ' + (rank + 1) : 'REFERENCE', x + 275, 110)
    c.beginPath()
    c.arc(x + 283, 455, 137.5, 0, Math.PI * 2)
    c.strokeStyle = '#fff9'
    c.lineWidth = 2
    c.setLineDash([8, 9])
    c.stroke()
    c.setLineDash([])
    const image = i ? images[rank] : original
    if (image.complete && image.naturalWidth) {
      if (reveal < 1) {
        c.fillStyle = '#09070d'
        c.fillRect(x + 550 * reveal, 172, 550 * (1 - reveal), 550)
        c.save()
        c.beginPath()
        c.rect(x + 550 * reveal, 172, 550 * (1 - reveal), 550)
        c.clip()
        c.drawImage(image, x, 172, 550, 550)
        c.restore()
        c.fillStyle = '#fff'
        c.fillRect(x + 550 * reveal, 172, 3, 550)
      }
      c.drawImage(image, x + 202, 749, 146, 146)
    }
  })
  c.font = 'bold 72px Manrope, sans-serif'
  c.fillStyle = '#ff519b'
  c.fillText(row.score.toFixed(3), 835, 444)
  c.font = '27px Plex, monospace'
  c.fillStyle = '#c9bfcf'
  c.fillText('SIMILARITY', 835, 500)
  c.restore()
}

export function showSpectrum(dialog) {
  dialog.classList.add('scope')
  dialog.innerHTML = `<button class="round close" aria-label="Close" data-do="close">${icon('close')}</button>
  <div class="kicker">Fourier lab</div><h2>Compare the spectra</h2>
  <p>Bright cells show strong repeating patterns. The dotted circle marks the frequencies used to rank shapes. We ignore the center, which measures total brightness.</p>
  <canvas width="1671" height="941" aria-label="Frequency maps of the reference and selected shape"></canvas>
  <div class="ranks">${images.map((img, i) => `<button aria-label="Rank ${i + 1}"><img src="${img.src}" alt="">${i + 1}</button>`).join('')}</div>
  <p id="rankInfo" aria-live="polite"></p>`
  const buttons = [...dialog.querySelectorAll('.ranks button')]
  const draw = (i) => {
    spectrumFrame(dialog.querySelector('canvas').getContext('2d'), i)
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
    dialog.querySelector('#rankInfo').textContent =
      'Rank ' +
      (i + 1) +
      ' of 10 · ' +
      (i < 4
        ? 'Sent to Jev as option ' +
          String.fromCharCode(65 + data.rows[i].label) +
          ' in the first pass.'
        : 'Filtered out before the Jev call.')
  }
  buttons.forEach((b, i) => (b.onclick = () => draw(i)))
  dialog.addEventListener('close', () => dialog.classList.remove('scope'), { once: true })
  dialog.showModal()
  draw(0)
}
