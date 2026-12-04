import { mkdir, readFile, copyFile, writeFile } from 'node:fs/promises';

const types = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8']
};
const entries = await Promise.all(Object.entries(types).map(async ([path, [file, type]]) =>
  [path, [await readFile(new URL('../public/' + file, import.meta.url), 'utf8'), type]]
));
const assets = Object.fromEntries(entries);
assets['/index.html'] = assets['/'];
const [catalog, worker] = await Promise.all([
  readFile('worker/catalog.js', 'utf8'),
  readFile('worker/index.js', 'utf8')
]);
await mkdir('dist/.openai', {recursive: true});
await mkdir('dist/server', {recursive: true});
await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');
await writeFile('dist/server/index.js', 'const assets = ' + JSON.stringify(assets) + ';\n' + catalog + '\n' + worker);
