import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp, setPrinters } from './helpers/reset.js';
import { el } from './helpers/env.js';
import { settings } from '../printpricer/js/state.js';
import { parseStl } from '../printpricer/js/parser.js';

const { handleFile } = await import('../printpricer/js/main.js');
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// Cube of side s as 12 outward-wound triangles: [[x,y,z] x3] each.
function cubeTris(s) {
  const q = [
    [[0, 0, 0], [0, s, 0], [s, s, 0], [s, 0, 0]],
    [[0, 0, s], [s, 0, s], [s, s, s], [0, s, s]],
    [[0, 0, 0], [s, 0, 0], [s, 0, s], [0, 0, s]],
    [[0, s, 0], [0, s, s], [s, s, s], [s, s, 0]],
    [[0, 0, 0], [0, 0, s], [0, s, s], [0, s, 0]],
    [[s, 0, 0], [s, s, 0], [s, s, s], [s, 0, s]],
  ];
  return q.flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]);
}
function binaryStl(tris) {
  const buf = new ArrayBuffer(84 + 50 * tris.length);
  const dv = new DataView(buf);
  dv.setUint32(80, tris.length, true);
  tris.forEach((t, i) => t.flat().forEach((v, j) => dv.setFloat32(96 + 50 * i + 4 * j, v, true)));
  return buf;
}
function asciiStl(tris, eol = '\n', head = 'solid cube') {
  const lines = [head];
  for (const t of tris) {
    lines.push('  facet normal 0 0 0', '    outer loop');
    for (const v of t) lines.push(`      vertex ${v.map(n => n.toExponential(3)).join(' ')}`);
    lines.push('    endloop', '  endfacet');
  }
  lines.push('endsolid cube');
  return new TextEncoder().encode(lines.join(eol) + eol).buffer;
}

beforeEach(resetApp);

describe('parseStl', () => {
  it('reads a binary 10 mm cube as 1 cm³', () => {
    const r = parseStl(binaryStl(cubeTris(10)));
    assert.equal(r.estimated, true);
    close(r.meshVolumeCm3, 1, 1e-5);
    assert.deepEqual(r.filaments.map(f => [f.name, f.grams]), [['Estimated · adjust if needed', '0.37']]);
    close(r.hours, 0.372 / 18, 1e-5);
  });
  it('reads ASCII with LF and CRLF, scientific notation', () => {
    for (const eol of ['\n', '\r\n']) {
      close(parseStl(asciiStl(cubeTris(10), eol)).meshVolumeCm3, 1, 1e-6);
    }
  });
  it('scales with the model: a 2x cube is 8 cm³', () => {
    close(parseStl(binaryStl(cubeTris(20))).meshVolumeCm3, 8, 1e-4);
    close(parseStl(asciiStl(cubeTris(20))).meshVolumeCm3, 8, 1e-6);
  });
  it('uses density, fill and the active printer speed', () => {
    settings.estDensity = '2';
    settings.estFillPct = '50';
    setPrinters([{ id: 1, name: 'P', gramsPerHour: '10', swapPct: '' }]);
    const r = parseStl(binaryStl(cubeTris(10)));
    assert.equal(r.filaments[0].grams, '1.00');
    close(r.hours, 0.1, 1e-5);
  });
  it('treats a binary header that starts with "solid" as binary when the length fits', () => {
    const buf = binaryStl(cubeTris(10));
    new Uint8Array(buf).set(new TextEncoder().encode('solid exported by CAD'), 0);
    close(parseStl(buf).meshVolumeCm3, 1, 1e-5);
  });
  it('does not read binary when the count does not match the length', () => {
    const buf = binaryStl(cubeTris(10));
    new DataView(buf).setUint32(80, 13, true);
    assert.throws(() => parseStl(buf), /Not a valid STL file/);
  });
  it('reads long-header ASCII as ASCII', () => {
    close(parseStl(asciiStl(cubeTris(10), '\n', 'solid ' + 'x'.repeat(80))).meshVolumeCm3, 1, 1e-6);
  });
  it('rejects empty, garbage, header-only and facet-less input', () => {
    assert.throws(() => parseStl(new ArrayBuffer(0)), /Not a valid STL file/);
    assert.throws(() => parseStl(new TextEncoder().encode('hello world, not an stl at all').buffer), /Not a valid STL file/);
    assert.throws(() => parseStl(new TextEncoder().encode('solid empty\nendsolid empty\n').buffer), /Not a valid STL file/);
    assert.throws(() => parseStl(new ArrayBuffer(84)), /Not a valid STL file/);
  });
  it('returns no data for a flat (zero-volume) model', () => {
    const flat = [[[0, 0, 0], [10, 0, 0], [0, 10, 0]]];
    const r = parseStl(binaryStl(flat));
    assert.equal(r.hours, 0);
    assert.deepEqual(r.filaments, []);
  });
});

describe('handleFile with .stl', () => {
  const sfile = (name, buf) => ({ name, size: buf.byteLength, arrayBuffer: async () => buf });
  it('fills time and filament and names the print', async () => {
    await handleFile(sfile('Benchy Cube.STL', binaryStl(cubeTris(10))));
    assert.equal(el('print-name').value, 'Benchy Cube');
    assert.equal(el('time-m').value, 1);
  });
  it('shows a friendly error for a bad .stl', async () => {
    await handleFile(sfile('bad.stl', new TextEncoder().encode('nope nope nope nope').buffer));
    assert.match(el('toast').textContent, /Not a valid STL file/);
  });
  it('lists .stl in the unsupported-type message', async () => {
    await handleFile({ name: 'x.obj', size: 1 });
    assert.match(el('toast').textContent, /\.stl/);
  });
});
