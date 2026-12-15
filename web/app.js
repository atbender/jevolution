import { icon } from './icons.js'
import { lineage } from './lineage.js'
import { glyph, edgeDrawing } from './glyph.js'
import { sculpture } from './art.js'
import { changes } from '../evolution.js'
import leagues from '../data/league.json'
import extra from '../data/races.json'
import { scoreRound, summarize, seconds } from './race.js'
import hunt from '../data/fourier.json'
import { showSpectrum, spectrumFrame } from './frequency.js'

const $ = (s) => document.querySelector(s)
const stage = $('#stage'),
  dialog = $('#dialog')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const pad = (n) => String(n).padStart(2, '0')
const letter = (i) => String.fromCharCode(65 + i)
const pct = (n) => Math.round(n * 100) + '%'
const title = (s) => s[0].toUpperCase() + s.slice(1)
const action = (text, id, ico = 'go', cls = 'primary') =>
  '<button class="btn ' + cls + '" data-do="' + id + '">' + text + icon(ico) + '</button>'
const route = (text, id, ico = 'go', cls = 'primary') =>
  action(text, id, ico, cls).replace('data-do', 'data-go')
const tag = (s) => '<div class="kicker"><i></i>' + s + '</div>'
const metric = (label, val) =>
  '<div class="metric"><small>' + label + '</small><strong>' + val + '</strong></div>'
let current = 'home',
  cleanup = () => {},
  handlers = {},
  series = 1,
  sound = false,
  audio,
  timer
const tracks = [...leagues, ...extra]
let track = series
const allGames = leagues.flatMap((l) => l.generations)
const grids = tracks.flatMap((t) => t.generations)
const hits = (mode) =>
  (mode === 'arena' ? grids : allGames).filter((g) => g.board[g[mode].index] === 0).length
const getSeries = () => leagues[series].generations
const labels = ['hunt', 'evolve', 'play']
$('nav').innerHTML = labels
  .map(
    (v) =>
      '<button data-go="' +
      v +
      '">' +
      icon(v === 'play' ? 'timer' : v) +
      (v === 'play' ? 'Race' : title(v)) +
      '</button>',
  )
  .join('')
