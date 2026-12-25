import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp, enterCloudMode, setPrinters } from './helpers/reset.js';
import { fullFor, limitStorage, storedChars } from './helpers/quota.js';
import {
  state, settings, SETTINGS_KEY, SPOOLS_KEY, HISTORY_KEY, PRODUCTS_KEY, PRINTERS_KEY, ACTIVE_PRINTER_KEY,
} from '../printpricer/js/state.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import {
  buildBackup, parseBackup, describeBackup, restoreBackup, BACKUP_FORMAT, BACKUP_VERSION,
  loadSpools, loadPrinters, loadProducts, loadHistory, loadActivePrinterId,
  saveSettings, saveSpools, saveProducts, saveHistory,
} from '../printpricer/js/storage.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const tick = () => new Promise(r => setTimeout(r, 10));
const stored = key => JSON.parse(localStorage.getItem(key));
const SPOOL = { id: 1, name: 'Black PLA', material: 'PLA', color: '#222222', costPerKg: 25, spoolGrams: 1000, remainingGrams: 800 };
const PRINTER = { id: 1730000000000, name: 'X1C', watts: '120' };
const PRODUCT = { id: 1730000000001, name: 'Vase', photos: ['data:image/jpeg;base64,AAA'], filaments: [], bom: [] };
const ENTRY = { id: 1730000000002, name: 'Vase', date: '2026-11-05T12:00:00.000Z', breakdown: { total: 6.5 } };
const file = obj => JSON.stringify({ format: BACKUP_FORMAT, version: 1, ...obj });

let saved, sets, deletes, realWarn;
beforeEach(() => {
  resetApp();
  saved = { ...fb };
  sets = []; deletes = [];
  fb.db = 'DB';
  fb.doc = (_db, ...p) => p.join('/');
  fb.setDoc = async (path, data) => { sets.push({ path, data }); };
  fb.deleteDoc = async path => { deletes.push(path); };
  realWarn = console.warn; console.warn = () => {};
});
afterEach(() => { Object.assign(fb, saved); console.warn = realWarn; state.isApplyingRemote = false; });

describe('buildBackup', () => {
  it('holds settings, every collection and the active printer', () => {
    settings.kwh = '0.15';
    saveSpools([SPOOL]); setPrinters([PRINTER]);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([PRODUCT]));
    localStorage.setItem(HISTORY_KEY, JSON.stringify([ENTRY]));
    const b = buildBackup();
    assert.equal(b.format, BACKUP_FORMAT);
    assert.equal(b.version, BACKUP_VERSION);
    assert.match(b.exportedAt, /^\d{4}-\d{2}-\d{2}T/);
    assert.equal(b.settings.kwh, '0.15');
    assert.deepEqual(b.spools, [SPOOL]);
    assert.deepEqual(b.printers, [PRINTER]);
    assert.deepEqual(b.products, [PRODUCT]);
    assert.deepEqual(b.archive, [ENTRY]);
    assert.equal(b.activePrinterId, String(PRINTER.id));
  });
  it('round-trips through JSON and parseBackup', () => {
    saveSpools([SPOOL]);
    const b = parseBackup(JSON.stringify(buildBackup()));
    assert.deepEqual(b.spools, [SPOOL]);
    assert.deepEqual(b.archive, []);
    assert.equal(describeBackup(b), 'defaults, 1 spools, 0 printers, 0 products, 0 archive entries');
  });
});

