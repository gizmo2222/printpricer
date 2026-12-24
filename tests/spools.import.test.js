import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, docHandlers, resetElListeners } from './helpers/env.js';
import { resetApp, enterCloudMode } from './helpers/reset.js';
import { SPOOLS_KEY, settings } from '../printpricer/js/state.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { num } from '../printpricer/js/utils.js';
import { loadSpools, saveSpools } from '../printpricer/js/storage.js';
import {
  parseCsv, parseSpoolCsv, importSpoolsFromFile, initSpoolsUI, MAX_CSV_BYTES, MAX_CSV_ROWS,
} from '../printpricer/js/spools.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const csvFile = text => ({ size: text.length, text: async () => text });
const toastEl = () => el('toast');

// Header rows of the two real exports, taken from each tool's export code on 2026-12-23, not from a running copy:
// Spoolman 0.27.1 (spoolman/export.py over database/models.py) and OctoPrint-SpoolManager (CSVExportImporter.py).
const SPOOLMAN = ('archived,comment,filament.article_number,filament.color_hex,filament.comment,filament.density,'
  + 'filament.diameter,filament.external_id,filament.id,filament.material,filament.multi_color_direction,'
  + 'filament.multi_color_hexes,filament.name,filament.price,filament.registered,filament.settings_bed_temp,'
  + 'filament.settings_extruder_temp,filament.spool_weight,filament.tags,filament.vendor.comment,'
  + 'filament.vendor.empty_spool_weight,filament.vendor.external_id,filament.vendor.id,filament.vendor.name,'
  + 'filament.vendor.registered,filament.vendor_id,filament.weight,filament_id,first_used,id,initial_weight,last_used,'
  + 'location,lot_nr,price,registered,spool_weight,tags,used_weight').split(',');
const SPOOLMANAGER = ['Spool Name', 'Color Name', 'Color Code [hex]', 'Vendor', 'Material', 'Serialnumber', 'Density [g/cm3]',
  'Diameter [mm]', 'Diameter Tolerance[mm]', 'Flow rate compensation [%]', 'Temperature [C]', 'Bed Temperature [C]',
  'Enclosure Temperature [C]', 'Offset Temperature [C]', 'Offset Bed Temperature [C]', 'Offset Enclosure Temperature [C]',
  'Total weight [g]', 'Spool weight [g]', 'Used weight [g]', 'Total length [mm]', 'Used length [mm]',
  'First use [dd.mm.yyyy hh:mm]', 'Last use [dd.mm.yyyy hh:mm]', 'Purchased from', 'Purchased on [dd.mm.yyyy]', 'Cost',
  'Cost unit', 'Note'];
/** A file as Spoolman writes it: CRLF, quotes only where needed, an empty cell for a missing value. */
const spoolman = (...rows) => [SPOOLMAN, ...rows.map(r => SPOOLMAN.map(h => r[h] ?? ''))].map(r => r.join(',') + '\r\n').join('');
/** A file as SpoolManager writes it: LF, every cell in quotes, inner quotes left as they are, - for a missing value. */
const spoolManager = (...rows) => [SPOOLMANAGER, ...rows.map(r => SPOOLMANAGER.map(h => r[h] ?? '-'))]
  .map(r => r.map(c => `"${c}"`).join(',') + '\n').join('');

describe('parseCsv', () => {
  it('splits plain rows on LF and CRLF and ignores blank lines', () => {
    assert.deepEqual(parseCsv('a,b\n1,2\r\n\r\n3,4\r\n'), [['a', 'b'], ['1', '2'], ['3', '4']]);
  });
  it('handles quoted commas, doubled quotes and newlines inside quotes', () => {
    assert.deepEqual(parseCsv('n,m\n"Red, glossy","say ""hi"""\n"two\nlines",x'),
      [['n', 'm'], ['Red, glossy', 'say "hi"'], ['two\nlines', 'x']]);
  });
  it('strips a BOM and keeps empty fields and a last row with no newline', () => {
    assert.deepEqual(parseCsv('﻿a,b,c\n1,,3'), [['a', 'b', 'c'], ['1', '', '3']]);
  });
});