$('#info').innerHTML = icon('info')
$('#sound').innerHTML = icon('off')
$('#byline').innerHTML = glyph() + '<span>Powered by <b>Jev 1.14</b></span>'
$('#source').innerHTML = icon('code') + 'Source code' + icon('arrow')
function tone(freq = 530, len = 0.12, offset = 0) {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') audio.resume()
  const oscillator = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime + offset
  oscillator.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + len)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(now)
  oscillator.stop(now + len)
}
function notify(msg) {
  clearTimeout(timer)
  $('#notice').textContent = msg
  timer = setTimeout(() => ($('#notice').textContent = ''), 2400)
}
function about() {
  dialog.innerHTML =
    '<button class="round close" aria-label="Close" data-do="close">' +
    icon('close') +
    '</button>' +
    tag('Behind Jevolution') +
    '<h2>How it works</h2>' +
    '<h3>01 &nbsp; Hunt</h3><p>Count enclosed spaces, then use a Fourier transform to rank the ten surviving shapes. Jev picks from four finalists in both orders.</p>' +
    '<h3>02 &nbsp; Evolve</h3><p>We alter lines in the mark. Jev picks the closest fake from eight. The top three by probability pass on their traits. Five generations, four independent series.</p>' +
    '<h3>03 &nbsp; Race</h3><p>First correct pick wins a point. One guess each. Two misses or identical correct times earn no points. Your clock runs from grid reveal to selection. Jev’s clock replays the recorded OpenRouter round trip, including network latency. Jev scored ' +
    hits('arena') +
    '/' +
    grids.length +
    ' on grids. It scored ' +
    hits('game') +
    '/' +
    allGames.length +
    ' when shown separate icons in the four original series.</p>' +
    '<p>All decisions are recorded. Replays are paced for viewing. No live API calls or tracking.</p><a class="link" href="https://x.com/prodnotgod/status/2132626327610278035" target="_blank" rel="noopener">Original challenge ' +
    icon('arrow') +
    '</a>'
  dialog.showModal()
}
$('#info').onclick = about
$('#sound').onclick = () => {
  sound = !sound
  $('#sound').setAttribute('aria-pressed', sound)
  $('#sound').innerHTML = icon(sound ? 'on' : 'off')
  if (sound) tone(790)
}
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-go],[data-do]')
  if (!btn || btn.disabled) return
  tone(490, 0.06)
  if (btn.dataset.go) navigate(btn.dataset.go)
  else if (btn.dataset.do === 'close') dialog.close()
  else handlers[btn.dataset.do]?.(btn, e)
})
function navigate(name) {
  if (name === 'play' && current === 'evolve') track = series
  if (!labels.includes(name) && !/^play-[0-9]{2}$/.test(name)) name = 'home'
  if (location.hash !== '#' + name) {
    try {
      history.pushState(null, '', '#' + name)
    } catch {}
  }
  show(name)
}
function show(name) {
  const linked = name.match(/^play-([0-9]{2})$/)
  if (linked && +linked[1] > 0 && +linked[1] <= tracks.length) {
    track = Number(linked[1]) - 1
    name = 'play'
  }
  cleanup()
  cleanup = () => {}
  handlers = {}
  current = labels.includes(name) ? name : 'home'
  document.body.dataset.view = current
  document.querySelectorAll('nav button').forEach((b) => {
    if (b.dataset.go === current) b.setAttribute('aria-current', 'page')
    else b.removeAttribute('aria-current')
  })
  stage.replaceChildren()
  ;({ home, hunt: runHunt, evolve, play })[current]()
  window.scrollTo(0, 0)
}
window.addEventListener('hashchange', () => show(location.hash.slice(1)))
function home() {
  stage.innerHTML =
    '<section class="home enter"><div class="hero-copy">' +
    tag('Human vs. AI') +
    '<h1>Can you <br>beat <em>Jev?</em></h1>' +
    '<p>Jev found the hidden logo, then helped breed fakes that fooled it. Can you spot the original faster?</p>' +
    '<div class="actions">' +
    route('Start the hunt', 'hunt') +
    route('Race Jev', 'play', 'timer', 'secondary') +
    '</div></div>' +
    '<div class="art" aria-hidden="true"><canvas></canvas></div></section>'
  cleanup = sculpture($('.art canvas'), still)
}

