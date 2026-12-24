import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetApp, setPrinters } from './helpers/reset.js';
import { settings } from '../printpricer/js/state.js';
import { parseGcode, parse3mf, parseWarnings, plateMassG, sumPlates } from '../printpricer/js/parser.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const gcode = (name) => fixture(name).toString('utf8');
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
// Compare only name + grams; costPerKg is checked separately.
const rows = (filaments) => filaments.map(({ name, grams }) => ({ name, grams }));

beforeEach(resetApp);

describe('parseGcode', () => {
  it('reads PrusaSlicer time, per-extruder grams and types', () => {
    const r = parseGcode(gcode('prusa.gcode'));
    close(r.hours, 1 + 23 / 60 + 45 / 3600);
    assert.deepEqual(rows(r.filaments), [
      { name: 'PLA', grams: '12.34' },
      { name: 'PETG', grams: '5.60' },
    ]);
  });

  // The slicers write the names before these figures, or in a pattern that is tried first.
  it('takes no figure out of an object\'s name (PrusaSlicer)', () => {
    const r = parseGcode([
      '; printing object Vase; estimated printing time (normal mode) = 99h id:0 copy 0',
      '; printing object Vase; filament_type = TPU id:1 copy 0',
      '; printing object Vase; filament used [g] = 999 id:2 copy 0',
      '; printing object Vase; filament used [mm] = 999999 id:3 copy 0',
      'M486 AVase; filament used [cm3] = 999',
      'M486 AVase; total filament cost = 999',
      '; filament used [mm] = 4000',
      '; filament used [cm3] = 10',
      '; filament used [g] = 12.4',
      '; total filament cost = 0.31',
      '; estimated printing time (normal mode) = 1h 30m 0s',
      '; filament_type = PLA',
    ].join('\n'));
    assert.deepEqual(r, {
      hours: 1.5,
      filaments: [{ name: 'PLA', grams: '12.40', costPerKg: '' }],
      slicer: { cost: 0.31, lengthMm: 4000, volumeCm3: 10 },
    });
  });

  it('takes no figure out of an object\'s name (Cura)', () => {
    const file = (...names) => parseGcode([
      ';TIME:5400', ';Filament used: 2m', ';MATERIAL_TYPE:PLA',
      ...names.map(n => `;MESH:${n}.stl`),
      ';SETTING_3 {"global_quality": "[values]\\\\nmaterial_diameter = 2.85\\\\n"}',
    ].join('\n'));
    const plain = file('Vase');
    assert.equal(plain.hours, 1.5);
    assert.equal(plain.filaments[0].grams, '15.82'); // 2 m of 2.85 mm PLA
    assert.deepEqual(file('Vase; print time: 99h', 'Vase; total estimated time: 99h', 'material_diameter = 9',
      'Vase; filament used [g] = 999', 'Vase; filament weight = 999', 'Vase; total filament weight [g] : 999'), plain);
  });

  it('fills costPerKg from settings, or leaves it blank', () => {
    assert.equal(parseGcode(gcode('prusa.gcode')).filaments[0].costPerKg, '');
    settings.filamentCost = '22';
    assert.equal(parseGcode(gcode('prusa.gcode')).filaments[0].costPerKg, '22');
  });

  it('reads OrcaSlicer files with days in the time', () => {
    const r = parseGcode(gcode('orca.gcode'));
    close(r.hours, 26 + 3 / 60 + 4 / 3600);
    assert.deepEqual(rows(r.filaments), [{ name: 'PETG', grams: '250.50' }]);
  });

  it('reads "total estimated time" (Bambu style)', () => {
    const r = parseGcode(gcode('total-estimated-time.gcode'));
    close(r.hours, 43 / 60 + 52 / 3600);
    assert.deepEqual(rows(r.filaments), [{ name: 'PLA', grams: '3.36' }]);
  });

  it('reads Cura ;TIME: seconds', () => {
    close(parseGcode(gcode('cura.gcode')).hours, 5025 / 3600);
  });

  it('reads Cura filament length as grams (1.75 mm, default density)', () => {
    // 1234.56 mm × π × 0.875² mm² = 2.969 cm³ × 1.24 g/cm³ = 3.68 g
    assert.deepEqual(rows(parseGcode(gcode('cura.gcode')).filaments), [{ name: '', grams: '3.68' }]);
  });

  it('uses the Defaults density for Cura files that name no material', () => {
    settings.estDensity = '2';
    assert.equal(parseGcode(gcode('cura.gcode')).filaments[0].grams, '5.94');
  });

  it('uses the diameter and material a Cura file states', () => {
    // Extruder 1 is 0 m and dropped; extruder 2: 2500 mm × π × 1.425² × 1.27 (PETG)
    const r = parseGcode(gcode('cura-285-petg.gcode'));
    assert.deepEqual(rows(r.filaments), [{ name: 'PETG', grams: '20.25' }]);
    close(r.hours, 600 / 3600);
  });

  it('gives the same result for CRLF line endings', () => {
    const lf = parseGcode(gcode('prusa.gcode'));
    const crlf = parseGcode(gcode('prusa.gcode').replace(/\n/g, '\r\n'));
    assert.deepEqual(crlf, lf);
  });

  it('keeps names aligned with extruders when one weight is zero', () => {
    const r = parseGcode(gcode('zero-weight.gcode'));
    assert.deepEqual(rows(r.filaments), [{ name: 'PETG', grams: '7.25' }]);
  });

  it('drops zero weights (current behaviour)', () => {
    const r = parseGcode(gcode('zero-weight.gcode'));
    assert.equal(r.filaments.length, 1);
    assert.equal(r.filaments[0].grams, '7.25');
    close(r.hours, 0.75);
  });

  it('survives malformed values without throwing', () => {
    const r = parseGcode(gcode('malformed.gcode'));
    assert.equal(r.hours, 0);
    assert.deepEqual(r.filaments, []);
  });

  it('reads what it can from a truncated file', () => {
    const r = parseGcode(gcode('truncated.gcode'));
    close(r.hours, 1); // "1h 2" — the dangling "2" has no unit
    assert.deepEqual(rows(r.filaments), [{ name: '', grams: '12.30' }]);
  });

  it('returns zeros for an empty file', () => {
    assert.deepEqual(parseGcode(''), { hours: 0, filaments: [] });
    assert.deepEqual(parseGcode(gcode('empty.gcode')), { hours: 0, filaments: [] });
  });

  it('finds metadata in the last 64 KB of a large file', () => {
    const meta = gcode('prusa.gcode');
    const big = 'G1 X0 Y0\n'.repeat(20000) + meta;
    assert.ok(big.length > 64 * 1024 + 16 * 1024);
    assert.deepEqual(parseGcode(big), parseGcode(meta));
  });

  it('does not look in the middle of a large file (documented limit)', () => {
    const pad = 'G1 X0 Y0\n'.repeat(10000); // ~90 KB each side
    // Without a config-block marker, the middle of the file is not searched.
    const meta = gcode('prusa.gcode').replace(/^; prusaslicer_config = (begin|end)\n/gm, '');
    const r = parseGcode(pad + meta + pad);
    assert.deepEqual(r, { hours: 0, filaments: [] });
  });

  it('parser-4: a line cut at the 16 KB head boundary does not win over the full line', () => {
    const line = '; filament_type = PLA;PETG\n';
    // The boundary falls inside "PLA;PETG", so the head slice would end in "; filament_type = PL".
    const startAt = 16 * 1024 - 20; // "; filament_type = PL" is 20 characters
    const lead = ';' + ' '.repeat(startAt - 2) + '\n';
    const filler = 'G1 X0 Y0\n'.repeat(10000);
    const text = lead + line + filler + gcode('prusa.gcode');
    assert.ok(text.length > 80 * 1024);
    assert.ok(text.lastIndexOf('; filament_type', 16 * 1024) < 16 * 1024);
    const names = parseGcode(text).filaments.map((f) => f.name);
    assert.deepEqual(names, ['PLA', 'PETG']);
  });

  it('parser-3: finds the summary that sits before a config block larger than 64 KB', () => {
    const lines = gcode('prusa.gcode').split('\n');
    const at = lines.findIndex((l) => l.includes('prusaslicer_config = begin'));
    const summary = lines.slice(0, at).join('\n') + '\n';
    const config = lines.slice(at).join('\n');
    const bigConfig = config.replace('; layer_height = 0.2\n', '; layer_height = 0.2\n' + '; some_setting = 1\n'.repeat(5000));
    const text = 'G1 X0 Y0\n'.repeat(5000) + summary + bigConfig;
    assert.ok(bigConfig.length > 64 * 1024);
    const r = parseGcode(text);
    close(r.hours, 1 + 23 / 60 + 45 / 3600);
    assert.deepEqual(r.filaments.map((f) => f.grams), ['12.34', '5.60']);
  });
});

