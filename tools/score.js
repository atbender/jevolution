// Original 120 bpm synth cue. The cuts fall on quarter notes.
export function score() {
  const rate = 48000,
    out = Buffer.alloc(30 * rate * 2)
  const wave = (p) => Math.sin(2 * Math.PI * p)
  const notes = [220, 329.63, 440, 523.25, 659.25, 523.25, 440, 329.63]
  let seed = 230567
  for (let i = 0; i < rate * 30; i++) {
    const t = i / rate,
      beat = Math.floor(t * 2),
      b = t % 0.5,
      p = t % 0.25
    const rest = t >= 10 && t < 12
    const bass = [55, 55, 65.406, 49][Math.floor(t / 2) % 4]
    const note = notes[Math.floor(t * 4) % 8]
    seed = Math.imul(seed, 16807) >>> 0
    const noise = seed / 2147483648 - 1
    let y = 0.13 * wave(bass * b) * Math.sin(Math.PI * b * 2)
    y += 0.23 * wave(45 * b + 2 * (1 - Math.exp(-38 * b))) * Math.exp(-12 * b)
    y += 0.07 * wave(note * p) * Math.exp(-11 * p) * Math.min(1, p * 250)
    y += 0.06 * noise * Math.exp(-73 * p)
    if (beat % 2) y += 0.074 * noise * Math.exp(-26 * b)
    if (rest) y *= 0.035
    for (const k of [2.5, 5, 7.5, 10, 12, 19.5, 22.5, 26]) {
      const u = t - k
      if (u >= 0 && u < 1) y += 0.12 * wave((k === 22.5 ? 164.8 : 880) * u) * Math.exp(-5 * u)
      if (u < 0 && u > -0.4) y += 0.05 * noise * Math.exp(8 * u)
    }
    out.writeInt16LE(Math.round(30000 * Math.tanh(y) * Math.min(1, 30 - t)), i * 2)
  }
  return out
}
