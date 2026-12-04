import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp, enterCloudMode } from './helpers/reset.js';
import { el } from './helpers/env.js';
import { state, SPOOLS_KEY, PRODUCTS_KEY, SETTINGS_KEY } from '../printpricer/js/state.js';
import { fb, createGroup, joinGroupByCode, startAuthListener, loadFirebase } from '../printpricer/js/firebase.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

let saved;
beforeEach(() => {
  resetApp();
  saved = { ...fb };
  fb.doc = (_db, ...p) => p.join('/');
  fb.collection = (_db, ...p) => p.join('/');
  fb.serverTimestamp = () => 0;
});
afterEach(() => { Object.assign(fb, saved); });

describe('createGroup (S3)', () => {
  it('leaves state.groupId null and users/u1 untouched when seeding fails', async () => {
    state.user = { uid: 'u1', isAnonymous: false, email: 'a@b.c' };
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 1, name: 'big' }]));
    const touched = [];
    fb.addDoc = async () => ({ id: 'gNew' });
    fb.getDoc = async () => ({ data: () => ({ joinCode: 'ABCD-EFGH' }) });
    fb.setDoc = (ref) => {
      touched.push(ref);
      return ref.includes('products') ? Promise.reject(new Error('too big')) : Promise.resolve();
    };
    fb.updateDoc = async (ref) => { touched.push(ref); };
    await assert.rejects(createGroup('G'), /too big/);
    assert.equal(state.groupId, null);
    assert.ok(!touched.some(r => String(r).startsWith('users/u1')));
  });
});

describe('joinGroupByCode (S4)', () => {
  it('copies local data to prejoin keys before subscribing', async () => {
    state.user = { uid: 'u1', isAnonymous: false };
    localStorage.setItem(SPOOLS_KEY, '[{"id":1}]');
    localStorage.setItem(SETTINGS_KEY, '{"a":1}');
    fb.getDoc = async () => ({ exists: () => true, data: () => ({ gid: 'g9' }) });
    const batch = { update() {}, set() {}, commit: async () => {} };
    fb.writeBatch = () => batch;
    fb.arrayUnion = x => x;
    let backedUp = null;
    // subscribeToGroup calls onSnapshot first; capture what exists then.
    fb.onSnapshot = () => {
      backedUp ??= localStorage.getItem('printpricer:prejoin:spools');
      return () => {};
    };
    fb.addDoc = async () => ({});
    await joinGroupByCode('ABCD-EFGH').catch(() => {});
    assert.equal(backedUp, '[{"id":1}]');
    assert.equal(localStorage.getItem('printpricer:prejoin:settings'), '{"a":1}');
    assert.equal(localStorage.getItem(SPOOLS_KEY), '[{"id":1}]');
  });
});

describe('startAuthListener (S5)', () => {
  it('survives an offline getDoc and toasts', async () => {
    let cb;
    fb.onAuthStateChanged = (_auth, f) => { cb = f; return () => {}; };
    fb.getDoc = () => Promise.reject(new Error('offline'));
    await startAuthListener();
    await cb({ uid: 'u1', isAnonymous: false, email: 'a@b.c' });
    assert.match(el('toast').textContent, /working offline/);
  });
});
