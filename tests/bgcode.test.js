// B45: PrusaSlicer's binary G-code. The files are built here from the published layout
// (prusa3d/libbgcode, doc/specifications.md) and the way PrusaSlicer 2.9.8 fills it
// (GCodeProcessor.cpp, GCode.cpp); none of them comes from a slicer.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { el } from './helpers/env.js';
import { resetApp } from './helpers/reset.js';
import { filaments } from '../printpricer/js/state.js';
import { parseBgcode, parseGcode, parseWarnings } from '../printpricer/js/parser.js';

const { handleFile } = await import('../printpricer/js/main.js');
const FILE = 0, GCODE = 1, SLICER = 2, PRINTER = 3, PRINT = 4, THUMBNAIL = 5;
const REFUSED = /could not be read.*Convert binary G-code to ASCII/;
const rows = r => r.filaments.map(({ name, grams }) => [name, grams]);

// `size` writes another length into the header than the data has.
function block(type, body, { packed = false, crc = true, size } = {}) {
  const raw = Buffer.from(body);
  const data = packed ? deflateSync(raw) : raw;
  const head = Buffer.alloc(packed ? 12 : 8);
  head.writeUInt16LE(type, 0);
  head.writeUInt16LE(packed ? 1 : 0, 2);
  head.writeUInt32LE(size ?? raw.length, 4);
  if (packed) head.writeUInt32LE(size ?? data.length, 8);
  const whole = Buffer.concat([head, Buffer.alloc(type === THUMBNAIL ? 6 : 2), data]);
  if (!crc) return whole;
  const sum = Buffer.alloc(4);
  sum.writeUInt32LE(crc32(whole));
  return Buffer.concat([whole, sum]);
}

function bgcode(blocks, { magic = 'GCDE', checksum = 1 } = {}) {
  const head = Buffer.alloc(10);
  head.write(magic, 'latin1');
  head.writeUInt32LE(1, 4);
  head.writeUInt16LE(checksum, 8);
  return new Uint8Array(Buffer.concat([head, ...blocks])).buffer;
}

const ini = lines => lines.map(l => l + '\n').join('');
const FIGURES = [
  'filament used [mm]=4105.32, 1874.10',
  'filament used [g]=12.34, 5.60',
  'filament cost=0.25, 0.11',
  'filament used [cm3]=9.87, 4.51',
  'total filament used for wipe tower [g]=1.20',
  'estimated printing time (normal mode)=1h 23m 45s',
];
const printerLines = ({ types = 'PLA;PETG', objects = '{"objects":[]}', figures = FIGURES } = {}) => ini([
  'printer_model=MK4S', `filament_type=${types}`, 'nozzle_diameter=0.4,0.4', 'layer_height=0.2',
  'extruder_colour=#FF8000;#DB5182', 'max_layer_z=20.00', `objects_info=${objects}`, ...figures,
]);
const TOOLPATH = 'G1 X10 Y10 E0.05\n'.repeat(500);

// The blocks in PrusaSlicer's order, each compressed or not as PrusaSlicer does it.
const prusaBlocks = (printer = printerLines()) => [
  block(FILE, 'Producer=PrusaSlicer 2.9.8\n'),
  block(PRINTER, printer),
  block(THUMBNAIL, Buffer.alloc(300, 0xa5)),
  block(PRINT, ini([...FIGURES, 'total filament used [g]=17.94']), { packed: true }),
  block(SLICER, 'filament_type=ABS;ABS\nlayer_height=0.3\n', { packed: true }),
  block(GCODE, TOOLPATH, { packed: true }),
];

const file = (name, buf) => ({
  name, size: buf.byteLength, arrayBuffer: async () => buf, text: async () => Buffer.from(buf).toString(),
});

beforeEach(resetApp);

