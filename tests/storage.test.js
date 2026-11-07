import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp, enterCloudMode } from './helpers/reset.js';
import { el } from './helpers/env.js';
import { fb } from '../printpricer/js/firebase.js';
import { saveSpools } from '../printpricer/js/storage.js';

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
    assert.match(el('toast').textContent, /Could not sync spools: permission-denied/);
    fail = false;
    saveSpools(spools);
    await tick();
    assert.equal(calls.length, 2);
    saveSpools(spools); // succeeded: no further resend
    await tick();
    assert.equal(calls.length, 2);
  });
});
