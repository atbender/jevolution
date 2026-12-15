export const seconds = (ms) => (ms / 1000).toFixed(3) + ' s'

export function scoreRound(g, pick, ms) {
  const answer = g.board.indexOf(0)
  const { index: jev, elapsedMs: aiMs } = g.arena
  const you = pick === answer,
    ai = jev === answer
  const winner = you && (!ai || ms < aiMs) ? 'you' : ai && (!you || aiMs < ms) ? 'ai' : null
  return { pick, jev, answer, ms, aiMs, you, ai, winner }
}

export function summarize(answers) {
  return ['you', 'ai'].map((k) => ({
    wins: answers.filter((a) => a.winner === k).length,
    hits: answers.filter((a) => a[k]).length,
    total: answers.reduce((sum, a) => sum + (k === 'you' ? a.ms : a.aiMs), 0),
  }))
}
