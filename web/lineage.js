import { generator, breed, shuffle } from '../evolution.js'

// Re-run the seeded crossover to recover the exact pre-mutation shape without
// inferring which parent donated an edge from appearance alone.
export function lineage(league) {
  const random = generator(league.seed)
  const rows = league.generations.map((g, i) => {
    const trace = {}
    const { pool } = breed(random, league.generations[i - 1], trace)
    shuffle([0, ...pool], random)
    if (pool.some((v, j) => v !== g.pool[j])) throw Error('Replay seed does not match the archive')
    return { trace }
  })
  const last = league.generations.at(-1)
  let focus = last.board[last.arena.index] || last.pool[last.fitness.index]
  for (let i = rows.length - 1; i >= 0; i--) {
    const g = league.generations[i]
    const parents = g.ancestry[focus]
    const carried = !parents
    const row = rows[i]
    row.child = focus
    row.from = carried ? [focus] : parents.length ? parents : [0]
    row.carried = carried
    row.mixed = row.trace[focus]?.mixed ?? focus
    row.split = i ? (row.trace[focus]?.split ?? -1) : -1
    if (i > 0) {
      const prev = league.generations[i - 1]
      const top = prev.pool[prev.fitness.index]
      focus = row.from.includes(top) ? top : row.from[0]
    }
  }
  return rows
}
