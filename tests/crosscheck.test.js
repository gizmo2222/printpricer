// B33: cross-check parsed results against the slicer's own lines; warn on implausible values.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { el } from './helpers/env.js';
import { settings } from '../printpricer/js/state.js';
import { parseGcode, parseWarnings } from '../printpricer/js/parser.js';

const { handleFile } = await import('../printpricer/js/main.js');
const fixture = n => readFileSync(new URL('./fixtures/' + n, import.meta.url), 'utf8');
const F = (grams) => [{ name: 'PLA', grams: String(grams), costPerKg: '25' }];

describe('slicer figures in parseGcode', () => {
  it('reads PrusaSlicer total cost, summed length and volume', () => {
    const r = parseGcode(fixture('prusa.gcode'));
    assert.equal(r.slicer.cost, 0.36);
    assert.ok(Math.abs(r.slicer.lengthMm - 5979.42) < 1e-6);
    assert.ok(Math.abs(r.slicer.volumeCm3 - 14.38) < 1e-6);
  });

  it('sums a per-extruder cost list when there is no total', () => {
    const r = parseGcode('; filament used [g] = 10, 5\n; filament cost = 0.25, 0.10\n; estimated printing time = 1h\n');
    assert.ok(Math.abs(r.slicer.cost - 0.35) < 1e-9);
  });

  it('reads Bambu-style total length and leaves slicer off when nothing is given', () => {
    const r = parseGcode('; total filament length [mm] : 3000\n; total filament weight [g] : 9\n');
    assert.equal(r.slicer.lengthMm, 3000);
    assert.equal(parseGcode('; filament used [g] = 10\n').slicer, undefined);
    assert.equal(parseGcode(fixture('cura.gcode')).slicer, undefined);
  });

  it('a zero cost line is ignored', () => {
    assert.equal(parseGcode('; total filament cost = 0\n; filament used [g] = 5\n').slicer, undefined);
  });
});

describe('parseWarnings', () => {
  it('is quiet for the real fixtures', () => {
    for (const n of ['prusa.gcode', 'orca.gcode', 'cura.gcode', 'total-estimated-time.gcode']) {
      const r = parseGcode(fixture(n));
      const app = r.filaments.reduce((t, f) => t + f.grams / 1000 * 25, 0);
      assert.deepEqual(parseWarnings(r, { appFilamentCost: app }), [], n);
    }
  });

  it('flags very long prints, very heavy prints and odd grams per hour', () => {
    assert.deepEqual(parseWarnings({ hours: 600, filaments: F(2000) }), ['print time of 600h 0m is unusually long']);
    assert.deepEqual(parseWarnings({ hours: 100, filaments: F(12000) }), ['12.0 kg of filament is unusually heavy']);
    assert.deepEqual(parseWarnings({ hours: 1, filaments: F(400) }), ['400 g per hour is unusual']);
    assert.deepEqual(parseWarnings({ hours: 50, filaments: F(5) }), ['0.1 g per hour is unusual']);
    assert.deepEqual(parseWarnings({ hours: 0.05, filaments: F(50) }), []);
  });

  it('flags weight that disagrees with the slicer volume or length', () => {
    assert.deepEqual(parseWarnings({ hours: 1, filaments: F(20), slicer: { volumeCm3: 4 } }),
      ['weight and volume disagree (5.00 g/cm³)']);
    assert.deepEqual(parseWarnings({ hours: 1, filaments: F(20), slicer: { lengthMm: 1000 } }),
      ['weight and length disagree (20.0 g/m)']);
    assert.deepEqual(parseWarnings({ hours: 1, filaments: F(20), slicer: { volumeCm3: 16, lengthMm: 6700 } }), []);
  });

  it('compares the sheet filament cost with the slicer cost', () => {
    assert.deepEqual(parseWarnings({ hours: 1, filaments: F(20), slicer: { cost: 1.5 } }, { appFilamentCost: 0.5 }),
      ['slicer prices the filament at $1.50, this sheet at $0.50']);
    assert.deepEqual(parseWarnings({ hours: 1, filaments: F(20), slicer: { cost: 0.5 } }, { appFilamentCost: 0.55 }), []);
    assert.deepEqual(parseWarnings({ hours: 1, filaments: F(20), slicer: { cost: 0.5 } }), []);
  });

  it('skips geometry estimates and bad input', () => {
    assert.deepEqual(parseWarnings({ hours: 900, filaments: F(20000), estimated: true }), []);
    assert.deepEqual(parseWarnings(null), []);
    assert.deepEqual(parseWarnings({}), []);
  });
});

describe('handleFile toast', () => {
  const file = (name, text) => ({ name, size: text.length, text: async () => text });
  beforeEach(() => { settings.filamentCost = '25'; });

  it('loads a plausible file with the plain toast', async () => {
    await handleFile(file('ok.gcode', fixture('prusa.gcode')));
    assert.equal(el('toast').textContent, 'Loaded · 1h 24m · 2 filaments');
    assert.equal(el('toast').classList.contains('error'), false);
  });

  it('adds the warnings and the error style when something looks off', async () => {
    settings.filamentCost = '100';
    await handleFile(file('odd.gcode', '; filament used [g] = 20\n; filament used [cm3] = 4\n; total filament cost = 0.50\n; estimated printing time = 1h\n'));
    const t = el('toast');
    assert.equal(t.textContent, 'Loaded · 1h 0m · 1 filament. Check: weight and volume disagree (5.00 g/cm³); slicer prices the filament at $0.50, this sheet at $2.00');
    assert.ok(t.classList.contains('error'));
  });
});
