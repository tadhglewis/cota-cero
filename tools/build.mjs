// Production build without child processes (Node cannot spawn in the sandbox, so no Vite / esbuild):
// bundles src/main.js with Rollup (in-process), minifies with terser, writes one self-contained dist/index.html.
// usage: node tools/build.mjs [--no-minify]
import { rollup } from 'rollup';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import { minify } from 'terser';
import fs from 'node:fs';

const t0 = Date.now();
// import shader/text files as strings:  import frag from './sky.frag';
const text = { name: 'text', transform(code, id) { return /\.(glsl|vert|frag|txt)$/.test(id) ? { code: `export default ${JSON.stringify(code)};`, map: null } : null; } };
// A module worker in development, an embedded Blob at file:// in release.
// Use Rollup for its dependencies too. No network fetch or second file.
const worker = await rollup({input:'src/city/paint.worker.js'});
let source = (await worker.generate({format:'es'})).output[0].code;
if (!process.argv.includes('--no-minify')) source = (await minify(source, {module:true})).code;
const embed = {name:'embed-worker',transform(code,id){
  if(id.endsWith('swatches.js'))return code.replace('/*paint-worker*/null',()=>JSON.stringify(source));
}};
const bundle = await rollup({ input: 'src/main.js', plugins: [text, embed, nodeResolve()], onwarn(w, warn) { if (w.code !== 'CIRCULAR_DEPENDENCY') warn(w); } });
const { output } = await bundle.generate({ format: 'es', inlineDynamicImports: true });
let js = output[0].code;
if (!process.argv.includes('--no-minify')) js = (await minify(js, { module: true, compress: { passes: 2 }, mangle: true })).code;
js = js.replace(/<\/script/gi, '<\\/script');
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/\s*<!-- dev only[\s\S]*?-->/, '').replace(/\s*<script type="importmap">[\s\S]*?<\/script>/, '');
const tag = /<script type="module" src="\/src\/main\.js"><\/script>/;
if (!tag.test(html)) throw new Error('index.html must contain <script type="module" src="/src/main.js"></script>');
html = html.replace(tag, () => `<script type="module">\n${js}\n</script>`);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
console.log(`dist/index.html ${fs.statSync('dist/index.html').size} bytes in ${Date.now() - t0} ms`);