function runHunt() {
  stage.innerHTML =
    '<section class="scene enter"><div class="copy">' +
    tag('01 / Hunt') +
    '<h2>One hidden <br><em>logo.</em></h2><p id="narrate" aria-live="polite"></p>' +
    '<div class="readings" id="reading"></div><div class="actions" id="forward"></div></div>' +
    '<div class="lab"><div class="lab-head"><span><i class="light"></i> Hunt replay</span><span id="phase"></span></div>' +
    '<div class="field"><canvas width="1671" height="941" aria-label="Original logo puzzle and matching candidates"></canvas></div>' +
    '<div class="player"><button class="round" data-do="toggle" aria-label="Pause"></button><input type="range" min="0" max="1000" value="0" aria-label="Hunt progress"><small id="clock"></small><button class="round" data-do="finish" aria-label="Skip to match">' +
    icon('next') +
    '</button></div></div></section>'
  const canvas = $('.field canvas'),
    ctx = canvas.getContext('2d'),
    img = new Image()
  const total = 13,
    slider = $('.player input'),
    btn = $('[data-do=toggle]')
  img.src = PUZZLE
  const crops = CROPS.map((data) => {
    const i = new Image()
    i.src = 'data:image/png;base64,' + data
    return i
  })
  const { left, top, width, height } = hunt.match,
    x = left + width / 2,
    y = top + height / 2
  const [first, second] = hunt.rounds
  let elapsed = 0,
    playing = !still,
    last = performance.now(),
    frame,
    phase = -1,
    ready = false,
    dead = false
  const messages = [
    'First, separate the pink shapes from the background of the original puzzle.',
    'Counting enclosed spaces cuts 1,542 shapes down to ten. Now compare their frequency patterns.',
    'A Fourier transform turns each shape into a map of repeating patterns. The four closest maps advance.',
    'Jev compares the finalists with the reference. We reverse their order and ask again.',
    'Both passes picked the same 21 × 28 pixel mark. Now let’s make it harder.',
  ]
  const toggle = () => {
    btn.innerHTML = icon(playing ? 'pause' : elapsed >= total ? 'replay' : 'start')
    btn.setAttribute('aria-label', playing ? 'Pause' : elapsed >= total ? 'Replay' : 'Resume')
  }
  const paint = () => {
    if (!ready) return
    const next = elapsed < 2.4 ? 0 : elapsed < 4.3 ? 1 : elapsed < 8.3 ? 2 : elapsed < 10.6 ? 3 : 4
    if (next !== phase) {
      phase = next
      tone(300 + phase * 180)
      $('#phase').textContent = [
        'Scan',
        'Shape filter',
        'Fourier spectrum',
        'Jev compares',
        'Match found',
      ][phase]
      $('#narrate').textContent = messages[phase]
      $('#reading').innerHTML = [
        metric('Regions', '1,542') + metric('Target', glyph()),
        metric('Survivors', 10) + metric('Regions', '1,542'),
        metric('Spectrum', '32 × 32') + metric('Finalists', 4),
        metric('Pass 01', first.choice) + metric('Pass 02', second.choice),
        metric('Probability', pct(first.probabilities[first.choice])) +
          metric('Center', Math.round(x) + ', ' + Math.round(y)),
      ][phase]
      $('#forward').innerHTML =
        (phase === 4
          ? route('Evolve the fakes', 'evolve')
          : action('Skip to match', 'finish', 'go', 'secondary')) +
        action('Fourier lab', 'scope', 'hunt', 'secondary')
    }
    const w = canvas.width,
      h = canvas.height
    ctx.fillStyle = '#08060a'
    ctx.fillRect(0, 0, w, h)
    if (phase === 2) {
      const u = (elapsed - 4.3) / 4
      spectrumFrame(ctx, Math.max(0, Math.ceil((0.75 - u) * 12)), Math.min(1, u * 5))
    } else if (phase === 3) {
      const u = (elapsed - 8.3) / 2.3
      for (let i = 0; i < crops.length; i++) {
        const xx = i * 397 + 111,
          yy = 300
        const win = i === first.index && u > 0.44
        ctx.strokeStyle = win ? '#ff3184' : '#37323c'
        ctx.lineWidth = win ? 6 : 2
        ctx.strokeRect(xx, yy, 240, 240)
        ctx.globalAlpha = win || u < 0.44 ? 1 : 0.35
        ctx.drawImage(crops[i], xx + 20, yy + 20, 200, 200)
        ctx.fillStyle = win ? '#ff3184' : '#ccc'
        ctx.font = '30px monospace'
        ctx.fillText(
          letter(i) + (u > 0.44 ? '  ' + pct(first.probabilities[letter(i)]) : ''),
          xx + 24,
          yy + 292,
        )
        ctx.globalAlpha = 1
      }
    } else {
      const z = Math.min(1, Math.max(0, (elapsed - 10.6) / 1.9))
      const zoom = 1 + 10 * (z * z * (3 - 2 * z))
      ctx.save()
      ctx.translate(w / 2 + (x - w / 2) / zoom, h / 2 + (y - h / 2) / zoom)
      ctx.scale(zoom, zoom)
      ctx.translate(-x, -y)
      ctx.drawImage(img, 0, 0)
      if (phase === 0) {
        const scan = (w * elapsed) / 2.4
        ctx.fillStyle = '#08060abe'
        ctx.fillRect(scan, 0, w, h)
        ctx.fillStyle = '#ffb1d6'
        ctx.fillRect(scan, 0, 4, h)
      } else {
        ctx.fillStyle = '#08060ad9'
        ctx.fillRect(0, 0, w, h)
        const boxes = phase === 4 ? [hunt.match] : FILTERED_BOXES
        for (const b of boxes) {
          const xx = b.left - 4,
            yy = b.top - 4,
            bw = b.width + 8,
            bh = b.height + 8
          ctx.drawImage(img, xx, yy, bw, bh, xx, yy, bw, bh)
          ctx.strokeStyle = '#fff'
          ctx.lineWidth = phase === 4 ? 3 / zoom : 2.4
          ctx.strokeRect(xx - 2, yy - 2, bw + 4, bh + 4)
        }
      }
      ctx.restore()
    }
    slider.value = Math.round((1000 * elapsed) / total)
    slider.style.setProperty('--filled', slider.value / 10 + '%')
    $('#clock').textContent = '0:' + pad(Math.floor(elapsed)) + ' / 0:13'
  }
  function tick(time) {
    if (dead) return
    if (playing && ready) {
      elapsed = Math.min(total, elapsed + Math.max(0, time - last) / 1000)
      if (elapsed >= total) {
        playing = false
        toggle()
      }
      paint()
    }
    last = time
    frame = requestAnimationFrame(tick)
  }
  function seek(t) {
    playing = false
    elapsed = t
    toggle()
    paint()
  }
  handlers.finish = () => seek(total)
  handlers.scope = () => {
    seek(elapsed)
    showSpectrum(dialog)
  }
  handlers.toggle = () => {
    if (elapsed >= total) elapsed = 0
    playing = !playing
    toggle()
  }
  slider.oninput = () => seek((total * Number(slider.value)) / 1000)
  toggle()
  Promise.all([img, ...crops].map((i) => i.decode())).then(() => {
    if (dead) return
    ready = true
    paint()
    last = performance.now()
    frame = requestAnimationFrame(tick)
  })
  cleanup = () => {
    dead = true
    cancelAnimationFrame(frame)
  }
}

