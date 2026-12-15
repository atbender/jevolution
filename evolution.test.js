import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { breed, generator, shuffle } from './evolution.js'
import { glyph } from './web/glyph.js'
import sharp from 'sharp'
const leagues = JSON.parse(readFileSync('data/league.json'))
test('Rebuild every population using archived Jev choices and seed', () => {
  assert.equal(leagues.length, 4)
  for (const { seed, generations } of leagues) {
    const random = generator(seed)
    assert.equal(generations.length, 5)
    let prev
    for (const generation of generations) {
      const { pool, parents, ancestry, board, fitness, game, arena } = generation
      assert.deepEqual(breed(random, prev), { pool, parents, ancestry })
      assert.deepEqual(shuffle([0, ...pool], random), board)
      assert.equal(board.filter((x) => x === 0).length, 1)
      for (const [result, count] of [
        [fitness, 8],
        [game, 9],
        [arena, 9],
      ]) {
        assert.match(result.model, /^typesafe\/jev-1\.14/)
        assert.equal(Object.keys(result.probabilities).length, count)
        assert.equal(result.choice, String.fromCharCode(65 + result.index))
        assert.ok(result.usage.input_tokens > 0)
      }
      prev = generation
    }
  }
})
test('Every board contains nine visually distinct rasterized marks', async () => {
  for (const { generations } of [...leagues, ...extra])
    for (const { board } of generations) {
      const pngs = await Promise.all(
        board.map((bits) =>
          sharp(Buffer.from(glyph(bits, '#ff3184')))
            .resize(80)
            .png()
            .toBuffer(),
        ),
      )
      assert.equal(new Set(pngs.map((p) => p.toString('base64'))).size, 9)
    }
})

import { raceSeries, changes } from './evolution.js'
import { scoreRound } from './web/race.js'
import { lineage } from './web/lineage.js'
const extra = JSON.parse(readFileSync('data/races.json'))
test('Each race replays a distinct timed Jev grid', () => {
  const fresh = raceSeries(leagues)
  extra.forEach((series, i) =>
    series.generations.forEach(({ board }, j) =>
      assert.deepEqual(board, fresh[i].generations[j].board),
    ),
  )
  const all = [...leagues, ...extra].flatMap((l) => l.generations)
  assert.equal(new Set(all.map((g) => g.board.join(','))).size, 60)
  for (const { board, arena } of all) {
    assert.equal(board.filter((n) => n === 0).length, 1)
    assert.ok(arena.elapsedMs > 0 && arena.index >= 0 && arena.index < 9)
  }
})
test('Race winner is the first accurate finisher, with ties and misses handled', () => {
  const g = { board: [0, 1], arena: { index: 0, elapsedMs: 550 } }
  assert.equal(scoreRound(g, 0, 549).winner, 'you')
  assert.equal(scoreRound(g, 0, 551).winner, 'ai')
  assert.equal(scoreRound(g, 0, 550).winner, null)
  assert.equal(scoreRound(g, 1, 1).winner, 'ai')
  g.arena.index = 1
  assert.equal(scoreRound(g, 1, 1).winner, null)
  assert.equal(scoreRound(g, 0, 9000).winner, 'you')
})
test('The animation follows actual parent edges and the final Jev choice', () => {
  for (const l of leagues) {
    const rows = lineage(l)
    rows.forEach((r, i) => {
      assert.ok(l.generations[i].pool.includes(r.child))
      if (i) assert.ok(r.from.includes(rows[i - 1].child))
      assert.equal(changes(r.child ^ r.mixed), !i ? 5 : r.carried ? 0 : 1)
    })
    const final = l.generations.at(-1)
    if (final.board[final.arena.index] !== 0)
      assert.equal(rows.at(-1).child, final.board[final.arena.index])
  }
})