describe('parseSpoolCsv', () => {
  beforeEach(resetApp);

  it('maps the main columns onto the existing spool fields', () => {
    const { spools, skipped } = parseSpoolCsv(
      'Name,Material,Colour,Cost/kg,Remaining,Spool weight\nBlack PLA,pla,#112233,"1,5",400,750\n', 1000);
    assert.equal(skipped, 0);
    assert.deepEqual(spools, [{
      id: 1000, name: 'Black PLA', material: 'PLA', color: '#112233',
      costPerKg: 1.5, spoolGrams: 750, remainingGrams: 400, notes: '', refillHistory: [],
    }]);
  });

  it('still reads a hand-made file with the dotted names the README used to list, price per kg', () => {
    const { spools } = parseSpoolCsv(
      'id,filament.name,filament.material,filament.color_hex,filament.price,remaining_weight,initial_weight\n'
      + '1,Galaxy,PETG,FF8800,$22.50,512,1000', 5);
    assert.equal(spools[0].name, 'Galaxy');
    assert.equal(spools[0].material, 'PETG');
    assert.equal(spools[0].color, '#FF8800');
    assert.equal(spools[0].costPerKg, 22.5);
    assert.equal(spools[0].remainingGrams, 512);
    assert.equal(spools[0].spoolGrams, 1000);
  });

  it('matches headers case-insensitively through every alias group', () => {
    const { spools } = parseSpoolCsv('SPOOL,TYPE,HEX,Price Per Kg,Weight,Net Weight\nA,ABS,000,30,100,900');
    assert.deepEqual(
      [spools[0].name, spools[0].material, spools[0].color, spools[0].costPerKg, spools[0].remainingGrams, spools[0].spoolGrams],
      ['A', 'ABS', '#000', 30, 100, 900]);
  });

  it('falls back: unknown material Other, bad colour, no cost uses default, no remaining uses spool size', () => {
    const { spools } = parseSpoolCsv('name,material,color\nMystery,Unobtainium,javascript:x');
    const s = spools[0];
    assert.equal(s.material, 'Other');
    assert.equal(s.color, '#222222');
    assert.ok(s.costPerKg > 0);
    assert.equal(s.spoolGrams, 1000);
    assert.equal(s.remainingGrams, 1000);
  });

  it('ignores a unit in square brackets after a header', () => {
    const { spools } = parseSpoolCsv('Name,Remaining [g],Net weight [g],Cost/kg [EUR]\nA,120,750,18');
    assert.deepEqual([spools[0].remainingGrams, spools[0].spoolGrams, spools[0].costPerKg], [120, 750, 18]);
  });

  it('takes used grams off the full spool only when nothing says what is left', () => {
    const { spools } = parseSpoolCsv('name,net weight,used weight,remaining\nA,750,200,\nB,750,200,90\nC,750,900,\nD,750,,');
    assert.deepEqual(spools.map(s => s.remainingGrams), [550, 90, 0, 750]);
  });

  it('keeps price, weight, net weight and spool weight in a hand-made file as they were', () => {
    const { spools } = parseSpoolCsv('name,price,weight,net weight\nA,10,100,250');
    assert.deepEqual([spools[0].costPerKg, spools[0].remainingGrams, spools[0].spoolGrams], [10, 100, 250]);
    const own = parseSpoolCsv('name,price,spool weight\nB,-,250').spools[0];
    assert.deepEqual([own.costPerKg, own.remainingGrams, own.spoolGrams], [num(settings.filamentCost) || 25, 250, 250]);
  });

  it('gives each spool its own id', () => {
    const { spools } = parseSpoolCsv('name\nA\nB\nC', 50);
    assert.deepEqual(spools.map(s => s.id), [50, 51, 52]);
  });

  it('cuts names to the 200 characters firestore.rules allows', () => {
    const { spools } = parseSpoolCsv('name\n' + 'x'.repeat(250));
    assert.equal(spools[0].name.length, 200);
  });

  it('skips rows without a name and counts them', () => {
    const { spools, skipped } = parseSpoolCsv('name,material\nA,PLA\n,PETG\n  ,ABS\nB,PLA');
    assert.deepEqual(spools.map(s => s.name), ['A', 'B']);
    assert.equal(skipped, 2);
  });

  it('never reads kilograms, ounces or percent as grams', () => {
    const left = header => parseSpoolCsv(`name,spool weight,${header}\nBlack,1000,0.75`).spools[0].remainingGrams;
    for (const unit of ['kg', ' KG ', 'mg', 'lb', 'lbs', 'oz', '%']) assert.equal(left(`Remaining [${unit}]`), 1000, unit);
    for (const h of ['Remaining [g]', 'Remaining [grams]', 'Remaining']) assert.equal(left(h), 0.75, h);
  });

  it('throws without a name column, on an empty file, and past the row cap', () => {
    assert.throws(() => parseSpoolCsv('material,color\nPLA,#fff'), /No name column/);
    assert.throws(() => parseSpoolCsv(''), /empty/);
    const big = 'name\n' + Array.from({ length: MAX_CSV_ROWS + 1 }, (_, i) => 'S' + i).join('\n');
    assert.throws(() => parseSpoolCsv(big), /more than/);
  });
});

