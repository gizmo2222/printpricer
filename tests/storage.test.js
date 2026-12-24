import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp, enterCloudMode } from './helpers/reset.js';
import { el } from './helpers/env.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { saveSpools, saveHistoryAndSpools } from '../printpricer/js/storage.js';
import { HISTORY_KEY, SPOOLS_KEY } from '../printpricer/js/state.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const tick = () => new Promise(r => setTimeout(r, 5));
let saved;
beforeEach(() => {
  resetApp();
  saved = { ...fb };
  fb.doc = (_db, ...p) => p.join('/');
});
afterEach(() => { Object.assign(fb, saved); });

describe('storage quota (S1)', () => {
  it('saveSpools throws and toasts when localStorage is full', () => {
    const orig = localStorage.setItem;
    localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
    try {
      assert.throws(() => saveSpools([{ id: 1 }]), /Quota/);
    } finally { localStorage.setItem = orig; }
    assert.match(el('toast').textContent, /storage is full/);
  });
});

describe('saveHistoryAndSpools: both lists or neither', () => {
  const stored = () => [localStorage.getItem(HISTORY_KEY), localStorage.getItem(SPOOLS_KEY)];
  let pushed;
  beforeEach(() => {
    enterCloudMode();
    pushed = [];
    fb.setDoc = async ref => { pushed.push(ref); };
    fb.deleteDoc = async ref => { pushed.push(`-${ref}`); };
  });

  it('writes both, then pushes what changed in each', async () => {
    localStorage.setItem(HISTORY_KEY, '[{"id":1}]');
    localStorage.setItem(SPOOLS_KEY, '[{"id":"s1","g":5},{"id":"s2","g":5}]');
    saveHistoryAndSpools([{ id: 2 }], [{ id: 's1', g: 5 }, { id: 's2', g: 4 }]);
    await tick();
    assert.deepEqual(stored(), ['[{"id":2}]', '[{"id":"s1","g":5},{"id":"s2","g":4}]']);
    assert.deepEqual(pushed, ['groups/g1/archive/2', '-groups/g1/archive/1', 'groups/g1/spools/s2']);
  });

  it('no room for one of them: both stay as they were and nothing is pushed', async () => {
    const orig = localStorage.setItem;
    for (const full of [SPOOLS_KEY, HISTORY_KEY]) {
      for (const before of ['[{"id":1}]', null]) {
        if (before) localStorage.setItem(HISTORY_KEY, before);
        else localStorage.removeItem(HISTORY_KEY);
        localStorage.setItem(SPOOLS_KEY, '[{"id":"s1"}]');
        localStorage.setItem = (k, v) => { if (k === full) throw new Error('QuotaExceededError'); return orig(k, v); };
        try {
          assert.throws(() => saveHistoryAndSpools([{ id: 2 }], [{ id: 's2' }]), /Quota/);
        } finally { localStorage.setItem = orig; }
        assert.deepEqual(stored(), [before, '[{"id":"s1"}]']);
      }
    }
    await tick();
    assert.deepEqual(pushed, []);
    assert.match(el('toast').textContent, /storage is full/);
  });
});

describe('failed cloud push is retried (S2)', () => {
  it('re-sends a doc whose push was rejected, and toasts', async () => {
    enterCloudMode();
    const calls = [];
    let fail = true;
    fb.setDoc = (ref) => {
      calls.push(ref);
      return fail
        ? Promise.reject(Object.assign(new Error('denied'), { code: 'permission-denied' }))
        : Promise.resolve();
    };
    const spools = [{ id: 7, name: 'PLA' }];
    saveSpools(spools);
    await tick();
    assert.equal(calls.length, 1);
    assert.match(el('toast').textContent, /could not sync spools to your group/);
    fail = false;
    saveSpools(spools);
    await tick();
    assert.equal(calls.length, 2);
    saveSpools(spools); // succeeded: no further resend
    await tick();
    assert.equal(calls.length, 2);
  });
});
