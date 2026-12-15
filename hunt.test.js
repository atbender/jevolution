import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { holes, load } from './vision.js'
import { prepare } from './jev.js'

test('The original board keeps the visually verified mark among multiple finalists', async () => {
  const { reference, candidates } = await load()
  assert.equal(holes(reference), 8)
  const options = candidates.filter((r) => holes(r) >= Math.ceil(holes(reference) / 2))
  assert.equal(options.length, 10)
  assert.ok(options.some(({ box: b }) => b.left === 1176 && b.top === 600))
  const request = await prepare(reference, options)
  const ids = [request.state.reference, ...Object.values(request.questions.match.criteria)]
  assert.equal(new Set(ids).size, 11)
  for (const id of ids) {
    const meta = await sharp(Buffer.from(request.assets[id].data_base64, 'base64')).metadata()
    assert.deepEqual([meta.width, meta.height, meta.format], [280, 280, 'png'])
  }
})
