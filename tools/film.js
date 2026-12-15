// Render the real, recorded decisions on a frame clock. No additional Jev calls.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { pathToFileURL } from 'node:url'
import { writeFile, readFile, mkdir } from 'node:fs/promises'
import { glyph } from '../web/glyph.js'
import { load, holes, render } from '../vision.js'
import { score } from './score.js'
const league = JSON.parse(await readFile('data/league.json'))[1].generations
const hunt = JSON.parse(await readFile('result.json'))
const { candidates } = await load()
const crops = await Promise.all(
  candidates
    .filter((c) => holes(c) >= 4)
    .map(async (c) => 'data:image/png;base64,' + (await render(c, 180)).toString('base64')),
)
const genes = [...new Set(league.flatMap((g) => g.board))]
const symbols = Object.fromEntries(
  genes.map((n) => [
    n,
    'data:image/svg+xml;base64,' + Buffer.from(glyph(n, '#ff3184')).toString('base64'),
  ]),
)
await mkdir('runs', { recursive: true })
await writeFile('runs/music.pcm', score())
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const page = await browser.newPage({
  viewport: { width: 1280, height: 720 },
  reducedMotion: 'reduce',
})
try {
  await page.goto(pathToFileURL('dist/index.html').href)
  await page.evaluate(
    async ({ league, hunt, symbols, crops, puzzle }) => {
      const image = async (src) => {
        const i = new Image()
        i.src = src
        await i.decode()
        return i
      }
      await document.fonts.ready
      const logo = document.querySelector('canvas')
      const board = await image(puzzle)
      const marks = {}
      for (const [n, url] of Object.entries(symbols)) marks[n] = await image(url)
      const icons = await Promise.all(crops.map(image))
      const frame = document.createElement('canvas')
      frame.width = 1280
      frame.height = 720
      const c = frame.getContext('2d', { alpha: false })
      const pink = '#ff3184',
        white = '#faf8fc',
        grey = '#bbb5c5'
      const clamp = (n) => Math.max(0, Math.min(1, n))
      const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
      function text(str, x, y, size, color = white, mono = false, align = 'left') {
        c.fillStyle = color
        c.textAlign = align
        c.font = (mono ? '500 ' : '800 ') + size + 'px ' + (mono ? 'Plex' : 'Manrope')
        c.letterSpacing = (mono ? 1.5 : -0.055 * size) + 'px'
        c.fillText(str, x, y)
      }
      function tile(im, x, y, side) {
        c.drawImage(im, x - side / 2, y - side / 2, side, side)
      }
      function box(x, y, w, h, color, line = 2) {
        c.strokeStyle = color
        c.lineWidth = line
        c.strokeRect(x, y, w, h)
      }
      const { left, top, width, height } = hunt.match
      const cx = left + width / 2,
        cy = top + height / 2
      const last = league.at(-1)
      const failure = last.board[last.arena.index] !== 0
      window.frameAt = (t) => {
        c.globalAlpha = 1
        c.fillStyle = '#09090c'
        c.fillRect(0, 0, 1280, 720)
        const bloom = c.createRadialGradient(950, 350, 10, 950, 350, 630)
        bloom.addColorStop(0, '#42082588')
        bloom.addColorStop(1, '#09090c00')
        c.fillStyle = bloom
        c.fillRect(0, 0, 1280, 720)
        if (t < 2.5 || t >= 26) {
          const end = t >= 26,
            u = end ? t - 26 : t
          const s = 0.82 + 0.18 * smooth(u * 2.6) + 0.009 * u
          tile(logo, 935, 360 + 8 * Math.sin(u * 1.5), 755 * s)
          const x = 82 - 45 * (1 - smooth(u * 3))
          text(
            end ? 'JEVOLUTION   /   03 PLAY' : 'JEVOLUTION   /   01 HUNT',
            x,
            195,
            19,
            pink,
            true,
          )
          text(end ? 'Can you' : 'Find this', x, 330, 108)
          text(end ? 'beat Jev?' : 'logo.', x, 444, 108, pink)
          text(end ? 'Five rounds. Your turn.' : 'One mark hidden in a crowd.', x, 530, 32, grey)
        } else if (t < 5) {
          const u = t - 2.5,
            a = clamp(u / 2)
          c.drawImage(board, 0, 0, 1280, 720)
          c.fillStyle = '#09090cd9'
          c.fillRect(1280 * a, 0, 1280 * (1 - a), 720)
          c.fillStyle = white
          c.fillRect(1280 * a, 0, 3, 720)
          c.fillStyle = '#09090cea'
          c.fillRect(0, 500, 1280, 220)
          text('1,542 regions.', 74, 625, 84)
          text('10 finalists.', 732, 625, 84, pink)
        } else if (t < 7.5) {
          text('JEV 1.14   /   TWO PASSES', 640, 83, 19, pink, true, 'center')
          const u = t - 5
          icons.forEach((im, i) => {
            const x = 196 + (i % 5) * 222,
              y = 226 + Math.floor(i / 5) * 206
            const win = i === hunt.rounds[0].index
            c.globalAlpha = clamp(6 * u - 0.24 * i) * (win ? 1 : 1 - 0.72 * smooth((u - 1) * 3))
            tile(im, x, y, 164)
            box(x - 84, y - 84, 168, 168, win && u > 1 ? pink : '#403541', win && u > 1 ? 4 : 1)
          })
          c.globalAlpha = 1
          text(
            u > 1 ? 'Same pick. Both times.' : 'Reverse the order.',
            640,
            638,
            66,
            white,
            false,
            'center',
          )
        } else if (t < 10) {
          const u = t - 7.5,
            z = 1 + 12 * smooth(u / 1.15)
          c.save()
          c.translate(640 + ((cx * 1280) / 1671 - 640) / z, 360 + ((cy * 720) / 941 - 360) / z)
          c.scale((z * 1280) / 1671, (z * 720) / 941)
          c.translate(-cx, -cy)
          c.drawImage(board, 0, 0)
          c.fillStyle = '#07050ac9'
          c.fillRect(0, 0, 1671, 941)
          c.drawImage(
            board,
            left - 3,
            top - 3,
            width + 6,
            height + 6,
            left - 3,
            top - 3,
            width + 6,
            height + 6,
          )
          box(left - 4, top - 4, width + 8, height + 8, white, 4 / z)
          c.restore()
          c.globalAlpha = smooth(u - 0.25)
          text('99% match probability', 640, 663, 50, white, false, 'center')
        } else if (t < 12) {
          text('Too easy.', 640, 322, 128, white, false, 'center')
          c.globalAlpha = smooth((t - 10.35) * 3)
          text('So we made Jev breed fakes.', 640, 445, 68, pink, false, 'center')
        } else if (t < 19.5) {
          const n = Math.floor((t - 12) / 1.5),
            g = league[n],
            f = (t - 12) % 1.5
          text('JEVOLUTION   /   02 EVOLVE', 70, 152, 19, pink, true)
          text('Generation', 70, 280, 80)
          text('0' + (n + 1), 66, 428, 152, pink)
          text('Jev picks the closest fakes.', 70, 533, 31)
          text('Their lines mix and mutate.', 70, 582, 31, grey)
          g.pool.forEach((gene, i) => {
            const x = 660 + (i % 4) * 148,
              y = 252 + Math.floor(i / 4) * 208
            const chosen = i === g.fitness.index
            const v = smooth((f - 0.018 * i) * 5)
            c.globalAlpha = v * (chosen ? 1 : 1 - 0.65 * smooth((f - 0.45) * 3))
            tile(marks[gene], x, y, 129 * (0.67 + 0.33 * v))
            box(x - 69, y - 83, 138, 166, chosen && f > 0.42 ? pink : '#423341', chosen ? 3 : 1)
          })
          c.globalAlpha = 1
        } else {
          const u = t - 19.5
          text('GENERATION 05   /   REMATCH', 70, 143, 18, pink, true)
          text(u < 3 ? 'Find the' : 'Jev got', 70, 264, 85)
          text(u < 3 ? 'original.' : failure ? 'it wrong.' : 'it right.', 70, 358, 85, pink)
          tile(marks[0], 146, 500, 158)
          text('REFERENCE', 258, 507, 18, grey, true)
          last.board.forEach((gene, i) => {
            const x = 719 + (i % 3) * 186,
              y = 165 + Math.floor(i / 3) * 189
            const picked = i === last.arena.index
            const selected = u >= 3 && picked,
              reveal = u >= 4.4 && gene === 0
            c.globalAlpha = clamp((u - i * 0.02) * 4)
            tile(marks[gene], x, y, 140)
            box(
              x - 86,
              y - 86,
              172,
              172,
              reveal ? '#65ebbf' : selected ? pink : '#302633',
              selected || reveal ? 4 : 1,
            )
            if (reveal || selected) {
              c.fillStyle = '#09090c'
              c.fillRect(x - 62, y + 67, 124, 26)
              text(
                reveal ? 'ORIGINAL' : 'JEV PICK',
                x,
                y + 86,
                16,
                reveal ? '#65ebbf' : pink,
                true,
                'center',
              )
            }
          })
        }
        return frame.toDataURL('image/jpeg', 0.94).split(',')[1]
      }
    },
    {
      league,
      hunt,
      symbols,
      crops,
      puzzle: 'data:image/jpeg;base64,' + (await readFile('assets/puzzle.jpg')).toString('base64'),
    },
  )
  const ff = spawn(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      '-framerate',
      '24',
      '-i',
      'pipe:0',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-i',
      'runs/music.pcm',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '160k',
      '-movflags',
      '+faststart',
      'dist/Jevolution.mp4',
    ],
    { stdio: ['pipe', 'inherit', 'inherit'] },
  )
  const done = once(ff, 'close')
  for (let i = 0; i < 720; i++) {
    const jpg = await page.evaluate((i) => window.frameAt(i / 24), i)
    if (!ff.stdin.write(Buffer.from(jpg, 'base64'))) await once(ff.stdin, 'drain')
  }
  ff.stdin.end()
  const [status] = await done
  if (status !== 0) throw Error('ffmpeg failed')
} finally {
  await browser.close()
}