describe('parseSpoolCsv: a Spoolman export', () => {
  beforeEach(resetApp);
  const GALAXY = {
    archived: 'False', 'filament.color_hex': 'FF8800', 'filament.density': '1.27', 'filament.diameter': '1.75',
    'filament.id': '4', 'filament.material': 'PETG', 'filament.name': 'Galaxy', 'filament.price': '22.5',
    'filament.registered': '2025-02-01 10:00:00', 'filament.spool_weight': '250.0', 'filament.vendor.name': 'Prusament',
    'filament.weight': '1000.0', filament_id: '4', id: '9', location: 'Shelf 2', used_weight: '700.0',
  };
  const one = extra => parseSpoolCsv(spoolman({ ...GALAXY, ...extra }), 5).spools[0];

  it('reads name, material, colour, brand, place, price and what is left', () => {
    assert.deepEqual(one(), {
      id: 5, name: 'Galaxy', material: 'PETG', color: '#FF8800', costPerKg: 22.5, spoolGrams: 1000, remainingGrams: 300,
      notes: '', vendor: 'Prusament', location: 'Shelf 2', refillHistory: [],
    });
  });

  it('turns the price of a full spool into a price per kg', () => {
    const small = one({ 'filament.weight': '250.0', 'filament.price': '10.0', used_weight: '0.0' });
    assert.deepEqual([small.costPerKg, small.spoolGrams, small.remainingGrams], [40, 250, 250]);
  });

  it('prefers the price and the weight set on the spool itself', () => {
    const own = one({ price: '15.0', initial_weight: '750.0', used_weight: '50.0' });
    assert.deepEqual([own.costPerKg, own.spoolGrams, own.remainingGrams], [20, 750, 700]);
  });

  it('keeps the filament price with the filament weight on a spool that was entered half used', () => {
    const half = one({ initial_weight: '500.0', used_weight: '100.0' });
    assert.deepEqual([half.costPerKg, half.spoolGrams, half.remainingGrams], [22.5, 500, 400]);
  });

  it('never reads the empty spool as filament', () => {
    const none = one({ 'filament.weight': '', spool_weight: '240.0', used_weight: '100.0' });
    assert.deepEqual([none.costPerKg, none.spoolGrams, none.remainingGrams], [22.5, 1000, 900]);
  });

  it('uses the cost from Defaults when no price was typed, and keeps a price of 0', () => {
    settings.filamentCost = '31';
    assert.equal(one({ 'filament.price': '' }).costPerKg, 31);
    assert.equal(one({ price: '0.0' }).costPerKg, 0);
  });

  it('copes with more used than there was and with a rounding rest', () => {
    assert.equal(one({ used_weight: '1200.5' }).remainingGrams, 0);
    assert.equal(one({ used_weight: '5.684341886080802e-14' }).remainingGrams, 1000);
    assert.equal(one({ used_weight: '123.45678901' }).remainingGrams, 876.54);
  });
});

