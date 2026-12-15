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
