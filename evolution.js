import { edges } from './web/glyph.js'

export function generator(seed) {
  let s = seed >>> 0
  return (n) => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    return Math.floor((n * s) / 4294967296)
  }
}

export function shuffle(values, random) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = random(i + 1)
    ;[values[i], values[j]] = [values[j], values[i]]
  }
  return values
}

export function changes(bits) {
  return bits.toString(2).replaceAll('0', '').length
}

export function breed(random, previous, trace) {
  const size = 8
  const parents = previous
    ? previous.pool
        .map((gene, i) => ({
          gene,
          weight: previous.fitness.probabilities[String.fromCharCode(65 + i)],
        }))
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 3)
        .map((x) => x.gene)
    : []
  const pool = new Set(parents.slice(0, 2))
  const ancestry = {}
  const limit = (1 << edges.length) - 1
  for (let attempt = 0; pool.size < size && attempt < 1000; attempt++) {
    const from = parents.length ? [parents[random(3)], parents[random(3)]] : []
    const split = random(limit + 1)
    let bits = (from[0] & split) | (from[1] & ~split)
    const mixed = bits
    if (!previous) {
      while (changes(bits) < 5) bits |= 1 << random(edges.length)
    } else {
      // Restore one edge or flip a new one. The visual judge selects the survivors.
      const active = edges.map((_, i) => 1 << i).filter((bit) => bit & bits)
      bits ^=
        active.length > 1 && random(2) ? active[random(active.length)] : 1 << random(edges.length)
    }
    if (!bits || changes(bits) > 6 || pool.has(bits)) continue
    pool.add(bits)
    ancestry[bits] = from
    if (trace) trace[bits] = { mixed, split }
  }
  if (pool.size !== size) throw new Error('Population failed to diversify')
  return { pool: shuffle([...pool], random), parents, ancestry }
}

// Additional race boards branch from the original parents Jev ranked. Each
// branch gets fresh mutations without paying to judge an extra breeding pool.
export function raceSeries(leagues) {
  return Array.from({ length: 8 }, (_, i) => {
    const seed = 89181 + i * 239
    const random = generator(seed)
    const generations = Array.from({ length: 5 }, (_, round) => {
      const source = leagues[(i + round) % leagues.length]
      const previous = source.generations[round - 1]
      const { pool } = breed(random, previous)
      return { parentSeed: previous ? source.seed : null, board: shuffle([0, ...pool], random) }
    })
    return { seed, generations }
  })
}