describe('parseSpoolCsv: an OctoPrint SpoolManager export', () => {
  beforeEach(resetApp);
  const MATTE = {
    'Spool Name': 'Matte black', 'Color Name': 'black', 'Color Code [hex]': '#1a1a1a', Vendor: 'Extrudr', Material: 'PLA',
    'Density [g/cm3]': '1.24', 'Diameter [mm]': '1.75', 'Total weight [g]': '750.0', 'Spool weight [g]': '230.0',
    'Used weight [g]': '412.5', 'Purchased on [dd.mm.yyyy]': '01.02.2025', Cost: '21.0', 'Cost unit': '€',
  };
  const list = (...rows) => parseSpoolCsv(spoolManager(...rows.map(r => ({ ...MATTE, ...r }))), 5).spools;

  it('reads name, colour code, brand, price per kg and what is left', () => {
    assert.deepEqual(list({})[0], {
      id: 5, name: 'Matte black', material: 'PLA', color: '#1a1a1a', costPerKg: 28, spoolGrams: 750, remainingGrams: 337.5,
      notes: '', vendor: 'Extrudr', refillHistory: [],
    });
  });

  it('reads - as blank: no brand called -, the default cost, a full spool', () => {
    settings.filamentCost = '31';
    const s = list({ Vendor: '-', Cost: '-', 'Used weight [g]': '-', 'Color Code [hex]': '-' })[0];
    assert.equal('vendor' in s, false);
    assert.deepEqual([s.costPerKg, s.spoolGrams, s.remainingGrams, s.color], [31, 750, 750, '#222222']);
  });

  it('is not thrown off by an inch mark or a quoted word in a cell', () => {
    const [a, b] = list({ 'Spool Name': '2.85" ABS', Vendor: 'The "good" one', Note: '1/2"' }, { 'Spool Name': 'Next, one' });
    assert.deepEqual([a.name, a.vendor, a.remainingGrams], ['2.85" ABS', 'The "good" one', 337.5]);
    assert.deepEqual([b.name, b.remainingGrams, b.costPerKg], ['Next, one', 337.5, 28]);
  });

  it('a line break or an inch mark in a note does not make another spool', () => {
    const rows = list({ Note: 'dried twice\n\nfits the 2.85" tube, "slow"' }, { 'Spool Name': 'Next', Note: 'x\r\ny' }, { 'Spool Name': 'Last' });
    assert.deepEqual(rows.map(s => [s.name, s.remainingGrams]), [['Matte black', 337.5], ['Next', 337.5], ['Last', 337.5]]);
  });

  it('is known without its used-weight column too; the spool then counts as full', () => {
    const heads = SPOOLMANAGER.filter(h => h !== 'Used weight [g]');
    const text = [heads, heads.map(h => MATTE[h] ?? '-')].map(r => r.map(c => `"${c}"`).join(',') + '\n').join('');
    const [s] = parseSpoolCsv(text, 5).spools;
    assert.deepEqual([s.costPerKg, s.spoolGrams, s.remainingGrams], [28, 750, 750]);
  });

  it('reads the same list after a spreadsheet saved it with its own quoting', () => {
    const text = SPOOLMANAGER.join(',') + '\r\n' + SPOOLMANAGER.map(h => MATTE[h] ?? '-').join(',') + '\r\n';
    assert.deepEqual(parseSpoolCsv(text, 5).spools, list({}));
    const mixed = SPOOLMANAGER.map(h => `"${h}"`).join(',') + '\n'
      + SPOOLMANAGER.map(h => MATTE[h] ?? '-').map(c => (/^[\d.]+$/.test(c) ? c : `"${c}"`)).join(',') + '\n';
    assert.deepEqual(parseSpoolCsv(mixed, 5).spools, list({}));
  });
});

