import { rank } from './spectrum.js'
import { mkdir, writeFile } from 'node:fs/promises'
import { load, holes } from './vision.js'
import { prepare, decide } from './jev.js'

const { reference, candidates } = await load()
const threshold = Math.ceil(holes(reference) / 2)
const filtered = candidates.filter((r) => holes(r) >= threshold)
const hybrid = process.argv.includes('--fourier')
// Preserve puzzle order, so Jev has no access to the Fourier ranking.
const keep = hybrid
  ? new Set(
      rank(reference, filtered)
        .slice(0, 4)
        .map((r) => r.region),
    )
  : null
const options = keep ? filtered.filter((r) => keep.has(r)) : filtered
console.log(candidates.length, 'regions,', options.length, 'finalists')
if (options.length < 2 || options.length > 26) throw new Error('Unexpected shortlist size')
const live = process.argv.includes('--live')
const key = process.env.OPENROUTER_API_KEY
if (live && !key) throw new Error('Set OPENROUTER_API_KEY to run Jev')
const rounds = []
for (const order of [options, options.toReversed()]) {
  const request = await prepare(reference, order)
  if (!live) continue
  const result = await decide(request, key)
  rounds.push({ ...result, boxes: order.map((r) => r.box), selected: order[result.index].box })
}
if (!live) {
  console.log('Dry run complete. No API requests sent.')
} else {
  const [first, second] = rounds
  const agreed = first.selected === second.selected
  const report = { regions: candidates.length, rounds, match: agreed ? first.selected : null }
  await mkdir('runs', { recursive: true })
  const path = (hybrid ? 'runs/fourier-' : 'runs/hunt-') + Date.now() + '.json'
  await writeFile(path, JSON.stringify(report, null, 2))
  console.log('Saved both decisions to', path)
  if (!agreed) throw new Error('Jev disagreed after reversal. No match declared.')
  console.log('Jev selected the same region twice', report.match)
}
