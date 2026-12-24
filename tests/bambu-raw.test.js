// B35: Bambu Studio's raw G-code header, and files that carry no weight or no time.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { el } from './helpers/env.js';
import { resetApp } from './helpers/reset.js';
import { filaments } from '../printpricer/js/state.js';
import { parseGcode, parseWarnings } from '../printpricer/js/parser.js';
import { setFilaments } from '../printpricer/js/filaments.js';

const { handleFile } = await import('../printpricer/js/main.js');
const fixture = n => readFileSync(new URL('./fixtures/' + n, import.meta.url), 'utf8');
const rows = r => r.filaments.map(({ name, grams }) => [name, grams]);

// Quoted whole in github.com/bambulab/BambuStudio/issues/8524.
const REAL_BAMBU = `; HEADER_BLOCK_START
; BambuStudio 02.02.02.56
; model printing time: 7m 41s; total estimated time: 15m 33s
; total layer number: 30
; total filament length [mm] : 316.27
; total filament volume [cm^3] : 760.72
; total filament weight [g] : 0.95
; filament_density: 1.25
; filament_diameter: 1.75
; max_z_height: 3.00
; filament: 1
; HEADER_BLOCK_END
`;
// Quoted whole in github.com/Arksine/moonraker/issues/955. It has no slot line.
const REAL_QIDI = `; HEADER_BLOCK_START
; QIDIStudio 01.10.01.51
; total layer number: 163
; total filament length [mm] : 3944.21
; total filament volume [cm^3] : 9486.94
; total filament weight [g] : 11.76
; filament_density: 1.24
; filament_diameter: 1.75
; max_z_height: 32.60
; HEADER_BLOCK_END
`;

// The same layout with other values. `pad` puts that many bytes of settings ahead
// of the type line; the toolpath after it is long enough to need the search windows.
function bambu({ weights, slots, types, lengths = '1000.00', time = '1h 39m 5s', pad = 0 }) {
  return [
    '; HEADER_BLOCK_START',
    '; BambuStudio 02.08.02.61',
    time && `; model printing time: 1h 32m 4s; total estimated time: ${time}`,
    `; total filament length [mm] : ${lengths}`,
    '; total filament volume [cm^3] : 13119.15',
    weights && `; total filament weight [g] : ${weights}`,
    slots && `; filament: ${slots}`,
    '; HEADER_BLOCK_END',
    '',
    '; CONFIG_BLOCK_START',
    '; some_setting = 0,0,0,0\n'.repeat(Math.ceil(pad / 25)) + (types ? `; filament_type = ${types}` : '; end'),
    '; CONFIG_BLOCK_END',
    'G1 X10.000 Y10.000 E0.05000\n'.repeat(pad ? 8000 : 1),
  ].filter(l => l !== false && l !== undefined).join('\n');
}

beforeEach(resetApp);

describe('parseGcode: Bambu Studio raw header (B35)', () => {
  it('reads a real one-filament header', () => {
    const r = parseGcode(REAL_BAMBU + '; filament_type = PLA\n');
    assert.deepEqual(rows(r), [['PLA', '0.95']]);
    assert.ok(Math.abs(r.hours - (15 * 60 + 33) / 3600) < 1e-9);
    assert.deepEqual(r.slicer, { lengthMm: 316.27 });
    assert.deepEqual(parseWarnings(r), []);
  });

  it('reads a real QIDI Studio header, which has no slot line', () => {
    assert.deepEqual(rows(parseGcode(REAL_QIDI)), [['', '11.76']]);
    assert.deepEqual(rows(parseGcode(REAL_QIDI + '; filament_type = PETG\n')), [['PETG', '11.76']]);
  });

  it('maps each weight to its slot, not to its place in the list', () => {
    const types = 'PLA;ABS;TPU;PETG';
    assert.deepEqual(rows(parseGcode(bambu({ weights: '16.27,12.07', slots: '1,4', types }))),
      [['PLA', '16.27'], ['PETG', '12.07']]);
    assert.deepEqual(rows(parseGcode(bambu({ weights: '3.74', slots: '4', types }))), [['PETG', '3.74']]);
  });

  it('counts an empty type as a slot', () => {
    assert.deepEqual(rows(parseGcode(bambu({ weights: '5.00,6.00', slots: '2,3', types: 'PLA;;PETG' }))),
      [['', '5.00'], ['PETG', '6.00']]);
  });

  it('leaves the names blank when the lists do not line up', () => {
    const types = 'PLA;ABS;TPU;PETG';
    const blank = [['', '16.27'], ['', '12.07']];
    assert.deepEqual(rows(parseGcode(bambu({ weights: '16.27,12.07', slots: '1,2,4', types }))), blank);
    assert.deepEqual(rows(parseGcode(bambu({ weights: '16.27,12.07', types }))), blank);
    assert.deepEqual(rows(parseGcode(bambu({ weights: '16.27,12.07', slots: '1,9', types }))),
      [['PLA', '16.27'], ['', '12.07']]);
  });

  it('finds the type line past the first 16 KB', () => {
    const text = bambu({ weights: '16.27,12.07', slots: '1,4', types: 'PLA;ABS;TPU;PETG', pad: 60 * 1024 });
    assert.ok(text.indexOf('; filament_type') > 60 * 1024);
    assert.ok(text.length - text.indexOf('; filament_type') > 64 * 1024);
    assert.deepEqual(rows(parseGcode(text)), [['PLA', '16.27'], ['PETG', '12.07']]);
  });

  it('treats 0.00 as no weight and keeps the other names in place', () => {
    assert.deepEqual(parseGcode(bambu({ weights: '0.00', slots: '1', types: 'PLA' })).filaments, []);
    assert.deepEqual(rows(parseGcode(bambu({ weights: '0.00,5.10', slots: '1,2', types: 'PLA;PETG' }))),
      [['PETG', '5.10']]);
  });

  it('reads the same with CRLF line ends', () => {
    const text = bambu({ weights: '16.27,12.07', slots: '1,4', types: 'PLA;ABS;TPU;PETG' }).replace(/\n/g, '\r\n');
    assert.deepEqual(rows(parseGcode(text)), [['PLA', '16.27'], ['PETG', '12.07']]);
  });

  it('adds up the length list, so the weight check does not misfire', () => {
    const r = parseGcode(bambu({ weights: '3.00,60.00', slots: '1,2', types: 'PLA;PLA', lengths: '1000.00,20000.00' }));
    assert.deepEqual(r.slicer, { lengthMm: 21000 });
    assert.deepEqual(parseWarnings(r), []);
  });

  it('still prefers a "=" weight line', () => {
    const r = parseGcode('; total filament weight [g] : 9\n; filament used [g] = 10\n; filament_type = PLA\n');
    assert.deepEqual(rows(r), [['PLA', '10.00']]);
  });
});