describe('parse3mf: sliced files', () => {
  it('adds up every sliced plate in slice_info.config', async () => {
    const r = await parse3mf(fixture('sliced-multiplate.3mf'));
    close(r.hours, 3);
    // White (#FFFFFFFF) is dropped from the name; the 0 g TPU row is skipped.
    assert.deepEqual(rows(r.filaments), [
      { name: 'PLA #FF0000FF', grams: '10.00' },
      { name: 'Filament 2', grams: '2.50' },
      { name: 'PETG', grams: '20.00' },
      { name: 'PLA #00FF00FF', grams: '5.00' },
    ]);
    assert.deepEqual(r.plates.map((p) => [p.name, p.hours, plateMassG(p)]), [['1', 1, 12.5], ['2', 2, 25]]);
    assert.equal(r.estimated, undefined);
  });

  it('reads Bambu plate_N.json when there is no slice_info', async () => {
    const r = await parse3mf(fixture('plate-json.3mf'));
    close(r.hours, 1.5);
    assert.deepEqual(rows(r.filaments), [{ name: 'PETG #FFFFFF', grams: '12.50' }]);
  });

  it('rejects a plate JSON it cannot parse with nothing else to read', async () => {
    await assert.rejects(parse3mf(fixture('plate-json-bad.3mf')), /No print data in 3MF\. 1 files found\./);
  });

  it('reads G-code embedded in a .gcode.3mf', async () => {
    const r = await parse3mf(fixture('embedded-gcode.3mf'));
    assert.deepEqual(r, parseGcode(gcode('prusa.gcode')));
  });

  it('takes PrusaSlicer project time from the config and grams from geometry', async () => {
    const r = await parse3mf(fixture('prusa-project.3mf'));
    close(r.hours, 1.5);
    assert.equal(r.estimated, true);
    assert.deepEqual(rows(r.filaments), [{ name: 'Estimated · adjust if needed', grams: '0.37' }]);
  });
});