describe('parseBgcode (B45)', () => {
  it('reads time, grams and materials from the printer block', () => {
    const r = parseBgcode(bgcode(prusaBlocks()));
    assert.deepEqual(rows(r), [['PLA', '12.34'], ['PETG', '5.60']]);
    assert.ok(Math.abs(r.hours - (3600 + 23 * 60 + 45) / 3600) < 1e-9);
    assert.ok(Math.abs(r.slicer.cost - 0.36) < 1e-9);
    assert.ok(Math.abs(r.slicer.lengthMm - 5979.42) < 1e-6);
    assert.ok(Math.abs(r.slicer.volumeCm3 - 14.38) < 1e-9);
    assert.deepEqual(parseWarnings(r), []);
  });

  it('gives what the same print gives as text', () => {
    const text = readFileSync(new URL('./fixtures/prusa.gcode', import.meta.url), 'utf8');
    const keys = /^; ((?:filament|total filament|estimated printing time)[^=]*?) = (.*)$/gm;
    const lines = [...text.matchAll(keys)].map(([, k, v]) => `${k}=${v.trim()}`);
    assert.ok(lines.length >= 7);
    assert.deepEqual(parseBgcode(bgcode([block(PRINTER, ini(lines))])), parseGcode(text));
  });

  it('reads a file without checksums', () => {
    const blocks = [block(PRINTER, printerLines(), { crc: false }), block(GCODE, TOOLPATH, { packed: true, crc: false })];
    assert.deepEqual(rows(parseBgcode(bgcode(blocks, { checksum: 0 }))), [['PLA', '12.34'], ['PETG', '5.60']]);
  });

  it('reads the print block when that is the plain one', () => {
    const blocks = [
      block(PRINTER, printerLines(), { packed: true }),
      block(PRINT, ini([...FIGURES, 'total filament used [g]=17.94'])),
    ];
    const r = parseBgcode(bgcode(blocks));
    assert.deepEqual(rows(r), [['', '12.34'], ['', '5.60']]);
    assert.ok(r.hours > 1.39 && r.hours < 1.4);
  });

  it('finds the figures behind a very long object list', () => {
    const objects = JSON.stringify({ objects: Array.from({ length: 9000 }, (_, i) => ({ name: `part ${i}.stl` })) });
    assert.ok(objects.length > 200 * 1024);
    const r = parseBgcode(bgcode(prusaBlocks(printerLines({ objects }))));
    assert.deepEqual(rows(r), [['PLA', '12.34'], ['PETG', '5.60']]);
    assert.ok(r.hours > 1.39 && r.hours < 1.4);
  });

  it('keeps the names in place when a tool prints nothing', () => {
    const figures = ['filament used [g]=0.00, 5.60', 'estimated printing time (normal mode)=30m 0s'];
    assert.deepEqual(rows(parseBgcode(bgcode(prusaBlocks(printerLines({ figures }))))), [['PETG', '5.60']]);
  });

  it('does not take figures from the object names', () => {
    const objects = '{"objects":[{"name":"; filament used [g] = 999"}]}';
    assert.deepEqual(rows(parseBgcode(bgcode(prusaBlocks(printerLines({ objects }))))), [['PLA', '12.34'], ['PETG', '5.60']]);
  });

  it('does not need the part after the start of the toolpath', () => {
    const whole = bgcode(prusaBlocks());
    assert.deepEqual(rows(parseBgcode(whole.slice(0, whole.byteLength - 20))), [['PLA', '12.34'], ['PETG', '5.60']]);
  });

  it('refuses a file cut anywhere before the toolpath, and never shows a half-read figure', () => {
    const blocks = prusaBlocks();
    const whole = bgcode(blocks);
    const toolpath = whole.byteLength - blocks.at(-1).length;
    const full = parseBgcode(whole);
    let read = 0;
    for (let n = 0; n < toolpath; n++) {
      let r = null;
      try { r = parseBgcode(whole.slice(0, n)); } catch (e) { assert.match(e.message, REFUSED, `cut at ${n}`); }
      if (r) { read++; assert.deepEqual(r, full, `cut at ${n}`); }
    }
    // Cut between two blocks the figures are whole; anywhere else the size gives it away.
    assert.ok(read > 0 && read < 4 * 8 + 1, `${read} cuts were read`);
  });

  it('refuses a wrong magic, a wrong size and an empty file with the way round', () => {
    for (const bad of [
      bgcode(prusaBlocks(), { magic: 'GCDX' }),
      bgcode([block(PRINTER, printerLines(), { size: 0xffffffff })]),
      bgcode([block(PRINTER, printerLines(), { packed: true, size: 0xffffffff })]),
      bgcode([]),
      new ArrayBuffer(0),
      new TextEncoder().encode('; filament used [g] = 12.34\n').buffer,
    ]) assert.throws(() => parseBgcode(bad), { message: REFUSED });
  });

  it('refuses a block of settings far larger than a slicer writes', () => {
    const lines = printerLines();
    const padded = size => bgcode([block(PRINTER, lines + ';'.repeat(size - Buffer.byteLength(lines)))]);
    const limit = 4 * 1024 * 1024;
    assert.equal(parseBgcode(padded(limit)).filaments.length, 2);
    assert.throws(() => parseBgcode(padded(limit + 1)), { message: REFUSED });
  });

  it('refuses a file whose figures are all compressed', () => {
    const blocks = [block(PRINTER, printerLines(), { packed: true }), block(PRINT, ini(FIGURES), { packed: true })];
    assert.throws(() => parseBgcode(bgcode(blocks)), { message: REFUSED });
  });
});

describe('dropping a .bgcode file (B45)', () => {
  const toast = () => el('toast').textContent;

  it('fills the sheet, under both endings PrusaSlicer uses', async () => {
    for (const name of ['Bracket.bgcode', 'Bracket.BGC']) {
      resetApp();
      await handleFile(file(name, bgcode(prusaBlocks())));
      assert.equal(el('time-h').value, 1);
      assert.equal(el('time-m').value, 24);
      assert.deepEqual(filaments.map(f => [f.name, f.grams]), [['PLA', '12.34'], ['PETG', '5.60']]);
      assert.equal(el('print-name').value, 'Bracket');
      assert.match(toast(), /^Loaded · 1h 24m · 2 filaments/);
    }
  });

  it('asks for the grams when the slicer wrote 0', async () => {
    const figures = ['filament used [g]=0.00', 'estimated printing time (normal mode)=30m 0s'];
    await handleFile(file('a.bgcode', bgcode(prusaBlocks(printerLines({ types: 'PLA', figures })))));
    assert.equal(el('time-m').value, 30);
    assert.match(toast(), /No filament weight in this file\. Type the grams\./);
  });

  it('says what to do with a file it cannot read, and leaves the sheet alone', async () => {
    el('time-h').value = 7;
    await handleFile(file('a.bgcode', bgcode(prusaBlocks(), { magic: 'XXXX' })));
    assert.match(toast(), REFUSED);
    assert.ok(el('toast').classList.contains('error'));
    assert.equal(el('time-h').value, 7);
  });

  it('is offered in the file dialog and named in the help', () => {
    const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
    const accept = html.match(/id="file-input" accept="([^"]+)"/)[1].split(',');
    assert.ok(accept.includes('.bgcode') && accept.includes('.bgc'));
    assert.match(html, /<li><code>\.bgcode<\/code> \(binary G-code from PrusaSlicer\)/);
  });
});
