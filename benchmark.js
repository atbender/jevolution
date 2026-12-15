import { load, holes } from './vision.js'
import { rank } from './spectrum.js'
import { readFileSync } from 'node:fs'
const { reference, candidates } = await load()
const { match } = JSON.parse(readFileSync('result.json'))
function bench(fn) {
  const result = fn(),
    times = []
  for (let i = 0; i < 9; i++) {
    const t = performance.now()
    fn()
    times.push(performance.now() - t)
  }
  return { result, medianMs: times.sort((a, b) => a - b)[4] }
}
const baseline = bench(() => {
  const threshold = holes(reference) / 2
  return candidates.filter((c) => holes(c) >= threshold)
})
const fft = bench(() => rank(reference, candidates))
const hybrid = bench(() => rank(reference, baseline.result))
const position = (rows) =>
  1 + rows.findIndex(({ region: { box } }) => box.left === match.left && box.top === match.top)
console.log({
  regions: candidates.length,
  holes: baseline.medianMs,
  fft: fft.medianMs,
  rank: position(fft.result),
  hybridRank: position(hybrid.result),
  extraMs: hybrid.medianMs,
})
console.log(fft.result.slice(0, 6).map(({ region, similarity }) => [region.box, similarity]))