function evolve() {
  const duration = 4100
  let index = 0,
    elapsed = 0,
    playing = !still,
    last = performance.now(),
    frame,
    final = false,
    story
  stage.innerHTML = `<section class="scene enter labscene"><div class="copy">
    ${tag('02 / Evolve')}<h2 id="storyTitle"></h2><p id="storyText"></p>
    <div class="plot"><small>Jev’s probability for the real logo</small><div id="bars"></div></div>
    <div class="actions">${route('Race Jev', 'play', 'timer')}<span id="reveal"></span></div></div>
    <div class="lab evolution"><div class="lab-head"><span><i class="light"></i><b id="generation"></b></span><select id="series" aria-label="Series">${leagues.map((_, i) => '<option value="' + i + '">Series ' + pad(i + 1) + '</option>').join('')}</select></div>
    <div id="family"></div><div id="population"></div>
    <div class="player"><button data-do="toggle" class="round"></button><div class="steps"></div>
    <button class="round" data-do="prev" aria-label="Previous generation">${icon('prev')}</button><button class="round" data-do="next" aria-label="Next generation">${icon('next')}</button></div></div></section>`
  const picker = $('#series'),
    toggle = $('[data-do=toggle]')
  picker.value = series
  function controls() {
    $('.steps').innerHTML = getSeries()
      .map(
        (_, i) =>
          `<button data-do="step" aria-label="Generation ${i + 1}" data-index="${i}" ${i === index ? 'aria-current="step"' : ''}>${pad(i + 1)}</button>`,
      )
      .join('')
    $('[data-do=prev]').disabled = index === 0
    $('[data-do=next]').disabled = final
    toggle.innerHTML = icon(playing ? 'pause' : final ? 'replay' : 'start')
    toggle.setAttribute(
      'aria-label',
      playing ? 'Pause evolution' : final ? 'Replay evolution' : 'Resume evolution',
    )
    $('.evolution').classList.toggle('paused', !playing)
  }
  function inspect(gene, label, probability) {
    playing = false
    controls()
    const n = changes(gene)
    dialog.innerHTML = `<button class="round close" data-do="close" aria-label="Close">${icon('close')}</button>
    ${tag('Generation ' + pad(index + 1))}<h2>${label}</h2>
    <div class="comparison"><div>${glyph()}Original</div><div>${edgeDrawing(0, 0, gene, -1, 1)}Fake</div></div>
    <p>${n} line ${n === 1 ? 'change' : 'changes'}. White strokes are additions. Dashes mark missing lines.</p>
    <p>${probability}</p>`
    dialog.showModal()
  }
  function drawStep() {
    const list = getSeries(),
      g = list[index],
      row = story[index]
    const answer = g.board.indexOf(0),
      pick = g.arena.index,
      miss = answer !== pick
    const p = (i) => pct(g.arena.probabilities[letter(i)])
    const parentName = (n) => iName(list[index - 1].pool.indexOf(n))
    function iName(i) {
      return 'Fake ' + letter(i)
    }
    const unique = [...new Set(row.from)]
    const copy =
      index === 0
        ? [
            'Make eight <em>fakes.</em>',
            'We change five lines in each copy. Jev ranks the eight lookalikes. The top three become parents.',
          ]
        : row.carried
          ? [
              'Keep the <em>survivors.</em>',
              'The two highest-ranked fakes survive unchanged. This one stays in the running while six others mutate.',
            ]
          : unique.length === 1
            ? [
                'Mutate <em>one line.</em>',
                'Both parents are the same fake. Watch one line change, then Jev judges the new batch.',
              ]
            : [
                'Mix their <em>lines.</em>',
                'Two parents pass on different lines. One more line changes in the offspring. Jev ranks the new fakes.',
              ]
    $('#storyTitle').innerHTML = final
      ? miss
        ? 'Jev picked <em>a fake.</em>'
        : 'Jev got <em>it right.</em>'
      : copy[0]
    $('#storyText').textContent = final
      ? miss
        ? 'Jev gave fake ' +
          letter(pick) +
          ' a ' +
          p(pick) +
          ' chance, ahead of the original at ' +
          p(answer) +
          '. Compare the two to see what fooled it.'
        : 'Jev chose ' +
          letter(answer) +
          ' at ' +
          p(answer) +
          '. Try series 02 or 04 to see a fake win.'
      : copy[1]
    $('#generation').textContent = final ? 'Final grid' : 'Generation ' + pad(index + 1) + ' / 05'
    $('#bars').innerHTML = list
      .map((item, i) => {
        const v = item.arena.probabilities[letter(item.board.indexOf(0))]
        return `<div class="bar ${i === index ? 'active' : ''}"><span>${i <= index ? pct(v) : '·'}</span><i style="--height:${i <= index ? pct(v) : '0%'}"></i><small>G${i + 1}</small></div>`
      })
      .join('')
    $('#reveal').innerHTML = final
      ? action('Replay', 'restart', 'replay', 'secondary')
      : action('Final grid', 'final', 'go', 'secondary')
    const family = $('#family')
    if (final) {
      family.innerHTML =
        '<div class="lastGrid">' +
        g.board
          .map(
            (gene, i) =>
              `<div class="${i === answer ? 'trueMark' : i === pick ? 'falseMark' : ''}">${glyph(gene)}<small>${letter(i)}</small>${i === pick || i === answer ? '<b>' + (i === answer ? (miss ? 'Original' : 'Jev ✓') : 'Jev ×') + '</b>' : ''}</div>`,
          )
          .join('') +
        '</div>'
      $('#population').innerHTML =
        `<button class="compareLink" data-do="compare">${icon('hunt')} Compare ${miss ? 'Jev’s pick' : 'the closest fake'} with the original</button>`
      handlers.compare = () => {
        const fake = miss ? pick : g.board.indexOf(g.pool[g.fitness.index])
        inspect(
          g.board[fake],
          'Grid ' + letter(fake),
          'On this grid, Jev gave the fake ' + p(fake) + ' and the original ' + p(answer) + '.',
        )
      }
    } else {
      family.innerHTML = `<div class="pedigree"><div class="parents">${unique.map((n) => `<div>${glyph(n)}<small>${index ? parentName(n) : 'Original'}</small></div>`).join('')}</div>
        <svg class="paths" viewBox="0 0 160 200" preserveAspectRatio="none" fill="none">${unique.map((_, i) => `<path d="M0 ${unique.length === 1 ? 100 : i ? 150 : 50} C80 ${unique.length === 1 ? 100 : i ? 150 : 50},65 100,160 100" stroke="${i ? '#ff98c8' : '#ff3184'}" stroke-width="2"/>`).join('')}</svg>
        <div class="offspring"><div id="child"></div><small>${iName(g.pool.indexOf(row.child))} · ${changes(row.child)} ${changes(row.child) === 1 ? 'edit' : 'edits'}</small></div></div>
        <div class="legend"><span id="process"></span><span>Jev’s top pick &nbsp;<b>${letter(g.fitness.index)}</b></span></div>`
      $('#population').innerHTML =
        '<div class="offspringList">' +
        g.pool
          .map(
            (gene, i) =>
              `<button data-do="inspect" data-gene="${i}" class="${gene === row.child ? 'focusGene' : ''}" aria-label="Compare fake ${letter(i)} with original">${glyph(gene)}<small>${letter(i)}</small></button>`,
          )
          .join('') +
        '</div>'
    }
    controls()
    drawFrame()
  }
  let lastProgress = -1
  function drawFrame() {
    if (final) return
    const row = story[index]
    const u = still ? 1 : Math.min(1, Math.max(0, (elapsed - 300) / 2550))
    const progress = index === 0 ? 0.5 + u * 0.5 : u
    if (lastProgress === progress && $('#child svg')) return
    lastProgress = progress
    $('#child').innerHTML = edgeDrawing(row.from[0], row.mixed, row.child, row.split, progress)
    $('#process').textContent = row.carried
      ? 'Kept unchanged'
      : u >= 1
        ? 'Tap a fake to inspect'
        : index && u < 0.5
          ? 'Combining parent lines'
          : 'Changing lines'
  }
  function go(n, run = false) {
    final = n >= 5
    index = Math.min(n, 4)
    playing = run && !final
    elapsed = run ? 0 : duration * 0.78
    last = performance.now()
    drawStep()
  }
  function tick(now) {
    if (playing && !document.hidden) {
      elapsed += Math.min(100, Math.max(0, now - last))
      if (elapsed >= duration) {
        go(index + 1, true)
        tone(final ? 910 : 380 + index * 75)
      } else drawFrame()
    }
    last = now
    frame = requestAnimationFrame(tick)
  }
  function start() {
    story = lineage(leagues[series])
    go(0, !still)
  }
  picker.onchange = () => {
    series = +picker.value
    start()
  }
  handlers.restart = () => go(0, true)
  handlers.final = () => go(5)
  handlers.toggle = () => {
    if (final) return go(0, true)
    playing = !playing
    last = performance.now()
    controls()
  }
  handlers.next = () => go(index + 1)
  handlers.prev = () => go(final ? 4 : index - 1)
  handlers.step = (b) => go(+b.dataset.index)
  handlers.inspect = (b) => {
    const i = +b.dataset.gene,
      g = getSeries()[index]
    inspect(
      g.pool[i],
      'Fake ' + letter(i),
      'Jev assigned it ' +
        pct(g.fitness.probabilities[letter(i)]) +
        ' in the choice among eight fakes.',
    )
  }
  start()
  frame = requestAnimationFrame(tick)
  cleanup = () => cancelAnimationFrame(frame)
}

