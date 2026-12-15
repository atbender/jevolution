import sharp from 'sharp'
import { mkdir, writeFile, rename } from 'node:fs/promises'
import { breed, generator, shuffle } from './evolution.js'
import { glyph } from './web/glyph.js'
import { imageChoice, decide } from './jev.js'

const live = process.argv.includes('--live')
const key = process.env.OPENROUTER_API_KEY
if (live && !key) throw new Error('Set OPENROUTER_API_KEY before running a live tournament')
const cache = new Map()
function draw(gene) {
  if (!cache.has(gene))
    cache.set(
      gene,
      sharp(Buffer.from(glyph(gene, '#fff')))
        .flatten({ background: '#000' })
        .png()
        .toBuffer(),
    )
  return cache.get(gene)
}
async function judge(genes, training) {
  const request = imageChoice(await Promise.all([0, ...genes].map(draw)))
  request.questions.match.instructions = training
    ? 'Which image most closely resembles the reference logo? Compare line connections and the shapes of the enclosed spaces. All the images are variants. Select the closest one.'
    : 'Which option is exactly the reference logo? One matches. Check the internal lines and their junctions carefully.'
  if (!live) return null
  const start = performance.now()
  const result = await decide(request, key)
  if (!genes.every((_, i) => Number.isFinite(result.probabilities[String.fromCharCode(65 + i)])))
    throw Error('Missing decision probabilities')
  return { ...result, elapsedMs: Math.round(performance.now() - start) }
}

async function league(seed) {
  const random = generator(seed)
  const generations = []
  for (let number = 1; number <= 5; number++) {
    const batch = breed(random, generations.at(-1))
    const board = shuffle([0, ...batch.pool], random)
    const fitness = await judge(batch.pool, true)
    const game = await judge(board, false)
    if (!live) break
    generations.push({ ...batch, board, fitness, game })
    console.log(
      seed,
      number,
      'preferred fake',
      fitness.choice,
      'game',
      game.choice,
      board[game.index] === 0 ? 'hit' : 'miss',
    )
  }
  return { seed, generations }
}
if (live) {
  await mkdir('runs', { recursive: true })
  const leagues = []
  for (const seed of [431, 1879, 2917, 7301]) {
    leagues.push(await league(seed))
    await writeFile('runs/league.tmp', JSON.stringify(leagues, null, 2))
    if (leagues.length === 4) await rename('runs/league.tmp', 'runs/training.json')
  }
  const all = leagues.flatMap((l) => l.generations)
  console.log(
    'Total cost in USD',
    all.reduce((sum, g) => sum + g.fitness.usage.cost + g.game.usage.cost, 0),
  )
} else {
  await league(431)
  console.log(
    'Prepared one generation offline. Use --live to regenerate all four series (40 Jev calls).',
  )
}
