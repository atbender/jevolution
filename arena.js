import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'
import { glyph } from './web/glyph.js'
import { raceSeries } from './evolution.js'
import { decide } from './jev.js'

const key = process.env.OPENROUTER_API_KEY
const input = process.argv.includes('--trained') ? 'runs/training.json' : 'data/league.json'
const base = JSON.parse(await readFile(input, 'utf8'))
const extra = process.argv.includes('--extra')
const leagues = extra ? raceSeries(base) : base
const output = extra ? 'data/races.json' : 'data/league.json'
function asset(png) {
  return { type: 'image', format: 'png', data_base64: png.toString('base64') }
}
const reference = await sharp(Buffer.from(glyph(0, '#ff3184')))
  .flatten({ background: '#110e15' })
  .png()
  .toBuffer()
for (const league of leagues) {
  for (const g of league.generations) {
    const cells = g.board.map((gene, i) => ({
      input: Buffer.from(glyph(gene, '#ff3184')),
      left: 40 + (i % 3) * 400,
      top: 40 + Math.floor(i / 3) * 400,
    }))
    const grid = await sharp({
      create: { width: 1200, height: 1200, channels: 3, background: '#110e15' },
    })
      .composite(cells)
      .png()
      .toBuffer()
    const positions = [
      'top left',
      'top center',
      'top right',
      'middle left',
      'center',
      'middle right',
      'bottom left',
      'bottom center',
      'bottom right',
    ]
    const request = {
      model: 'typesafe/jev-1.14',
      state: { reference: 'target-8a4523', grid: 'grid-884eed' },
      assets: { 'target-8a4523': asset(reference), 'grid-884eed': asset(grid) },
      questions: {
        match: {
          type: 'choice',
          instructions:
            'Which position in the 3 by 3 grid contains the exact reference symbol? Check every line. All other symbols have altered connections.',
          criteria: Object.fromEntries(
            positions.map((pos, i) => [String.fromCharCode(65 + i), pos]),
          ),
        },
      },
    }
    if (!process.argv.includes('--live')) {
      console.log(
        'Prepared grid offline. --live scores',
        leagues.length * 5,
        'boards via OpenRouter.',
      )
      process.exit(0)
    }
    if (!key) throw new Error('Set OPENROUTER_API_KEY')
    const start = performance.now()
    g.arena = { ...(await decide(request, key)), elapsedMs: Math.round(performance.now() - start) }
    console.log(
      league.seed,
      g.arena.choice,
      g.board[g.arena.index] === 0 ? 'hit' : 'miss',
      g.arena.confidence,
    )
  }
}
await writeFile(output, JSON.stringify(leagues, null, 2))