describe('parse3mf: several plates (B49)', () => {
  const realZip = globalThis.JSZip;
  afterEach(() => { globalThis.JSZip = realZip; });

  const plate = ({ index, seconds, weight, used = [] }) => '<plate>' +
    (index === undefined ? '' : `<metadata key="index" value="${index}"/>`) +
    (seconds === undefined ? '' : `<metadata key="prediction" value="${seconds}"/>`) +
    (weight === undefined ? '' : `<metadata key="weight" value="${weight}"/>`) +
    used.map(([id, type, color, g]) => `<filament id="${id}" type="${type}" color="${color}" used_g="${g}"/>`).join('') +
    '</plate>';
  // An archive that holds only a slice_info.config with these plates.
  const read = (...plates) => {
    const files = { 'Metadata/slice_info.config': { dir: false, async: async () => `<config>${plates.map(plate).join('')}</config>` } };
    globalThis.JSZip = { loadAsync: async () => ({ files, file: (p) => files[p] || null }) };
    return parse3mf(new Uint8Array(1));
  };
  const RED = '#FF0000FF';

  it('puts the same material and colour in one row, whatever its slot', async () => {
    const r = await read(
      { index: 1, seconds: 3600, used: [[1, 'PLA', RED, '10.10'], [2, 'PETG', RED, '1.00']] },
      { index: 2, seconds: 1800, used: [[3, 'PLA', RED, '20.20'], [1, 'PLA', '#0000FFFF', '4.00']] });
    close(r.hours, 1.5);
    assert.deepEqual(rows(r.filaments), [
      { name: 'PLA #FF0000FF', grams: '30.30' },
      { name: 'PETG #FF0000FF', grams: '1.00' },
      { name: 'PLA #0000FFFF', grams: '4.00' },
    ]);
  });

  it('knows a filament without type and colour by its slot', async () => {
    const r = await read(
      { index: 1, seconds: 3600, used: [[1, 'PLA', RED, '10'], [3, '', '', '5']] },
      { index: 2, seconds: 3600, used: [[3, '', '', '6']] });
    assert.deepEqual(rows(r.filaments), [
      { name: 'PLA #FF0000FF', grams: '10.00' },
      { name: 'Filament 3', grams: '11.00' },
    ]);
  });

  it('leaves out plates that were not sliced, and the others keep their numbers', async () => {
    const r = await read(
      { index: 1 },
      { index: 2, seconds: 3600, used: [[1, 'PLA', RED, '10']] },
      { index: 3, seconds: 0 },
      { index: 4, seconds: 3600, used: [[1, 'PLA', RED, '20']] });
    assert.deepEqual(r.plates.map((p) => p.name), ['2', '4']);
    close(r.hours, 2);
    assert.deepEqual(rows(r.filaments), [{ name: 'PLA #FF0000FF', grams: '30.00' }]);
  });

  it('numbers a plate by its place when the file gives no usable number', async () => {
    const used = [[1, 'PLA', RED, '10']];
    const r = await read({ seconds: 60, used }, { index: '<b>x', seconds: 60, used }, { index: 7, seconds: 60, used });
    assert.deepEqual(r.plates.map((p) => p.name), ['1', '2', '7']);
  });

  it('gives no plates when only one was sliced, even if it is not the first', async () => {
    const r = await read({ index: 1 }, { index: 2, seconds: 3600, used: [[1, 'PLA', RED, '10']] });
    assert.equal(r.plates, undefined);
    close(r.hours, 1);
    assert.deepEqual(rows(r.filaments), [{ name: 'PLA #FF0000FF', grams: '10.00' }]);
  });

  it('adds up the filament rows and takes no total from the slicer', async () => {
    const r = await read(
      { index: 1, seconds: 3600, weight: '999', used: [[1, 'PLA', RED, '10']] },
      { index: 2, seconds: 3600, weight: '999', used: [[1, 'PLA', RED, '20']] });
    assert.deepEqual(rows(r.filaments), [{ name: 'PLA #FF0000FF', grams: '30.00' }]);
    assert.equal(plateMassG(r), 30);
  });

  it('counts a plate that has only a time or only a weight', async () => {
    const r = await read({ index: 1, seconds: 3600 }, { index: 2, used: [[1, 'PLA', RED, '20']] });
    assert.deepEqual(r.plates.map((p) => [p.name, p.hours, plateMassG(p)]), [['1', 1, 0], ['2', 0, 20]]);
    close(r.hours, 1);
    assert.deepEqual(rows(r.filaments), [{ name: 'PLA #FF0000FF', grams: '20.00' }]);
  });

  it('reads one plate, as before, when no plate has a weight', async () => {
    const r = await read({ index: 1, seconds: 3600 }, { index: 2, seconds: 7200 });
    assert.equal(r.plates, undefined);
    close(r.hours, 1);
    assert.deepEqual(r.filaments, []);
  });

  it('refuses a file with more plates than could be ticked', async () => {
    const many = (n) => read(...Array.from({ length: n }, () => ({ seconds: 60, used: [[1, 'PLA', RED, '1']] })));
    assert.equal((await many(1000)).plates.length, 1000);
    await assert.rejects(many(1001), /too many plates/);
  });

  it('checks each plate by itself, not the sum', async () => {
    const used = (g) => [[1, 'PLA', RED, String(g)]];
    const hours = (h) => h * 3600;
    // 600 h and 12 kg together, but no single print is that long or heavy.
    assert.deepEqual(parseWarnings(await read(
      { index: 1, seconds: hours(300), used: used(6000) }, { index: 2, seconds: hours(300), used: used(6000) })), []);
    assert.deepEqual(parseWarnings(await read(
      { index: 1, seconds: hours(2), used: used(20) }, { index: 5, seconds: hours(600), used: used(6000) })),
    ['plate 5: print time of 600h 0m is unusually long']);
    // The sum hides a plate whose weight does not fit its time.
    assert.deepEqual(parseWarnings(await read(
      { index: 1, seconds: hours(10), used: used(100) }, { index: 2, seconds: hours(1), used: used(400) })),
    ['plate 2: 400 g per hour is unusual']);
    const bad = Array.from({ length: 40 }, (_, i) => ({ index: i + 1, seconds: hours(600), used: used(6000) }));
    assert.equal(parseWarnings(await read(...bad)).length, 3);
  });

  it('adds up no plates to nothing', () => {
    assert.deepEqual(sumPlates([]), { hours: 0, filaments: [] });
  });
});

