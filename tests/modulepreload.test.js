// B26: index.html preloads every app module with the same ?v= its importers use.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../printpricer/js/', import.meta.url);
const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
const preloads = [...html.matchAll(/<link rel="modulepreload" href="js\/([a-z-]+\.js)\?v=(\d+)">/g)]
  .map(m => ({ file: m[1], v: m[2] }));
const entryV = html.match(/src="js\/main\.js\?v=(\d+)"/)[1];

// Every specifier an app module imports, e.g. "./calc.js?v=50".
const imports = new Set();
for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) {
  const src = readFileSync(new URL(f, dir), 'utf8');
  for (const m of src.matchAll(/from '\.\/([a-z-]+\.js\?v=\d+)'/g)) imports.add(m[1]);
}

describe('module preload (B26)', () => {
  it('preloads every module except the entry point, once each', () => {
    const want = readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'main.js').sort();
    assert.deepEqual(preloads.map(p => p.file).sort(), want);
  });

  it('uses the entry point cache-bust on every preload', () => {
    for (const p of preloads) assert.equal(p.v, entryV, p.file);
  });

  it('matches the exact specifier the modules import', () => {
    for (const p of preloads) assert.ok(imports.has(`${p.file}?v=${p.v}`), `${p.file}?v=${p.v}`);
  });

  it('comes before the entry script and leaves the Firebase SDK lazy', () => {
    assert.ok(html.indexOf('rel="modulepreload"') < html.indexOf('src="js/main.js'));
    assert.doesNotMatch(html, /modulepreload[^>]*gstatic/);
  });
});