function play() {
  const answers = []
  let frame, deck
  const stop = () => cancelAnimationFrame(frame)
  cleanup = stop
  function intro() {
    deck = tracks[track].generations
    stage.innerHTML = `<section class="scene enter"><div class="copy">
      ${tag('03 / Race')}<h2>Race <em>Jev.</em></h2>
      <p>Find the real logo first to win the round. One guess each. If Jev finishes first, keep looking to compare times.</p>
      <div class="readings">${metric('Rounds', pad(deck.length))}
      <label class="metric"><small>Series</small><select id="track" aria-label="Race series">${tracks.map((_, i) => '<option value="' + i + '">' + pad(i + 1) + ' / ' + pad(tracks.length) + '</option>').join('')}</select></label></div>
      <div class="actions">${action('Start race', 'begin', 'start')}${action('Switch series', 'switch', 'replay', 'secondary')}</div></div>
      <div class="lab ref"><div class="lab-head"><span><i class="light"></i> Remember this mark</span><span>TypeSafe</span></div><div class="mark">${glyph()}</div>
      <div class="legend"><span>${grids.length} grids</span><span>Jev uses recorded response times</span></div></div></section>`
    $('#track').value = track
    $('#track').onchange = (e) => selectTrack(+e.target.value)
  }
  function selectTrack(n) {
    track = n
    try {
      history.replaceState(null, '', '#play-' + pad(track + 1))
    } catch {}
    intro()
  }
  const lane = (id, label) =>
    `<div class="lane" id="${id}"><div><b>${label}</b><small>Ready</small></div><strong>0.000 s</strong></div>`
  function round() {
    stop()
    const index = answers.length,
      g = deck[index],
      aiMs = g.arena.elapsedMs
    const aiRight = g.board[g.arena.index] === 0
    let start,
      choice,
      jevDone = false,
      selectedMs
    handlers.continue = null
    stage.innerHTML = `<section class="scene game"><div class="copy">
      ${tag('Round ' + pad(index + 1) + ' / ' + pad(deck.length))}
      <h2 id="verdict" aria-live="polite">Get ready.</h2>
      <div class="reference">${glyph()}<div><small>Reference</small><p id="outcome">Watch for the lights.</p></div></div>
      <div class="lanes">${lane('human', 'You')}${lane('model', 'Jev')}</div>
      <div class="actions" id="next"></div></div>
      <div class="lab"><div class="lab-head"><span><i class="light"></i> Series ${pad(track + 1)}</span><span id="points"></span></div>
      <div class="board ready"><div class="lights" aria-hidden="true"><i></i><i></i><i></i></div>
      ${g.board.map((gene, i) => `<button disabled class="tile" aria-label="Select ${letter(i)}" data-do="pick" data-index="${i}">${glyph(gene)}<small>${letter(i)}</small></button>`).join('')}</div></div></section>`
    const board = $('.board'),
      tiles = [...board.querySelectorAll('.tile')]
    const human = $('#human strong'),
      model = $('#model strong')
    const announce = (title, detail) => {
      $('#verdict').textContent = title
      $('#outcome').textContent = detail
    }
    function scoreboard(early = 0) {
      const [u, j] = summarize(answers)
      $('#points').textContent = 'You ' + u.wins + '  /  ' + (j.wins + early) + ' Jev'
    }
    function mark(id, ok) {
      $(id + ' small').textContent = ok ? 'Found' : 'Miss'
      $(id).classList.add(ok ? 'found' : 'miss')
    }
    function jevFinish() {
      jevDone = true
      model.textContent = seconds(aiMs)
      mark('#model', aiRight)
      if (choice === undefined) {
        tone(aiRight ? 720 : 210, 0.15)
        if (aiRight) scoreboard(1)
        announce(
          aiRight ? 'Jev found it!' : 'Jev missed!',
          aiRight ? 'Keep looking. Your clock is still running.' : 'You can still win this round.',
        )
      }
    }
    function settle() {
      stop()
      const a = scoreRound(g, choice, selectedMs)
      answers.push(a)
      const verdict =
        a.winner === 'you'
          ? 'You won!'
          : a.winner === 'ai'
            ? 'Jev won.'
            : a.you
              ? 'Dead heat.'
              : 'Both missed.'
      const detail =
        a.you && a.ai
          ? a.winner
            ? (a.winner === 'you' ? 'You were ' : 'Jev was ') +
              seconds(Math.abs(a.ms - a.aiMs)) +
              ' faster.'
            : 'Same time to the millisecond.'
          : 'You picked ' +
            letter(a.pick) +
            '. Jev picked ' +
            letter(a.jev) +
            '. Original: ' +
            letter(a.answer) +
            '.'
      announce(verdict, detail)
      scoreboard()
      tiles.forEach((t, i) => {
        t.classList.toggle('correct', i === a.answer)
        t.classList.toggle('wrong', i !== a.answer && (i === choice || i === a.jev))
        if (i === a.jev || i === choice)
          t.insertAdjacentHTML(
            'beforeend',
            '<b>' +
              (i === a.jev && i === choice ? 'You + Jev' : i === a.jev ? 'Jev' : 'You') +
              '</b>',
          )
        if (i === a.answer) t.insertAdjacentHTML('beforeend', icon('check'))
      })
      const more = answers.length < deck.length
      $('#next').innerHTML = action(more ? 'Next round' : 'See results', 'continue')
      handlers.continue = more ? round : finish
      $('#next button').focus({ preventScroll: true })
    }
    scoreboard()
    const lights = Array.from(board.querySelectorAll('.lights i'))
    const readyTime = performance.now()
    function tick() {
      const now = performance.now()
      if (start === undefined) {
        const count = Math.floor((now - readyTime) / 300)
        if (count < 3) {
          lights[count].classList.add('lit')
          frame = requestAnimationFrame(tick)
          return
        }
        board.classList.remove('ready')
        $('.lights').remove()
        tiles.forEach((t) => (t.disabled = false))
        announce('Go!', 'Find the exact match.')
        $('#human small').textContent = $('#model small').textContent = 'Searching'
        start = now
        tone(800, 0.1)
      }
      const ms = Math.round(now - start)
      if (choice === undefined) human.textContent = seconds(ms)
      if (ms >= aiMs) {
        if (!jevDone) jevFinish()
        if (choice !== undefined) return settle()
        // When only the human is searching, keep the human timer running.
      } else model.textContent = seconds(ms)
      frame = requestAnimationFrame(tick)
    }
    handlers.pick = (button, event) => {
      if (start === undefined || choice !== undefined) return
      choice = +button.dataset.index
      selectedMs = Math.round(Math.max(0, event.timeStamp - start))
      human.textContent = seconds(selectedMs)
      const correct = g.board[choice] === 0
      mark('#human', correct)
      tone(correct ? 740 : 190, 0.2)
      tiles.forEach((t) => (t.disabled = true))
      button.classList.add('locked')
      if (!jevDone && selectedMs >= aiMs) jevFinish()
      if (jevDone) return settle()
      announce(correct ? 'You found it!' : 'You missed.', 'Waiting for Jev’s pick…')
    }
    frame = requestAnimationFrame(tick)
  }
  function finish() {
    const [you, jev] = summarize(answers)
    const line =
      you.wins > jev.wins ? 'You beat Jev!' : you.wins === jev.wins ? 'It’s a draw.' : 'Jev wins.'
    let best
    try {
      const key = 'jevolution-race-best-' + track
      best = JSON.parse(localStorage.getItem(key))
      if (
        !best ||
        best.wins < you.wins ||
        (best.wins === you.wins &&
          (best.hits < you.hits || (best.hits === you.hits && best.total > you.total)))
      ) {
        best = you
        localStorage.setItem(key, JSON.stringify(best))
      }
    } catch {}
    const cell = (a, k, ms) =>
      `<td class="${a[k] ? '' : 'bad'}">${a[k] ? seconds(ms) : 'Miss · ' + seconds(ms)}</td>`
    stage.innerHTML = `<section class="scene enter"><div class="copy">${tag('Series ' + pad(track + 1) + ' complete')}
      <h2>${line}</h2><p>You found ${you.hits} of ${deck.length} originals. Jev found ${jev.hits}. The first correct pick won each round.</p>
      <div class="actions">${action('Next race', 'again', 'go')}${action('Copy score', 'share', 'copy', 'secondary')}</div></div>
      <div class="lab scorecard"><div class="lab-head"><span>Rounds won</span><span>Series ${pad(track + 1)}</span></div>
      <div class="tally"><span>You <strong>${you.wins}</strong></span><i>vs</i><span>Jev <strong>${jev.wins}</strong></span></div>
      <table><thead><tr><th>Round</th><th>You</th><th>Jev</th><th>Winner</th></tr></thead>
      <tbody>${answers.map((a, i) => `<tr><td>${pad(i + 1)}</td>${cell(a, 'you', a.ms)}${cell(a, 'ai', a.aiMs)}<td>${a.winner === 'you' ? 'You' : a.winner === 'ai' ? 'Jev' : '—'}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th>Total</th><td>${seconds(you.total)}</td><td>${seconds(jev.total)}</td><td></td></tr></tfoot></table>
      ${best ? '<div class="legend">Series best · ' + Number(best.wins) + ' wins · ' + Number(best.hits) + ' correct · ' + seconds(best.total) + '</div>' : ''}</div></section>`
    handlers.share = async () => {
      const msg =
        'Jevolution · Series ' +
        pad(track + 1) +
        ' — I won ' +
        you.wins +
        ' rounds to Jev’s ' +
        jev.wins +
        '. ' +
        you.hits +
        '/' +
        deck.length +
        ' correct in ' +
        seconds(you.total) +
        '. Can you beat Jev? https://atbender.github.io/jevolution/#play-' +
        pad(track + 1)
      try {
        await navigator.clipboard.writeText(msg)
        notify('Score copied')
      } catch {
        window.prompt('Copy your score', msg)
      }
    }
  }
  handlers.begin = round
  handlers.switch = () => selectTrack((track + 1) % tracks.length)
  handlers.again = () => navigate('play-' + pad(((track + 1) % tracks.length) + 1))
  intro()
}
show(location.hash.slice(1))