describe('parse3mf: geometry estimator', () => {
  it('estimates a 1 cm³ cube with default density, fill and speed', async () => {
    const r = await parse3mf(fixture('cube-model-only.3mf'));
    assert.equal(r.estimated, true);
    close(r.meshVolumeCm3, 1);
    // 1 cm³ × 1.24 g/cm³ × 30 % = 0.372 g; 18 g/h.
    assert.deepEqual(rows(r.filaments), [{ name: 'Estimated · adjust if needed', grams: '0.37' }]);
    close(r.hours, 0.372 / 18);
  });

  it('uses the density, fill and printer speed from settings', async () => {
    settings.estDensity = '2';
    settings.estFillPct = '50';
    setPrinters([{ id: 1, name: 'P', gramsPerHour: '10', swapPct: '' }]);
    const r = await parse3mf(fixture('cube-model-only.3mf'));
    assert.equal(r.filaments[0].grams, '1.00');
    close(r.hours, 0.1);
  });

  it('follows components into 3D/Objects/*.model', async () => {
    const r = await parse3mf(fixture('cube-components.3mf'));
    close(r.meshVolumeCm3, 1);
  });

  it('splits grams by paint colour and adds colour-swap time', async () => {
    const r = await parse3mf(fixture('two-color.3mf'));
    assert.deepEqual(rows(r.filaments), [
      { name: 'Est. PLA #FF0000FF', grams: '0.25' },
      { name: 'Est. filament 2 (paint 2)', grams: '0.12' },
    ]);
    close(r.hours, (0.372 / 18) * 1.25);
  });

  it('applies the build-item scale transform', async () => {
    const r = await parse3mf(fixture('scaled-build.3mf'));
    close(r.meshVolumeCm3, 8);
  });

  it('counts a mirrored item (negative determinant) as positive volume', async () => {
    const r = await parse3mf(fixture('mirrored-build.3mf'));
    close(r.meshVolumeCm3, 1);
  });

  it('compounds component transforms through nested components', async () => {
    // 2 (X) × 3 (Z) = 6 cm³; objects used only as components are not counted again.
    const r = await parse3mf(fixture('nested-components.3mf'));
    close(r.meshVolumeCm3, 6);
  });

  it('counts each build item (copies on the plate)', async () => {
    const r = await parse3mf(fixture('two-copies.3mf'));
    close(r.meshVolumeCm3, 2);
  });

  it('counts each mesh object once when there is no <build>', async () => {
    const r = await parse3mf(fixture('no-build.3mf'));
    close(r.meshVolumeCm3, 1);
  });

  it('skips a triangle with an out-of-range vertex index', async () => {
    const r = await parse3mf(fixture('bad-vertex-index.3mf'));
    assert.ok(r.meshVolumeCm3 > 0);
  });
});

