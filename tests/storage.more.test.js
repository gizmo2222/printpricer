import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp, enterCloudMode, setPrinters } from './helpers/reset.js';
import { el } from './helpers/env.js';
import {
  state, settings, SETTINGS_KEY, SPOOLS_KEY, HISTORY_KEY, PRINTERS_KEY, PRODUCTS_KEY,
} from '../printpricer/js/state.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import {
  saveSettings, saveSpools, saveHistory, savePrinters, saveProducts, seedGroupCollection,
  loadSpools, loadHistory, loadPrinters, loadProducts, getActivePrinter,
  loadActivePrinterId, saveActivePrinterId,
} from '../printpricer/js/storage.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const tick = () => new Promise(r => setTimeout(r, 10));
const stored = key => JSON.parse(localStorage.getItem(key));

let saved;
let sets;     // [{ path, data }]
let deletes;  // [path]
let setImpl;  // (path, data) => Promise
let delImpl;  // (path) => Promise
let realWarn, realError;

beforeEach(() => {
  resetApp();
  saved = { ...fb };
  sets = [];
  deletes = [];
  setImpl = async () => {};
  delImpl = async () => {};
  fb.db = 'DB';
  fb.doc = (_db, ...p) => p.join('/');
  fb.setDoc = (path, data) => { sets.push({ path, data }); return setImpl(path, data); };
  fb.deleteDoc = path => { deletes.push(path); return delImpl(path); };
  realWarn = console.warn; realError = console.error;
  console.warn = () => {};
  console.error = () => {};
});
afterEach(() => {
  Object.assign(fb, saved);
  console.warn = realWarn;
  console.error = realError;
  state.isApplyingRemote = false;
});

describe('read helpers', () => {
  it('fall back to [] for missing or corrupt JSON', () => {
    assert.deepEqual(loadSpools(), []);
    localStorage.setItem(SPOOLS_KEY, '{not json');
    assert.deepEqual(loadSpools(), []);
    localStorage.setItem(HISTORY_KEY, '[{"id":1}]');
    assert.deepEqual(loadHistory(), [{ id: 1 }]);
    assert.deepEqual(loadPrinters(), []);
    assert.deepEqual(loadProducts(), []);
  });

  it('active printer id round-trips and null clears it', () => {
    assert.equal(loadActivePrinterId(), null);
    saveActivePrinterId(7);
    assert.equal(loadActivePrinterId(), '7');
    saveActivePrinterId(null);
    assert.equal(loadActivePrinterId(), null);
  });

  it('getActivePrinter matches by string id and is null when unknown', () => {
    setPrinters([{ id: 1, name: 'A' }, { id: 2, name: 'B' }], 2);
    assert.equal(getActivePrinter().name, 'B');
    saveActivePrinterId(99);
    assert.equal(getActivePrinter(), null);
    saveActivePrinterId(null);
    assert.equal(getActivePrinter(), null);
  });
});

describe('saveSettings', () => {
  it('writes localStorage and makes no cloud call when signed out', () => {
    settings.markup = 12;
    saveSettings();
    assert.equal(stored(SETTINGS_KEY).markup, 12);
    assert.equal(sets.length, 0);
  });

  it('pushes a copy to groups/<gid>/settings/main in cloud mode', async () => {
    enterCloudMode();
    settings.markup = 33;
    saveSettings();
    assert.equal(sets.length, 1);
    assert.equal(sets[0].path, 'groups/g1/settings/main');
    assert.equal(sets[0].data.markup, 33);
    assert.notEqual(sets[0].data, settings, 'a copy, not the live singleton');
    assert.match(el('sync-indicator').textContent, /syncing 1/);
    await tick();
    assert.match(el('sync-indicator').textContent, /synced/);
    assert.equal(state.pending.settings, 0);
  });

  it('skips the cloud while applying a remote snapshot but still writes locally', () => {
    enterCloudMode();
    state.isApplyingRemote = true;
    settings.markup = 5;
    saveSettings();
    assert.equal(stored(SETTINGS_KEY).markup, 5);
    assert.equal(sets.length, 0);
  });

  it('toasts the error code when the push is rejected and clears pending', async () => {
    enterCloudMode();
    setImpl = () => Promise.reject(Object.assign(new Error('nope'), { code: 'permission-denied' }));
    saveSettings();
    await tick();
    assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync settings to your group (no permission; check you are still a member).');
    assert.ok(el('toast').classList.contains('error'));
    assert.equal(state.pending.settings, 0);
  });

  it('falls back to the error message when there is no code', async () => {
    enterCloudMode();
    setImpl = () => Promise.reject(new Error('offline'));
    saveSettings();
    await tick();
    assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync settings to your group.');
  });
});

