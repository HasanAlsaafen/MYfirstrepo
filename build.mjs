/* src/ -> index.html, one file with everything in it, so that an update can never arrive half new and half old.
   node build.mjs            writes index.html
   node build.mjs --test     writes tests/.cache/app.html: the same app, with its insides readable as window.X (tests/peek.js) */
import { build } from 'esbuild';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = import.meta.dirname,
  test = process.argv.includes('--test'),
  read = (f) => readFileSync(`${root}/${f}`, 'utf8'),
  version = JSON.parse(read('package.json')).version.split('.')[0];

/* what plays is changed only by the files of src/js/player */
for (const f of readdirSync(`${root}/src/js`, { recursive: true }))
  if (f.endsWith('.js') && !f.startsWith('player') && /player\/state\.js/.test(read('src/js/' + f)))
    throw new Error(`src/js/${f} reaches into player/state.js; use a function of the player instead`);

const pack = async (options) =>
  (
    await build({
      bundle: true,
      write: false,
      minify: true,
      charset: 'utf8',
      logLevel: 'warning',
      legalComments: 'none',
      ...options,
    })
  ).outputFiles[0].text.trim();

const js = await pack({
  ...(test
    ? { stdin: { contents: "import './tests/peek.js';import './src/js/main.js'", resolveDir: root } }
    : { entryPoints: [`${root}/src/js/main.js`] }),
  format: 'iife',
  target: 'es2022',
  external: ['./vendor/*'],
});
const css = await pack({
  stdin: {
    contents: ['base', 'header', 'splash', 'player', 'library', 'assistant', 'settings', 'dock', 'sheets', 'pull']
      .map((f) => `@import './${f}.css';`)
      .join(''),
    resolveDir: `${root}/src/css`,
    loader: 'css',
  },
  target: 'safari15',
});

/* Apps that are already open read this line to learn that there is a newer version. Keep its form. */
const ver = `<script>const VER='${version}'</script>`;
const html = read('src/index.html')
  .replace('<!-- styles -->', () => `<style>${css}</style>`)
  .replace('<!-- app -->', () => `${ver}\n<script>${js.replaceAll('</script', '<\\/script')}</script>`);
const out = test ? 'tests/.cache/app.html' : 'index.html';
mkdirSync(`${root}/tests/.cache`, { recursive: true });
writeFileSync(`${root}/${out}`, html);
console.log(`${out}: version ${version}, ${Math.round(html.length / 1024)} KB`);