describe('parseBackup', () => {
  const bad = (text, re) => assert.throws(() => parseBackup(text), re);
  it('refuses non-JSON, other JSON and a missing format', () => {
    bad('not json', /not a Print Pricer backup/);
    bad('[]', /not a Print Pricer backup/);
    bad('null', /not a Print Pricer backup/);
    bad(JSON.stringify({ spools: [] }), /not a Print Pricer backup/);
  });
  it('refuses a newer version or a missing version', () => {
    bad(file({ version: 2 }), /newer version/);
    bad(JSON.stringify({ format: BACKUP_FORMAT }), /newer version/);
  });
  it('refuses damaged collections', () => {
    bad(file({ spools: {} }), /spools in this backup are damaged/);
    bad(file({ printers: [null] }), /printers/);
    bad(file({ products: [{ name: 'no id' }] }), /products/);
    bad(file({ archive: [{ id: '<img>' }] }), /archive entries/);
    bad(file({ archive: [{ id: 1.5 }] }), /archive entries/);
    bad(file({ spools: [{ id: 1 }, { id: '1' }] }), /spools/);
    bad(file({ spools: [[1]] }), /spools/);
    bad(file({ settings: [] }), /defaults/);
  });
  // Each of these used to be accepted: the data was replaced, then the redraw threw.
  it('refuses names, lists and maps of the wrong kind', () => {
    const wrong = {
      spools:   [{ name: 5 }, { name: null }, { refillHistory: 'x' }, { refillHistory: [null] }],
      printers: [{ name: {} }, { preset: 5 }, { preset: ['a|b'] }],
      products: [{ name: 5 }, { filaments: 'PLA' }, { filaments: {} }, { filaments: [null] }, { filaments: [{ name: 5 }] },
        { bom: 3 }, { bom: [['Magnet']] }, { photos: 'data:image/jpeg;base64,AAA' }],
      archive:  [{ name: 5 }, { customerName: 5 }, { printerName: {} }, { filaments: 'PLA' }, { filaments: [null] }, { breakdown: 'x' },
        { settingsSnapshot: [] }, { addons: [] }, { addons: { bom: {} } }, { addons: { bom: [{ name: 5 }] } }, { addons: { photos: 'x' } }],
    };
    const good = { spools: SPOOL, printers: PRINTER, products: PRODUCT, archive: ENTRY };
    const label = { spools: 'spools', printers: 'printers', products: 'products', archive: 'archive entries' };
    for (const [part, cases] of Object.entries(wrong)) for (const c of cases) {
      const text = file({ [part]: [good[part], { ...good[part], id: 77, ...c }] });
      assert.throws(() => parseBackup(text), { message: `The ${label[part]} in this backup are damaged.` }, `${part} ${JSON.stringify(c)}`);
    }
  });
  it('accepts items without those fields, as older versions wrote them', () => {
    const old = { spools: [{ id: 1, name: '' }], printers: [{ id: 2 }], products: [{ id: 3, photo: 'x', filaments: null }],
      archive: [{ id: 4 }, { id: 5, printerName: null, addons: null, breakdown: null }, { id: 6, addons: {}, filaments: [{ grams: '5' }] }] };
    const b = parseBackup(file(old));
    for (const part of Object.keys(old)) assert.deepEqual(b[part], old[part], part);
  });
  it('keeps only known settings keys with string or number values', () => {
    const b = parseBackup(file({ settings: { kwh: '0.2', marginPct: 30, evil: 'x', businessName: { a: 1 } } }));
    assert.deepEqual(b.settings, { kwh: '0.2', marginPct: 30 });
  });
  it('leaves out parts that are not in the file', () => {
    const b = parseBackup(file({ spools: [SPOOL] }));
    assert.equal(b.settings, undefined);
    assert.equal(b.printers, undefined);
    assert.equal(describeBackup(b), '1 spools');
  });
  it('keeps a valid active printer id and drops a bad one', () => {
    assert.equal(parseBackup(file({ activePrinterId: 17 })).activePrinterId, '17');
    assert.equal(parseBackup(file({ activePrinterId: '"x' })).activePrinterId, undefined);
  });
});

describe('restoreBackup', () => {
  it('replaces settings and the collections present, keeps the rest', () => {
    settings.kwh = '0.5'; settings.businessName = 'Old';
    saveSpools([{ ...SPOOL, id: 9, name: 'Old spool' }]);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([PRODUCT]));
    restoreBackup(parseBackup(file({ settings: { kwh: '0.2' }, spools: [SPOOL], printers: [PRINTER], activePrinterId: PRINTER.id })));
    assert.equal(settings.kwh, '0.2');
    assert.equal(settings.businessName, '', 'keys missing from the backup fall back to defaults');
    assert.equal(stored(SETTINGS_KEY).kwh, '0.2');
    assert.deepEqual(loadSpools(), [SPOOL]);
    assert.deepEqual(loadPrinters(), [PRINTER]);
    assert.deepEqual(loadProducts(), [PRODUCT], 'products were not in the file');
    assert.equal(loadActivePrinterId(), String(PRINTER.id));
  });
  it('ignores an active printer id that is not among the printers', () => {
    setPrinters([PRINTER]);
    restoreBackup(parseBackup(file({ activePrinterId: 'missing' })));
    assert.equal(loadActivePrinterId(), String(PRINTER.id));
  });
  it('local mode pushes nothing', async () => {
    restoreBackup(parseBackup(file({ settings: {}, spools: [SPOOL] })));
    await tick();
    assert.equal(sets.length, 0);
  });
  it('in a group, pushes settings and per-doc diffs through the savers', async () => {
    enterCloudMode();
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ ...SPOOL, id: 9 }]));
    restoreBackup(parseBackup(file({ settings: { kwh: '0.2' }, spools: [SPOOL], archive: [ENTRY] })));
    await tick();
    const paths = sets.map(s => s.path).sort();
    assert.deepEqual(paths, ['groups/g1/archive/' + ENTRY.id, 'groups/g1/settings/main', 'groups/g1/spools/1']);
    assert.deepEqual(deletes, ['groups/g1/spools/9']);
    assert.equal(sets.find(s => s.path.endsWith('spools/1')).data.id, undefined, 'id is the doc id, not a field');
    assert.deepEqual(loadHistory(), [ENTRY]);
  });
});

