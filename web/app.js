import { icon } from './icons.js'
import { glyph } from './glyph.js'
import { sculpture } from './art.js'
import { changes } from '../evolution.js'
import leagues from '../data/league.json'
import hunt from '../result.json'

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
const allGames = leagues.flatMap((l) => l.generations)
const hits = (mode) => allGames.filter((g) => g.board[g[mode].index] === 0).length
const getSeries = () => leagues[series].generations
const labels = ['hunt', 'evolve', 'play']
$('nav').innerHTML = labels
  .map((v) => '<button data-go="' + v + '">' + icon(v) + title(v) + '</button>')
  .join('')
$('#info').innerHTML = icon('info')
$('#sound').innerHTML = icon('off')
$('#byline').innerHTML = glyph() + '<span>Powered by <b>Jev 1.14</b></span>'
$('#source').href = SOURCE_ZIP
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
    '<h3>01 &nbsp; Hunt</h3><p>Code filters the original puzzle by counting enclosed spaces. Jev compares ten finalists with the TypeSafe mark, then checks them again in reverse order.</p>' +
    '<h3>02 &nbsp; Evolve</h3><p>We alter lines in the mark. Jev picks the closest fake from eight. The top three by probability pass on their traits. Five generations, four independent series.</p>' +
    '<h3>03 &nbsp; Play</h3><p>Find the original in each grid. One point per correct pick. Time tracks your personal best. Ties stand. Jev played these same grids through OpenRouter and scored ' +
    hits('arena') +
    '/' +
    allGames.length +
    '. It scored ' +
    hits('game') +
    '/' +
    allGames.length +
    ' when shown separate icons.</p>' +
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
  else handlers[btn.dataset.do]?.(btn)
})
function navigate(name) {
  if (!labels.includes(name)) name = 'home'
  if (location.hash !== '#' + name) {
    try {
      history.pushState(null, '', '#' + name)
    } catch {}
  }
  show(name)
}
function show(name) {
  const linked = name.match(/^play-0([1-4])$/)
  if (linked) {
    series = Number(linked[1]) - 1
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
    '<p>Jev found one hidden logo. Now it’s evolving lookalikes to fool itself. Can you spot the real one?</p>' +
    '<div class="actions">' +
    route('Start the hunt', 'hunt') +
    route('Play now', 'play', 'play', 'secondary') +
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
  const total = 9,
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
    'Count the spaces enclosed by each shape. Only ten look enough like the TypeSafe mark to move on.',
    'Jev compares the finalists with the reference. We reverse their order and ask again.',
    'Both passes picked the same 21 × 28 pixel mark. Now let’s make it harder.',
  ]
  const toggle = () => {
    btn.innerHTML = icon(playing ? 'pause' : elapsed >= total ? 'replay' : 'start')
    btn.setAttribute('aria-label', playing ? 'Pause' : elapsed >= total ? 'Replay' : 'Resume')
  }
  const paint = () => {
    if (!ready) return
    const next = elapsed < 2.4 ? 0 : elapsed < 4.3 ? 1 : elapsed < 6.6 ? 2 : 3
    if (next !== phase) {
      phase = next
      tone(300 + phase * 180)
      $('#phase').textContent = ['Scan', 'Filter', 'Compare', 'Match found'][phase]
      $('#narrate').textContent = messages[phase]
      $('#reading').innerHTML = [
        metric('Regions', '1,542') + metric('Target', glyph()),
        metric('Finalists', 10) + metric('Regions', '1,542'),
        metric('Pass 01', first.choice) + metric('Pass 02', second.choice),
        metric('Probability', pct(first.probabilities[first.choice])) +
          metric('Center', Math.round(x) + ', ' + Math.round(y)),
      ][phase]
      $('#forward').innerHTML =
        phase === 3
          ? route('Evolve the fakes', 'evolve')
          : action('Skip to match', 'finish', 'go', 'secondary')
    }
    const w = canvas.width,
      h = canvas.height
    ctx.fillStyle = '#08060a'
    ctx.fillRect(0, 0, w, h)
    if (phase === 2) {
      const u = (elapsed - 4.3) / 2.3
      for (let i = 0; i < crops.length; i++) {
        const xx = (i % 5) * 311 + 94,
          yy = Math.floor(i / 5) * 360 + 140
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
      const z = Math.min(1, Math.max(0, (elapsed - 6.6) / 1.9))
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
        const boxes = phase === 3 ? [hunt.match] : first.boxes
        for (const b of boxes) {
          const xx = b.left - 4,
            yy = b.top - 4,
            bw = b.width + 8,
            bh = b.height + 8
          ctx.drawImage(img, xx, yy, bw, bh, xx, yy, bw, bh)
          ctx.strokeStyle = '#fff'
          ctx.lineWidth = phase === 3 ? 3 / zoom : 2.4
          ctx.strokeRect(xx - 2, yy - 2, bw + 4, bh + 4)
        }
      }
      ctx.restore()
    }
    slider.value = Math.round((1000 * elapsed) / total)
    slider.style.setProperty('--filled', slider.value / 10 + '%')
    $('#clock').textContent = '0:' + pad(Math.floor(elapsed)) + ' / 0:09'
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
  let index = 0,
    auto = !still,
    interval
  stage.innerHTML =
    '<section class="scene enter"><div class="copy">' +
    tag('02 / Evolve') +
    '<h2>Breed better <br><em>fakes.</em></h2><p>Jev picks the closest lookalikes. Their lines get mixed and mutated to create the next generation.</p>' +
    '<div class="readings" id="reading"></div><div class="actions">' +
    route('Challenge Jev', 'play') +
    '</div></div>' +
    '<div class="lab evolution"><div class="lab-head"><span><i class="light"></i> Evolution replay</span><select id="series" aria-label="Series">' +
    leagues.map((l, i) => '<option value="' + i + '">Series ' + pad(i + 1) + '</option>').join('') +
    '</select></div>' +
    '<div id="population"></div><div id="trend" class="legend"></div><div class="player"><button data-do="toggle" class="round"></button><div class="steps"></div>' +
    '<button class="round" data-do="prev" aria-label="Previous generation">' +
    icon('prev') +
    '</button><button class="round" data-do="next" aria-label="Next generation">' +
    icon('next') +
    '</button></div></div></section>'
  const picker = $('#series')
  picker.value = series
  const toggle = $('[data-do=toggle]')
  function paint() {
    const a = getSeries(),
      g = a[index],
      winner = g.fitness.index
    const fake = g.pool[winner]
    const diff = changes(fake)
    const probability = g.arena.probabilities[letter(g.board.indexOf(0))]
    $('#reading').innerHTML =
      metric('Generation', pad(index + 1) + ' / 05') +
      metric('Best fake', diff + ' edit' + (diff === 1 ? '' : 's'))
    $('#trend').innerHTML =
      '<span>Probability Jev assigned the original on this grid</span><b>' +
      pct(probability) +
      '</b>'
    $('#population').innerHTML =
      '<div class="genes">' +
      g.pool
        .map(
          (gene, i) =>
            '<button data-do="inspect" data-gene="' +
            i +
            '" class="gene ' +
            (i === winner ? 'winner' : '') +
            '" aria-label="Inspect fake ' +
            letter(i) +
            '">' +
            glyph(gene) +
            '<small>' +
            letter(i) +
            ' &nbsp; ' +
            pct(g.fitness.probabilities[letter(i)]) +
            '</small></button>',
        )
        .join('') +
      '</div><div class="legend"><span>Jev’s top pick &nbsp;<b>' +
      letter(winner) +
      '</b></span><span>Tap a fake to compare</span></div>'
    $('.steps').innerHTML = a
      .map(
        (_, i) =>
          '<button data-do="step" aria-label="Generation ' +
          (i + 1) +
          '" data-index="' +
          i +
          '" ' +
          (i === index ? 'aria-current="step"' : '') +
          '>' +
          pad(i + 1) +
          '</button>',
      )
      .join('')
    $('[data-do=prev]').disabled = index === 0
    $('[data-do=next]').disabled = index === a.length - 1
    toggle.innerHTML = icon(auto ? 'pause' : index === 4 ? 'replay' : 'start')
    toggle.setAttribute(
      'aria-label',
      auto ? 'Pause evolution' : index === 4 ? 'Replay evolution' : 'Resume evolution',
    )
  }
  function set(n, run = false) {
    clearInterval(interval)
    index = n
    auto = run && n < 4
    if (auto)
      interval = setInterval(() => {
        tone(405 + 60 * index)
        set(index + 1, true)
      }, 2100)
    paint()
  }
  picker.onchange = () => {
    series = Number(picker.value)
    set(0, !still)
  }
  handlers.toggle = () => set(index === 4 ? 0 : index, !auto)
  handlers.next = () => set(index + 1)
  handlers.prev = () => set(index - 1)
  handlers.step = (b) => set(+b.dataset.index)
  handlers.inspect = (b) => {
    const i = +b.dataset.gene,
      g = getSeries()[index],
      gene = g.pool[i]
    set(index)
    dialog.innerHTML =
      '<button class="round close" data-do="close" aria-label="Close">' +
      icon('close') +
      '</button>' +
      tag('Generation ' + pad(index + 1)) +
      '<h2>Fake ' +
      letter(i) +
      '</h2><div class="comparison"><div>' +
      glyph() +
      'Original</div><div>' +
      glyph(gene) +
      'Fake ' +
      letter(i) +
      '</div></div>' +
      '<p>' +
      changes(gene) +
      ' line ' +
      (changes(gene) === 1 ? 'change' : 'changes') +
      '. Jev gave this variant a ' +
      pct(g.fitness.probabilities[letter(i)]) +
      ' chance of being the closest lookalike among eight fakes.</p>'
    dialog.showModal()
  }
  set(0, auto)
  cleanup = () => clearInterval(interval)
}

function play() {
  let index = 0,
    answers = [],
    started = 0,
    anim,
    locked = true,
    deck = getSeries()
  const stop = () => cancelAnimationFrame(anim)
  cleanup = stop
  function intro() {
    stage.innerHTML =
      '<section class="scene enter"><div class="copy">' +
      tag('03 / Play') +
      '<h2>You vs. <em>Jev</em></h2><p>Find the original in five grids. You and Jev get one point per correct pick. Accuracy wins.</p>' +
      '<div class="readings">' +
      metric('Rounds', '05') +
      metric('Series', pad(series + 1)) +
      '</div><div class="actions">' +
      action('Start game', 'begin', 'start') +
      action('Switch series', 'switch', 'replay', 'secondary') +
      '</div></div>' +
      '<div class="lab ref"><div class="lab-head"><span><i class="light"></i> Memorize the original</span><span>TypeSafe</span></div><div class="mark">' +
      glyph() +
      '</div>' +
      '<div class="legend"><span>Reference stays visible</span><span>Jev plays from replay</span></div></div></section>'
  }
  function round() {
    stop()
    locked = false
    const g = deck[index],
      jev = g.arena.index,
      answer = g.board.indexOf(0)
    stage.innerHTML =
      '<section class="scene game"><div class="copy">' +
      tag('Round ' + pad(index + 1) + ' / 05') +
      '<h2 id="verdict" aria-live="polite">Find the <em>real one.</em></h2><div class="reference">' +
      glyph() +
      '<div><small>Reference</small><p id="outcome">Match every line.</p></div></div>' +
      '<div class="readings" id="scores"></div><div class="actions" id="next"></div></div>' +
      '<div class="lab"><div class="lab-head"><span><i class="light"></i> Generation ' +
      pad(index + 1) +
      '</span><span id="elapsed">0.00 s</span></div>' +
      '<div class="board">' +
      g.board
        .map(
          (gene, i) =>
            '<button class="tile" aria-label="Select ' +
            letter(i) +
            '" data-do="pick" data-index="' +
            i +
            '">' +
            glyph(gene) +
            '<small>' +
            letter(i) +
            '</small></button>',
        )
        .join('') +
      '</div></div></section>'
    const scores = () => {
      $('#scores').innerHTML =
        metric('You', pad(answers.filter((a) => a.you).length)) +
        metric('Jev', pad(answers.filter((a) => a.ai).length))
    }
    scores()
    started = performance.now()
    function tick(now) {
      $('#elapsed').textContent = (Math.max(0, now - started) / 1000).toFixed(2) + ' s'
      anim = requestAnimationFrame(tick)
    }
    anim = requestAnimationFrame(tick)
    handlers.pick = (b) => {
      if (locked) return
      locked = true
      stop()
      const pick = +b.dataset.index,
        you = pick === answer,
        ai = jev === answer,
        ms = performance.now() - started
      answers.push({ you, ai, ms, pick, jev, answer })
      tone(you ? 680 : 190, 0.23)
      if (you) tone(900, 0.25, 0.12)
      const verdict = you
        ? ai
          ? 'Both correct.'
          : 'You beat Jev!'
        : ai
          ? 'Jev got it.'
          : 'Both missed.'
      $('#verdict').textContent = verdict
      $('#elapsed').textContent = (ms / 1000).toFixed(2) + ' s'
      $('#outcome').textContent =
        'You chose ' +
        letter(pick) +
        '. Jev chose ' +
        letter(jev) +
        ' (' +
        pct(g.arena.probabilities[g.arena.choice]) +
        '). The original is ' +
        letter(answer) +
        '.'
      scores()
      document.querySelectorAll('.tile').forEach((t, i) => {
        t.disabled = true
        t.classList.toggle('correct', i === answer)
        t.classList.toggle('wrong', i === pick && !you)
        if (i === jev || i === pick)
          t.insertAdjacentHTML(
            'beforeend',
            '<b>' + (i === jev && i === pick ? 'You + Jev' : i === jev ? 'Jev' : 'You') + '</b>',
          )
        if (i === answer) t.insertAdjacentHTML('beforeend', icon('check'))
      })
      $('#next').innerHTML = action(index < 4 ? 'Next round' : 'See results', 'continue')
      $('#next button').focus({ preventScroll: true })
    }
  }
  function finish() {
    const user = answers.filter((a) => a.you).length,
      ai = answers.filter((a) => a.ai).length
    const elapsed = answers.reduce((n, a) => n + a.ms, 0)
    const time = (elapsed / 1000).toFixed(2)
    const line = user > ai ? 'You beat Jev!' : user === ai ? 'It’s a draw.' : 'Jev wins.'
    let best
    try {
      const key = 'jevolution-best-' + series
      best = JSON.parse(localStorage.getItem(key))
      if (!best || best.user < user || (best.user === user && elapsed < best.elapsed)) {
        best = { user, elapsed }
        localStorage.setItem(key, JSON.stringify(best))
      }
    } catch {}
    stage.innerHTML =
      '<section class="scene enter"><div class="copy">' +
      tag('Series ' + pad(series + 1) + ' complete') +
      '<h2>' +
      line +
      '</h2><p>You spotted ' +
      user +
      ' of 5 originals in ' +
      time +
      ' seconds. Jev found ' +
      ai +
      '.</p>' +
      '<div class="actions">' +
      action('Play again', 'again', 'replay') +
      action('Copy score', 'share', 'copy', 'secondary') +
      '</div></div>' +
      '<div class="lab scorecard"><div class="lab-head"><span>Final score</span><span>' +
      time +
      ' s</span></div>' +
      '<div class="tally"><span>You <strong>' +
      user +
      '</strong></span><i>vs</i><span>Jev <strong>' +
      ai +
      '</strong></span></div>' +
      '<div class="history"><small>Round</small>' +
      answers.map((_, i) => '<small>' + pad(i + 1) + '</small>').join('') +
      ['you', 'ai']
        .map(
          (k) =>
            '<small>' +
            (k === 'you' ? 'You' : 'Jev') +
            '</small>' +
            answers
              .map(
                (a) =>
                  '<span class="' +
                  (a[k] ? 'good' : 'bad') +
                  '" aria-label="' +
                  (a[k] ? 'Correct' : 'Missed') +
                  '">' +
                  icon(a[k] ? 'check' : 'close') +
                  '</span>',
              )
              .join(''),
        )
        .join('') +
      '</div>' +
      (best
        ? '<div class="legend">Series best &nbsp; ' +
          best.user +
          ' / 5 in ' +
          (best.elapsed / 1000).toFixed(2) +
          ' s</div>'
        : '') +
      '</div></section>'
    handlers.share = async () => {
      const msg =
        'Jevolution · Series ' +
        pad(series + 1) +
        ' — Me ' +
        user +
        ' vs Jev ' +
        ai +
        ' in ' +
        time +
        's. Can you beat Jev?' +
        (location.protocol === 'https:'
          ? ' ' + location.origin + location.pathname + '#play-' + pad(series + 1)
          : '')
      try {
        await navigator.clipboard.writeText(msg)
        notify('Score copied')
      } catch {
        window.prompt('Copy your score', msg)
      }
    }
  }
  handlers.begin = round
  handlers.switch = () => {
    series = (series + 1) % leagues.length
    deck = getSeries()
    intro()
  }
  handlers.continue = () => {
    if (!locked) return
    index++
    if (index === 5) finish()
    else round()
  }
  handlers.again = () => {
    series = (series + 1) % leagues.length
    play()
  }
  intro()
}
show(location.hash.slice(1))
