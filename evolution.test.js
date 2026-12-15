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
  for (const { generations } of leagues)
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