describe('handleFile: a file without a weight or a time (B35)', () => {
  const load = (name, text) => handleFile({ name, size: text.length, text: async () => text });
  const noWeight = bambu({ time: '1h 39m' });
  const noTime = '; filament used [g] = 20\n; filament_type = PETG\n';
  const sheet = () => filaments.map(f => [f.name, f.grams]);
  const time = () => [String(el('time-h').value), String(el('time-m').value)];

  it('clears the last file\'s rows and asks for the grams', async () => {
    await load('first.gcode', fixture('prusa.gcode'));
    assert.equal(filaments.length, 2);
    await load('second.gcode', noWeight);
    assert.deepEqual(sheet(), [['', '']]);
    assert.deepEqual(time(), ['1', '39']);
    assert.equal(el('toast').textContent, 'Loaded · 1h 39m. No filament weight in this file. Type the grams.');
    assert.ok(el('toast').classList.contains('error'));
  });

  it('keeps typed grams, on a row of their own or over a file\'s', async () => {
    setFilaments([{ name: 'PLA', grams: '25', costPerKg: '20', spoolId: null }]);
    await load('second.gcode', noWeight);
    assert.deepEqual(sheet(), [['PLA', '25']]);
    assert.equal(el('toast').textContent,
      'Loaded · 1h 39m. No filament weight in this file. The grams on the sheet are unchanged.');

    await load('first.gcode', fixture('prusa.gcode'));
    filaments[1].grams = '7';
    await load('second.gcode', noWeight);
    assert.deepEqual(sheet(), [['PETG', '7']]);
  });

  it('clears the last file\'s time and keeps a typed one', async () => {
    await load('first.gcode', fixture('prusa.gcode'));
    assert.deepEqual(time(), ['1', '24']);
    await load('second.gcode', noTime);
    assert.deepEqual(time(), ['', '']);
    assert.deepEqual(sheet(), [['PETG', '20.00']]);
    assert.equal(el('toast').textContent, 'Loaded · 1 filament. No print time in this file. Type the time.');

    el('time-h').value = '3';
    await load('third.gcode', noTime);
    assert.deepEqual(time(), ['3', '']);
    assert.equal(el('toast').textContent,
      'Loaded · 1 filament. No print time in this file. The time on the sheet is unchanged.');
  });

  it('loads a raw Bambu file over another file\'s rows with the plain toast', async () => {
    await load('first.gcode', fixture('prusa.gcode'));
    await load('second.gcode', bambu({ weights: '16.27,12.07', slots: '1,4', types: 'PLA;ABS;TPU;PETG', lengths: '5454.32,4046.97' }));
    assert.deepEqual(sheet(), [['PLA', '16.27'], ['PETG', '12.07']]);
    assert.equal(el('toast').textContent, 'Loaded · 1h 39m · 2 filaments');
    assert.equal(el('toast').classList.contains('error'), false);
  });

  it('leaves the sheet alone when the file has neither', async () => {
    await load('first.gcode', fixture('prusa.gcode'));
    await load('bad.gcode', 'G1 X0\n');
    assert.equal(filaments.length, 2);
    assert.deepEqual(time(), ['1', '24']);
  });
});