describe('collection savers: local writes and routing', () => {
  const cases = [
    ['saveSpools', saveSpools, SPOOLS_KEY, 'spools'],
    ['saveHistory', saveHistory, HISTORY_KEY, 'archive'],
    ['savePrinters', savePrinters, PRINTERS_KEY, 'printers'],
    ['saveProducts', saveProducts, PRODUCTS_KEY, 'products'],
  ];
  for (const [name, save, key, coll] of cases) {
    it(`${name} writes ${key} and pushes to groups/g1/${coll}`, async () => {
      enterCloudMode();
      save([{ id: 5, name: 'x' }]);
      assert.deepEqual(stored(key), [{ id: 5, name: 'x' }]);
      await tick();
      assert.deepEqual(sets, [{ path: `groups/g1/${coll}/5`, data: { name: 'x' } }]);
    });
  }

  it('does not touch the cloud when signed out', async () => {
    saveSpools([{ id: 1 }]);
    await tick();
    assert.deepEqual(stored(SPOOLS_KEY), [{ id: 1 }]);
    assert.equal(sets.length + deletes.length, 0);
    assert.equal(state.pending.spools ?? 0, 0);
  });

  it('does not touch the cloud while applying a remote snapshot', async () => {
    enterCloudMode();
    state.isApplyingRemote = true;
    savePrinters([{ id: 1 }]);
    await tick();
    assert.deepEqual(stored(PRINTERS_KEY), [{ id: 1 }]);
    assert.equal(sets.length + deletes.length, 0);
  });
});

describe('pushDiff diffing', () => {
  it('sets new and changed docs only, without the id field', async () => {
    enterCloudMode();
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 1, name: 'same', g: 1 }, { id: 2, name: 'old', g: 1 },
    ]));
    saveSpools([
      { id: 1, name: 'same', g: 1 }, { id: 2, name: 'new', g: 1 }, { id: 3, name: 'added', g: 9 },
    ]);
    await tick();
    assert.deepEqual(sets.map(s => s.path).sort(), ['groups/g1/spools/2', 'groups/g1/spools/3']);
    assert.deepEqual(sets.find(s => s.path.endsWith('/2')).data, { name: 'new', g: 1 });
    assert.deepEqual(sets.find(s => s.path.endsWith('/3')).data, { name: 'added', g: 9 });
    assert.equal(deletes.length, 0);
  });

  it('deletes docs that disappeared', async () => {
    enterCloudMode();
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 1 }, { id: 2 }, { id: 3 }]));
    saveProducts([{ id: 2 }]);
    await tick();
    assert.deepEqual(deletes.sort(), ['groups/g1/products/1', 'groups/g1/products/3']);
    assert.equal(sets.length, 0);
  });

  it('treats numeric and string ids as the same doc (set, never delete)', async () => {
    enterCloudMode();
    localStorage.setItem(PRINTERS_KEY, JSON.stringify([{ id: 4, n: 1 }]));
    savePrinters([{ id: '4', n: 1 }]);
    await tick();
    assert.deepEqual(sets.map(s => s.path), ['groups/g1/printers/4']);
    assert.equal(deletes.length, 0);
  });

  it('pushes nothing when the data is unchanged', async () => {
    enterCloudMode();
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ id: 1, q: 2 }]));
    saveHistory([{ id: 1, q: 2 }]);
    await tick();
    assert.equal(sets.length + deletes.length, 0);
  });

  it('uses the group id current at call time', async () => {
    enterCloudMode();
    state.groupId = 'other';
    saveSpools([{ id: 1 }]);
    await tick();
    assert.equal(sets[0].path, 'groups/other/spools/1');
  });
});

