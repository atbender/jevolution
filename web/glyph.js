// Each bit toggles one edge in the isometric drawing. Zero is the TypeSafe mark.
const points = {
  a: [200, 62],
  b: [247, 92],
  c: [247, 142],
  d: [293, 172],
  e: [293, 280],
  f: [200, 338],
  g: [153, 308],
  h: [153, 258],
  i: [107, 228],
  j: [107, 122],
  k: [200, 112],
  l: [153, 142],
  m: [200, 172],
  n: [153, 196],
  o: [200, 226],
  p: [247, 248],
  q: [247, 197],
  r: [200, 279],
  s: [107, 171],
  t: [293, 225],
}
const original = 'ak kc cm ml lk ln no om ni oh cp pg pe'.split(' ')
// Extra segments follow the same projection as the original.
const additions = 'dm oq hs ls mr mq ot pt'.split(' ')
export const edges = [...original, ...additions]
export function pathFor(bits = 0) {
  let d = 'M' + [...'abcdefghij'].map((k) => points[k].join(',')).join('L') + 'Z'
  edges.forEach(([a, b], i) => {
    if (i < original.length !== Boolean(bits & (1 << i))) d += 'M' + points[a] + 'L' + points[b]
  })
  return d
}
export function glyph(bits = 0, color = 'currentColor') {
  return (
    '<svg viewBox="40 40 320 320" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="' +
    color +
    '" stroke-width="19" stroke-linejoin="miter" aria-hidden="true"><path d="' +
    pathFor(bits) +
    '"/></svg>'
  )
}

// Separate SVG strokes let us draw and erase the actual mutated edges.
export function edgeDrawing(from, mixed, child, split, progress) {
  const outline = pathFor(0).split('Z')[0] + 'Z'
  const paths = edges.map(([a, b], i) => {
    const bit = 1 << i
    const present = (gene) => Number(i < original.length !== Boolean(gene & bit))
    const start = present(from),
      crossed = present(mixed),
      end = present(child)
    const lerp = (lo, hi, u) => lo + (hi - lo) * Math.min(1, Math.max(0, u))
    const length =
      progress < 0.5
        ? lerp(start, crossed, progress * 2)
        : lerp(crossed, end, (progress - 0.5) * 2.8 - i * 0.018)
    const d = 'M' + points[a] + 'L' + points[b]
    const changed = crossed !== end
    const color = progress > 0.5 && changed ? '#fff' : split & bit ? '#ff3184' : '#ff98c8'
    const ghost =
      changed && !end && progress > 0.55
        ? '<path d="' +
          d +
          '" stroke="#ffabbd" stroke-dasharray="6 8" stroke-width="6" opacity=".7"/>'
        : ''
    return (
      ghost +
      '<path d="' +
      d +
      '" stroke="' +
      color +
      '" pathLength="1" stroke-dasharray="' +
      length +
      ' 2"/>'
    )
  })
  return (
    '<svg viewBox="40 40 320 320" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="19"><path d="' +
    outline +
    '"/>' +
    paths.join('') +
    '</svg>'
  )
}
