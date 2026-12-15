import { randomUUID } from 'node:crypto'
import { render } from './vision.js'

export async function prepare(reference, options) {
  const images = await Promise.all([reference, ...options].map((r) => render(r)))
  return imageChoice(images)
}

export function imageChoice(images) {
  const ids = images.map(() => randomUUID())
  const assets = Object.fromEntries(
    images.map((png, i) => [
      ids[i],
      {
        type: 'image',
        format: 'png',
        data_base64: png.toString('base64'),
      },
    ]),
  )
  const criteria = Object.fromEntries(
    images.slice(1).map((_, i) => [String.fromCharCode(65 + i), ids[i + 1]]),
  )
  return {
    model: 'typesafe/jev-1.14',
    state: { reference: ids[0] },
    assets,
    questions: {
      match: {
        type: 'choice',
        instructions:
          'Which option is the same symbol as the reference? Compare the arrangement of lines, enclosed shapes and connecting edges. Ignore pixelation, small gaps and slight rotation.',
        criteria,
      },
    },
  }
}

export async function decide(request, key) {
  const response = await fetch('https://openrouter.ai/api/v1/decisions', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
    body: JSON.stringify(request),
  })
  if (!response.ok) throw new Error('Jev request failed (HTTP ' + response.status + ')')
  const { model, answers, usage } = await response.json()
  const { choice, probabilities, confidence } = answers.match
  const index = Object.keys(request.questions.match.criteria).indexOf(choice)
  if (index < 0 || !Number.isFinite(probabilities?.[choice]))
    throw new Error('Invalid Jev response')
  return { model, choice, index, probabilities, confidence, usage }
}