describe('parse3mf: phase 2 regressions', () => {
  it('parser-1: parts nested inside an object keep their own extruders', async () => {
    const r = await parse3mf(fixture('nested-parts.3mf'));
    assert.equal(r.filaments.length, 2);
  });

  it('parser-6: a non-numeric plate prediction gives 0 hours, not NaN', async () => {
    const r = await parse3mf(fixture('plate-json-nan.3mf'));
    assert.ok(Number.isFinite(r.hours));
  });
});

describe('parse3mf: bad input', () => {
  it('rejects a truncated model file as model-only', async () => {
    await assert.rejects(parse3mf(fixture('truncated-model.3mf')), /only the model \+ previews/);
  });

  it('rejects a model with no mesh as model-only', async () => {
    await assert.rejects(parse3mf(fixture('previews-only.3mf')), /only the model \+ previews/);
  });

  it('rejects a project with no usable data and counts the files', async () => {
    await assert.rejects(parse3mf(fixture('no-print-data.3mf')), /No print data in 3MF\. 2 files found\./);
  });

  it('rejects a file that is not a zip', async () => {
    await assert.rejects(parse3mf(fixture('not-a-zip.3mf')));
  });

  it('rejects a zip cut in half', async () => {
    await assert.rejects(parse3mf(fixture('truncated-zip.3mf')));
  });

  it('says so when the zip library is missing', async () => {
    const saved = globalThis.JSZip;
    delete globalThis.JSZip;
    try {
      await assert.rejects(parse3mf(fixture('cube-model-only.3mf')), /Zip library not loaded/);
    } finally {
      globalThis.JSZip = saved;
    }
  });
});

describe('parser-12', () => {
  it('parser-12: reads "; total filament weight [g] =" headers', () => {
    const r = parseGcode(['; estimated printing time (normal mode) = 1h 0m 0s', '; total filament weight [g] = 7.5', ''].join('\n'));
    assert.deepEqual(rows(r.filaments), [{ name: '', grams: '7.50' }]);
    const r2 = parseGcode('; filament_used[g] = 3.0'.concat('\n'));
    assert.deepEqual(rows(r2.filaments), [{ name: '', grams: '3.00' }]);
  });

  it('parser-12: Prusa config is not read when an earlier strategy found the time', async () => {
    const saved = globalThis.JSZip;
    const reads = [];
    const files = {
      'Metadata/plate_1.json': { dir: false, async: async () => JSON.stringify({ prediction: 7200, filament_use_g: [5] }) },
      'Metadata/Slic3r_PE.config': { dir: false, async: async () => { reads.push('cfg'); return '<config><metadata type="project" key="estimated_printing_time" value="9h"/></config>'; } },
    };
    globalThis.JSZip = { loadAsync: async () => ({ files, file: (p) => files[p] || null }) };
    try {
      const r = await parse3mf(new Uint8Array(1));
      assert.equal(r.hours, 2);
      assert.deepEqual(reads, []);
    } finally { globalThis.JSZip = saved; }
  });
});