describe('restoreBackup when browser storage is full', () => {
  const KEYS = [SETTINGS_KEY, SPOOLS_KEY, PRINTERS_KEY, PRODUCTS_KEY, HISTORY_KEY, ACTIVE_PRINTER_KEY];
  const raw = () => Object.fromEntries(KEYS.map(k => [k, localStorage.getItem(k)]));
  const long = (item, chars) => ({ ...item, notes: 'x'.repeat(chars) });
  const backup = parts => parseBackup(file({
    settings: { kwh: '0.2' }, spools: [SPOOL], printers: [PRINTER], products: [PRODUCT], archive: [ENTRY], activePrinterId: PRINTER.id, ...parts,
  }));
  /** Restore, and check that it failed without leaving a trace. */
  async function failsWithoutTrace(b) {
    enterCloudMode();
    const stored = raw(), memory = { ...settings };
    let error = null;
    try { restoreBackup(b); } catch (err) { error = err; }
    await tick();
    assert.deepEqual(raw(), stored, 'what is stored');
    assert.deepEqual(settings, memory, 'the settings in memory');
    assert.deepEqual([...sets, ...deletes], [], 'nothing went to the group');
    assert.match(error.message, /storage is full.*nothing was changed/);
    assert.equal(error.code, undefined, 'friendlyError() shows the message of an error without a code only');
  }
  let lift;
  beforeEach(() => {
    lift = () => {};
    Object.assign(settings, { kwh: '0.5', businessName: 'Old' });
    saveSettings();
    saveSpools([{ ...SPOOL, id: 9 }]);
    setPrinters([{ ...PRINTER, id: 7 }]);
    saveProducts([{ ...PRODUCT, id: 8 }]);
    saveHistory([long({ ...ENTRY, id: 6 }, 4000)]);
  });
  afterEach(() => lift());

  for (const key of KEYS) {
    it(`changes nothing with no room for ${key}`, async () => {
      lift = fullFor(key);
      await failsWithoutTrace(backup());
    });
  }
  it('puts back the lists that were stored before one did not fit', async () => {
    // The spools fit once the archive is shorter, the products never do. Putting
    // the archive back before the spools would run out of room again.
    lift = limitStorage(storedChars() + 100);
    await failsWithoutTrace(backup({ spools: [long(SPOOL, 2900)], products: [long(PRODUCT, 5000)], archive: [long(ENTRY, 1000)] }));
  });
  it('restores a backup that fits only once the old archive is gone, and the way back', () => {
    const before = buildBackup(), old = raw();
    lift = limitStorage(storedChars() + 100);
    restoreBackup(backup({ spools: [long(SPOOL, 4000)] }));
    assert.equal(loadSpools()[0].notes.length, 4000);
    assert.deepEqual(loadHistory(), [ENTRY]);
    assert.equal(settings.kwh, '0.2');
    assert.equal(document.getElementById('toast').textContent, '', 'a list that had to wait is no error');
    restoreBackup(before);
    assert.deepEqual(raw(), old);
    assert.equal(settings.kwh, '0.5');
  });
  it('the way back leaves no printer active when none was', () => {
    for (const id of [null, 'gone']) {
      if (id) localStorage.setItem(ACTIVE_PRINTER_KEY, id); else localStorage.removeItem(ACTIVE_PRINTER_KEY);
      const before = buildBackup();
      restoreBackup(backup());
      assert.equal(loadActivePrinterId(), String(PRINTER.id));
      restoreBackup(before);
      assert.equal(loadActivePrinterId(), null);
    }
  });
});
