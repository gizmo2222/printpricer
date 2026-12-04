import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp } from './helpers/reset.js';
import { el } from './helpers/env.js';
import { state, HISTORY_KEY } from '../printpricer/js/state.js';
import { fb, subscribeToGroup, loadFirebase } from '../printpricer/js/firebase.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const tick = () => new Promise(r => setTimeout(r, 15));
const snap = (docs = []) => ({
  forEach: f => docs.forEach(([id, data]) => f({ id, data: () => data })),
});
const docSnap = (data, id = 'g1') => ({ exists: () => data != null, id, data: () => data });

let listeners, errs, saved, queries, warn, warned;
const last = p => listeners[p][listeners[p].length - 1];

beforeEach(() => {
  resetApp();
  saved = { ...fb };
  listeners = {}; errs = {}; queries = [];
  state.unsubs = []; state.syncGen = 0; state.groupDoc = null; state.members = [];
  state.isApplyingRemote = false;
  fb.doc = (_db, ...p) => p.join('/');
  fb.collection = (_db, ...p) => p.join('/');
  fb.query = (ref, ...c) => { queries.push({ ref, c }); return ref; };
  fb.orderBy = (f, d) => ({ orderBy: [f, d] });
  fb.limit = n => ({ limit: n });
  fb.onSnapshot = (ref, cb, onErr) => {
    (listeners[ref] ||= []).push(cb);
    (errs[ref] ||= []).push(onErr);
    return () => {};
  };
  warn = console.warn; warned = 0; console.warn = () => { warned++; };
  el('toast').textContent = '';
});
afterEach(() => { Object.assign(fb, saved); console.warn = warn; });

describe('security: cloud listeners', () => {
  it('xss-docid-1: doc id wins over a data field named id', async () => {
    await subscribeToGroup('g1');
    last('groups/g1/archive')(snap([['123', { id: '<img src=x onerror=alert(1)>', total: 1 }]]));
    await tick();
    const arr = JSON.parse(localStorage.getItem(HISTORY_KEY));
    assert.equal(arr[0].id, 123);
  });

  it('dos-activity-1: activity listener uses orderBy desc and limit 50', async () => {
    await subscribeToGroup('g1');
    const q = queries.find(x => x.ref === 'groups/g1/activity');
    assert.ok(q);
    assert.deepEqual(q.c, [{ orderBy: ['timestamp', 'desc'] }, { limit: 50 }]);
  });

  it('sync-noerr-1: every listener has an error callback', async () => {
    await subscribeToGroup('g1');
    assert.equal(Object.keys(errs).length, 7);
    for (const [p, a] of Object.entries(errs)) assert.equal(typeof a[0], 'function', p);
  });

  it('sync-noerr-1: permission-denied clears listeners and toasts once', async () => {
    await subscribeToGroup('g1');
    const gen = state.syncGen;
    const err = { code: 'permission-denied' };
    errs['groups/g1/spools'][0](err);
    errs['groups/g1/archive'][0](err);
    errs['groups/g1'][0](err);
    assert.equal(state.unsubs.length, 0);
    assert.equal(state.syncGen, gen + 1);
    assert.equal(state.groupId, null);
    assert.match(el('toast').textContent, /no longer have access/);
    assert.equal(warned, 1);
  });

  it('sync-noerr-1: other errors toast once and keep listeners', async () => {
    await subscribeToGroup('g1');
    errs['groups/g1/spools'][0]({ code: 'unavailable' });
    el('toast').textContent = '';
    errs['groups/g1/archive'][0]({ code: 'unavailable' });
    assert.equal(el('toast').textContent, '');
    assert.equal(state.unsubs.length, 7);
  });

  it('sync-noerr-1: a stale-generation error does nothing', async () => {
    await subscribeToGroup('g1');
    const old = errs['groups/g1/spools'][0];
    await subscribeToGroup('g2');
    el('sync-status').textContent = 'Live · synced';
    el('toast').textContent = '';
    old({ code: 'permission-denied' });
    assert.equal(state.unsubs.length, 7);
    assert.equal(el('sync-status').textContent, 'Live · synced');
    assert.equal(el('toast').textContent, '');
  });

  it('rules-leaving-1: padded members list is de-duplicated', async () => {
    await subscribeToGroup('g1');
    last('groups/g1')(docSnap({ name: 'G', members: ['u1', 'u2', 'u1', 'u2', 'u1'] }));
    await tick();
    assert.deepEqual(state.members.map(m => m.uid), ['u1', 'u2']);
  });
});
