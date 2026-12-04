import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, docHandlers, resetElListeners } from './helpers/env.js';
import { resetApp, enterCloudMode } from './helpers/reset.js';
import { SPOOLS_KEY } from '../printpricer/js/state.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { loadSpools, saveSpools } from '../printpricer/js/storage.js';
import {
  parseCsv, parseSpoolCsv, importSpoolsFromFile, initSpoolsUI, MAX_CSV_BYTES, MAX_CSV_ROWS,
} from '../printpricer/js/spools.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const csvFile = text => ({ size: text.length, text: async () => text });
const toastEl = () => el('toast');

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

  it('understands SpoolManager style headers and hex without a hash', () => {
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

  it('throws without a name column, on an empty file, and past the row cap', () => {
    assert.throws(() => parseSpoolCsv('material,color\nPLA,#fff'), /No name column/);
    assert.throws(() => parseSpoolCsv(''), /empty/);
    const big = 'name\n' + Array.from({ length: MAX_CSV_ROWS + 1 }, (_, i) => 'S' + i).join('\n');
    assert.throws(() => parseSpoolCsv(big), /more than/);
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