describe('pushDiff failures', () => {
  it('toasts the first error code, clears pending, and retries the failed doc', async () => {
    enterCloudMode();
    setImpl = path => (path.endsWith('/10')
      ? Promise.reject(Object.assign(new Error('x'), { code: 'unavailable' }))
      : Promise.resolve());
    saveHistory([{ id: 10, a: 1 }, { id: 11, a: 2 }]);
    await tick();
    assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync history to your group (offline; it retries on your next save).');
    assert.equal(state.pending.history, 0);
    // Next save with unchanged data re-sends only the failed doc.
    sets.length = 0;
    setImpl = async () => {};
    saveHistory([{ id: 10, a: 1 }, { id: 11, a: 2 }]);
    await tick();
    assert.deepEqual(sets.map(s => s.path), ['groups/g1/archive/10']);
  });

  it('a rejected delete is reported and retried on the next save', async () => {
    enterCloudMode();
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 1 }, { id: 2 }]));
    delImpl = () => Promise.reject(Object.assign(new Error('d'), { code: 'denied' }));
    saveProducts([{ id: 2 }]);
    await tick();
    assert.deepEqual(deletes, ['groups/g1/products/1']);
    assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync products to your group.');
    // doc 1 is already gone from local storage, but the failed id is retried
    deletes.length = 0;
    delImpl = async () => {};
    saveProducts([{ id: 2 }]);
    await tick();
    assert.deepEqual(deletes, ['groups/g1/products/1']);
    // and once it succeeded it is not retried again
    deletes.length = 0;
    saveProducts([{ id: 2 }]);
    await tick();
    assert.equal(deletes.length, 0);
  });

  it('a doc that failed to save and was then removed gets deleted, not re-set', async () => {
    enterCloudMode();
    setImpl = () => Promise.reject(new Error('bad'));
    savePrinters([{ id: 8, n: 1 }]);
    await tick();
    sets.length = 0;
    setImpl = async () => {};
    savePrinters([]);
    await tick();
    assert.equal(sets.length, 0);
    assert.deepEqual(deletes, ['groups/g1/printers/8']);
  });

  it('toasts the message when the error has no code', async () => {
    enterCloudMode();
    setImpl = () => Promise.reject(new Error('boom'));
    saveSpools([{ id: 21 }]);
    await tick();
    assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync spools to your group.');
    assert.equal(state.pending.spools, 0);
  });

  for (const [label, reason] of [['undefined', undefined], ['null', null], ['zero', 0], ['empty string', '']]) {
    it(`pushDiff-falsy: a push rejected with ${label} still toasts and is retried`, async () => {
      enterCloudMode();
      setImpl = () => Promise.reject(reason);
      saveSpools([{ id: 31 }]);
      await tick();
      assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync spools to your group.');
      assert.equal(state.pending.spools, 0);
      sets.length = 0;
      setImpl = async () => {};
      saveSpools([{ id: 31 }]);
      await tick();
      assert.deepEqual(sets.map(s => s.path), ['groups/g1/spools/31']);
    });
  }

  it('sums pending counts across kinds for the sync indicator', async () => {
    enterCloudMode();
    let release;
    const gate = new Promise(r => { release = r; });
    setImpl = () => gate;
    saveSpools([{ id: 1 }]);
    savePrinters([{ id: 1 }]);
    await tick();
    assert.match(el('sync-indicator').textContent, /syncing 2/);
    release();
    await tick();
    assert.match(el('sync-indicator').textContent, /synced/);
  });
});

describe('seedGroupCollection', () => {
  it('writes every item without its id, using string ids and the current group', async () => {
    enterCloudMode();
    await seedGroupCollection('spools', [{ id: 1, name: 'a' }, { id: 'x', name: 'b' }]);
    assert.deepEqual(sets, [
      { path: 'groups/g1/spools/1', data: { name: 'a' } },
      { path: 'groups/g1/spools/x', data: { name: 'b' } },
    ]);
  });

  it('honours an explicit group id', async () => {
    await seedGroupCollection('products', [{ id: 3 }], 'g77');
    assert.deepEqual(sets, [{ path: 'groups/g77/products/3', data: {} }]);
  });

  it('does nothing without a group id', async () => {
    await seedGroupCollection('spools', [{ id: 1 }]);
    assert.equal(sets.length, 0);
  });

  it('rejects when any write fails', async () => {
    enterCloudMode();
    setImpl = path => (path.endsWith('/2') ? Promise.reject(new Error('too big')) : Promise.resolve());
    await assert.rejects(seedGroupCollection('archive', [{ id: 1 }, { id: 2 }]), /too big/);
  });

  it('writes nothing for an empty collection', async () => {
    enterCloudMode();
    await seedGroupCollection('spools', []);
    assert.equal(sets.length, 0);
  });
});

describe('mutation-pass additions', () => {
  it('reports the FIRST of several errors, not the last', async () => {
    enterCloudMode();
    setImpl = path => Promise.reject(Object.assign(new Error('x'), { code: path.endsWith('/1') ? 'first' : 'second' }));
    saveSpools([{ id: 1 }, { id: 2 }]);
    await tick();
    assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync spools to your group.');
  });

  it('a failure in a later job is still reported and retried', async () => {
    enterCloudMode();
    setImpl = path => (path.endsWith('/11')
      ? Promise.reject(Object.assign(new Error('x'), { code: 'late' }))
      : Promise.resolve());
    saveHistory([{ id: 10, a: 1 }, { id: 11, a: 2 }]);
    await tick();
    assert.equal(el('toast').textContent, 'Saved in this browser, but could not sync history to your group.');
    sets.length = 0;
    setImpl = async () => {};
    saveHistory([{ id: 10, a: 1 }, { id: 11, a: 2 }]);
    await tick();
    assert.deepEqual(sets.map(s => s.path), ['groups/g1/archive/11']);
  });

  it('saveActivePrinterId(0) stores "0" rather than clearing', () => {
    saveActivePrinterId(5);
    saveActivePrinterId(0);
    assert.equal(loadActivePrinterId(), '0');
  });

  it('seedGroupCollection passes the doc id to Firestore as a string', async () => {
    enterCloudMode();
    const seen = [];
    fb.doc = (_db, ...p) => { seen.push(p); return p.join('/'); };
    await seedGroupCollection('spools', [{ id: 7, n: 1 }]);
    assert.strictEqual(seen[0][3], '7');
  });
});
