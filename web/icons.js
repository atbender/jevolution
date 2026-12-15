const icons = {
  hunt: '<path d="M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4"/><circle cx="12" cy="12" r="4"/>',
  evolve: '<path d="M4 2c0 10 16 10 16 20M20 2c0 10-16 10-16 20M5 5h14M5 19h14M8 8h8m-8 8h8"/>',
  play: '<path d="M7 6h10c3 0 4 5 5 11 .4 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.4 1-4-2C3 11 4 6 7 6Z"/><path d="M6 11h4M8 9v4m7-1h.1m2.3-2h.1"/>',
  go: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  prev: '<path d="m15 6-6 6 6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  off: '<path d="M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m-5 0 5-5"/>',
  on: '<path d="M3 9h4l5-4v14l-5-4H3Zm13 0a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5-.1C14.5 11 12 11 12 13m0 3h.01"/>',
  code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/>',
  arrow: '<path d="M6 18 18 6M6 6h12v12"/>',
  start: '<path d="m7 4 12 8-12 8Z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  replay: '<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>',
  check: '<path d="m5 12 5 5L20 6"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 4V2m0 12 3-3"/>',
}
export const icon = (name) =>
  '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[name] +
  '</svg>'
