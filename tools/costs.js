import { readFileSync } from 'node:fs'
const read = (name) => JSON.parse(readFileSync(name))
const entries = (path) => read(path).flatMap((l) => l.generations)
const calls = [
  ...read('result.json').rounds,
  ...read('data/fourier.json').rounds,
  ...entries('data/league.json').flatMap((g) => [g.fitness, g.game, g.arena]),
  ...entries('data/races.json').map((g) => g.arena),
]
const total = calls.reduce((n, x) => n + Math.round(x.usage.cost * 1e9), 0)
console.log(calls.length + ' recorded calls cost $' + (total / 1e9).toFixed(9) + ' USD')
