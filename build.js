import { build } from 'esbuild'
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { load, render, holes } from './vision.js'
const b64 = async (path) => (await readFile(path)).toString('base64')
const { candidates } = await load()

const shortlist = candidates.filter((c) => holes(c) >= 4)
const crops = await Promise.all(
  shortlist.map(async (c) => (await render(c, 140)).toString('base64')),
)
await mkdir('dist', { recursive: true })
await rm('dist/Jevolution-source.zip', { force: true })
execFileSync('zip', [
  '-q',
  '-r',
  'dist/Jevolution-source.zip',
  'build.js',
  'hunt.js',
  'hunt.test.js',
  'evolution.test.js',
  'evolve.js',
  'evolution.js',
  'arena.js',
  'jev.js',
  'vision.js',
  'package-lock.json',
  'package.json',
  'web',
  'tools',
  'README.md',
  'result.json',
  'data/league.json',
  'assets/ref.png',
  'assets/puzzle.jpg',
  '.gitignore',
])
const bundle = await build({
  entryPoints: ['web/app.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2022',
  define: {
    PUZZLE: JSON.stringify('data:image/jpeg;base64,' + (await b64('assets/puzzle.jpg'))),
    CROPS: JSON.stringify(crops),
    SOURCE_ZIP: JSON.stringify(
      'data:application/zip;base64,' + (await b64('dist/Jevolution-source.zip')),
    ),
  },
})
const fonts = ['@fontsource-variable/manrope', '@fontsource/ibm-plex-mono']
const styles = (await readFile('web/style.css', 'utf8'))
  .replace(
    'MANROPE',
    await b64('node_modules/' + fonts[0] + '/files/manrope-latin-wght-normal.woff2'),
  )
  .replace(
    'PLEXMONO',
    await b64('node_modules/' + fonts[1] + '/files/ibm-plex-mono-latin-500-normal.woff2'),
  )
const licenses = await Promise.all(
  fonts.map((f) => readFile('node_modules/' + f + '/LICENSE', 'utf8')),
)
const html = (await readFile('web/index.html', 'utf8'))
  .replace('/*STYLES*/', () => styles)
  .replace('/*SCRIPT*/', () => bundle.outputFiles[0].text.replaceAll('</script', '<\\/script'))
await writeFile('dist/index.html', html + '\n<!-- ' + licenses.join('\n') + ' -->')
console.log('Built standalone dist/index.html')