describe('importSpoolsFromFile', () => {
  let origConfirm, origCreate, asked, answer;
  beforeEach(() => {
    resetApp(); resetElListeners();
    origConfirm = globalThis.confirm; origCreate = document.createElement;
    asked = []; answer = true;
    globalThis.confirm = m => { asked.push(m); return answer; };
    // spool cards fill child nodes the fake DOM does not build; give them a sink
    document.createElement = tag => { const e = origCreate(tag); const q = e.querySelector; e.querySelector = s => (q && q.call(e, s)) || {}; return e; };
  });
  afterEach(() => { globalThis.confirm = origConfirm; document.createElement = origCreate; });

  const OLD = { id: 1, name: 'Old', material: 'PLA', color: '#222222', costPerKg: 25, spoolGrams: 1000, remainingGrams: 10 };

  it('asks with the counts, appends, saves, and undo restores the old list', async () => {
    saveSpools([OLD]);
    await importSpoolsFromFile(csvFile('name,material\nA,PLA\nB,PETG\n,ABS\n'));
    assert.equal(asked[0], 'Import 2 spools, 1 row skipped?');
    assert.deepEqual(loadSpools().map(s => s.name), ['Old', 'A', 'B']);
    assert.ok(toastEl().classList.contains('undo'));
    const keys = docHandlers('keydown');
    keys[keys.length - 1]({ altKey: true, key: 'z', preventDefault() {} });
    assert.deepEqual(loadSpools(), [OLD]);
    assert.match(toastEl().textContent, /Import undone/);
  });

  it('undo takes out the imported spools and leaves what changed since', async () => {
    saveSpools([OLD]);
    await importSpoolsFromFile(csvFile('name,material\nA,PLA\nB,PETG\n'));
    const [old, a, b] = loadSpools();
    const used = { ...old, remainingGrams: 4 }, added = { ...OLD, id: 2, name: 'Added' };
    saveSpools([used, { ...a, notes: 'opened' }, b, added]); // by a group member, or in another tab
    const keys = docHandlers('keydown');
    keys[keys.length - 1]({ altKey: true, key: 'z', preventDefault() {} });
    assert.deepEqual(loadSpools(), [used, added]);
    assert.match(toastEl().textContent, /Import undone/);
  });

  it('changes nothing when the confirm is declined', async () => {
    saveSpools([OLD]);
    await importSpoolsFromFile(csvFile('name\nA'));
    answer = false;
    await importSpoolsFromFile(csvFile('name\nB'));
    assert.deepEqual(loadSpools().map(s => s.name), ['Old', 'A']);
  });

  it('shows an error toast and saves nothing for a bad file', async () => {
    await importSpoolsFromFile(csvFile('colour\nred'));
    assert.match(toastEl().textContent, /No name column/);
    assert.equal(asked.length, 0);
    assert.equal(localStorage.getItem(SPOOLS_KEY), null);
    await importSpoolsFromFile(csvFile('name\n,\n'));
    assert.match(toastEl().textContent, /every row was missing a name/);
    await importSpoolsFromFile({ size: MAX_CSV_BYTES + 1, text: async () => 'name\nA' });
    assert.match(toastEl().textContent, /too large/);
    assert.equal(localStorage.getItem(SPOOLS_KEY), null);
  });

  it('pushes the new spools to the group in cloud mode', async () => {
    const saved = { ...fb }, pushed = [];
    fb.collection = (_d, ...p) => p.join('/');
    fb.doc = (_d, ...p) => p.join('/');
    fb.setDoc = async ref => { pushed.push(ref); };
    fb.addDoc = async () => {};
    try {
      enterCloudMode();
      await importSpoolsFromFile(csvFile('name\nCloudy\nSunny'));
      assert.equal(loadSpools().length, 2);
      assert.equal(pushed.filter(r => /spools/.test(r)).length, 2);
    } finally { Object.assign(fb, saved); }
  });

  it('wires the button to the hidden file input and imports the chosen file', async () => {
    let clicked = 0;
    el('spool-import-file').click = () => { clicked++; };
    initSpoolsUI();
    await fire('spool-import-btn', 'click');
    assert.equal(clicked, 1);
    el('spool-import-file').files = [csvFile('name\nWired')];
    await fire('spool-import-file', 'change');
    assert.equal(loadSpools()[0].name, 'Wired');
    assert.equal(el('spool-import-file').value, '');
  });
});
