import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp, enterCloudMode } from './helpers/reset.js';
import { el } from './helpers/env.js';
import {
  state, settings, defaultSettings, filaments,
  SPOOLS_KEY, HISTORY_KEY, PRINTERS_KEY, PRODUCTS_KEY, SETTINGS_KEY, ACTIVE_PRINTER_KEY,
} from '../printpricer/js/state.js';
import {
  fb, subscribeToGroup, doSignIn, doSignUp, doSignOut, rotateJoinCode, leaveGroup,
  startAuthListener, createGroup, joinGroupByCode, logActivity, loadFirebase,
} from '../printpricer/js/firebase.js';
import { resetFilaments } from '../printpricer/js/filaments.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const tick = () => new Promise(r => setTimeout(r, 15));
const snap = (docs = []) => ({
  forEach: f => docs.forEach(([id, data]) => f({ id, data: () => data })),
});
const docSnap = (data, id = 'g1') => ({ exists: () => data != null, id, data: () => data });

// fake Firestore: listeners by path, in registration order
let listeners, unsubs, saved, writes, origCreate, origActive, origRaf;
function last(path) { const l = listeners[path]; return l[l.length - 1]; }

beforeEach(() => {
  resetApp();
  saved = { ...fb };
  listeners = {}; unsubs = []; writes = [];
  state.unsubs = []; state.syncGen = 0; state.groupDoc = null; state.members = [];
  state.isApplyingRemote = false;
  fb.doc = (_db, ...p) => p.join('/');
  fb.collection = (_db, ...p) => p.join('/');
  fb.serverTimestamp = () => 'TS';
  fb.onSnapshot = (ref, cb) => {
    (listeners[ref] ||= []).push(cb);
    const u = () => { u.calls++; }; u.calls = 0; unsubs.push(u);
    return u;
  };
  origCreate = document.createElement;
  origActive = document.activeElement;
  origRaf = globalThis.requestAnimationFrame;
});
afterEach(() => {
  Object.assign(fb, saved);
  document.createElement = origCreate;
  document.activeElement = origActive;
  globalThis.requestAnimationFrame = origRaf;
  delete el('filaments').contains;
});

describe('subscribeToGroup: group doc', () => {
  it('registers seven listeners and marks the sync status', async () => {
    await subscribeToGroup('g1');
    assert.equal(state.groupId, 'g1');
    assert.deepEqual(Object.keys(listeners).sort(), [
      'groups/g1', 'groups/g1/activity', 'groups/g1/archive', 'groups/g1/printers',
      'groups/g1/products', 'groups/g1/settings/main', 'groups/g1/spools',
    ]);
    assert.equal(state.unsubs.length, 7);
    assert.equal(el('sync-status').textContent, 'Live · synced');
  });

  it('present doc sets state.groupDoc and members (group emails, user email, uid fallback)', async () => {
    state.user = { uid: 'u1', email: 'me@x.io' };
    await subscribeToGroup('g1');
    last('groups/g1')(docSnap({ name: 'G', members: ['u1', 'u2', 'u3'], memberEmails: { u2: 'two@x.io' } }));
    await tick();
    assert.equal(state.groupDoc.id, 'g1');
    assert.equal(state.groupDoc.name, 'G');
    assert.deepEqual(state.members, [
      { uid: 'u1', email: 'me@x.io' },
      { uid: 'u2', email: 'two@x.io' },
      { uid: 'u3', email: 'u3' },
    ]);
  });

  it('missing doc clears group state and unsubscribes everything', async () => {
    enterCloudMode();
    await subscribeToGroup('g1');
    state.groupDoc = { id: 'g1' }; state.members = [{ uid: 'u1' }];
    const gen = state.syncGen;
    last('groups/g1')(docSnap(null));
    await tick();
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
    assert.deepEqual(state.members, []);
    assert.deepEqual(state.unsubs, []);
    assert.ok(unsubs.every(u => u.calls === 1));
    assert.equal(state.syncGen, gen + 1);
  });

  it('re-subscribing unsubscribes the old listeners and ignores their late snapshots', async () => {
    await subscribeToGroup('g1');
    const firstGroup = last('groups/g1');
    const firstSpools = last('groups/g1/spools');
    const firstUnsubs = [...unsubs];
    await subscribeToGroup('g2');
    assert.ok(firstUnsubs.every(u => u.calls === 1));
    firstGroup(docSnap({ name: 'OLD', members: [] }));
    firstSpools(snap([['1', { name: 'stale' }]]));
    await tick();
    assert.equal(state.groupDoc, null);
    assert.equal(localStorage.getItem(SPOOLS_KEY), null);
    last('groups/g2/spools')(snap([['2', { name: 'fresh' }]]));
    await tick();
    assert.deepEqual(JSON.parse(localStorage.getItem(SPOOLS_KEY)), [{ id: 2, name: 'fresh' }]);
  });

  it('a snapshot fired after sign-out is dropped', async () => {
    await subscribeToGroup('g1');
    fb.signOut = async () => {};
    await doSignOut();
    last('groups/g1/products')(snap([['1', { name: 'p' }]]));
    await tick();
    assert.equal(localStorage.getItem(PRODUCTS_KEY), null);
  });
});

describe('subscribeToGroup: collection mirrors', () => {
  it('spools, printers, products mirror into localStorage with numeric ids parsed', async () => {
    await subscribeToGroup('g1');
    last('groups/g1/spools')(snap([['11', { name: 'A' }], ['abc', { name: 'B' }]]));
    last('groups/g1/printers')(snap([['5', { name: 'P' }]]));
    last('groups/g1/products')(snap([['9', { name: 'Q' }]]));
    await tick();
    assert.deepEqual(JSON.parse(localStorage.getItem(SPOOLS_KEY)), [{ id: 11, name: 'A' }, { id: 'abc', name: 'B' }]);
    assert.deepEqual(JSON.parse(localStorage.getItem(PRINTERS_KEY)), [{ id: 5, name: 'P' }]);
    assert.deepEqual(JSON.parse(localStorage.getItem(PRODUCTS_KEY)), [{ id: 9, name: 'Q' }]);
  });

  it('archive is sorted newest first', async () => {
    await subscribeToGroup('g1');
    last('groups/g1/archive')(snap([['100', { n: 'a' }], ['300', { n: 'c' }], ['200', { n: 'b' }]]));
    await tick();
    assert.deepEqual(JSON.parse(localStorage.getItem(HISTORY_KEY)).map(e => e.id), [300, 200, 100]);
  });

  it('other collections keep the snapshot order', async () => {
    await subscribeToGroup('g1');
    last('groups/g1/products')(snap([['1', {}], ['3', {}], ['2', {}]]));
    await tick();
    assert.deepEqual(JSON.parse(localStorage.getItem(PRODUCTS_KEY)).map(e => e.id), [1, 3, 2]);
  });

  it('isApplyingRemote is true while mirroring and false afterwards', async () => {
    await subscribeToGroup('g1');
    const seen = [];
    const realSet = localStorage.setItem;
    localStorage.setItem = (k, v) => { seen.push([k, state.isApplyingRemote]); realSet(k, v); };
    try {
      last('groups/g1/archive')(snap([['1', {}]]));
      await tick();
    } finally { localStorage.setItem = realSet; }
    assert.deepEqual(seen, [[HISTORY_KEY, true]]);
    assert.equal(state.isApplyingRemote, false);
  });

  it('isApplyingRemote is reset even when the mirror throws', async () => {
    await subscribeToGroup('g1');
    let thrown = null;
    globalThis.requestAnimationFrame = cb => { try { cb(); } catch (e) { thrown = e; } };
    const realSet = localStorage.setItem;
    localStorage.setItem = () => { throw new Error('quota'); };
    try {
      last('groups/g1/printers')(snap([['1', {}]]));
    } finally { localStorage.setItem = realSet; }
    assert.match(thrown?.message, /quota/);
    assert.equal(state.isApplyingRemote, false);
  });

  it('printers mirror also recalcs the estimate (after-mirror hook)', async () => {
    await subscribeToGroup('g1');
    el('bd-total').textContent = 'untouched';
    last('groups/g1/printers')(snap([['1', { name: 'P', watts: 100 }]]));
    await tick();
    assert.notEqual(el('bd-total').textContent, 'untouched');
  });
});

describe('calc-filaments-5: spools snapshot vs focused filament rows', () => {
  async function fireSpools() {
    el('filaments').innerHTML = 'MARK';
    el('spool-list').innerHTML = '';
    await subscribeToGroup('g1');
    last('groups/g1/spools')(snap([['1', { name: 'PLA Red', material: 'PLA', costPerKg: 20, remainingGrams: 500 }]]));
    await tick();
  }

  it('calc-filaments-5 focus inside the rows: rows are not re-rendered, datalist is refreshed', async () => {
    const input = { tagName: 'INPUT' };
    document.activeElement = input;
    el('filaments').contains = n => n === input;
    await fireSpools();
    assert.equal(el('filaments').innerHTML, 'MARK');
    assert.match(el('spool-list').innerHTML, /PLA Red/);
  });

  it('calc-filaments-5 focus elsewhere: rows are re-rendered', async () => {
    document.activeElement = { tagName: 'BODY' };
    el('filaments').contains = () => false;
    await fireSpools();
    assert.equal(el('filaments').innerHTML, '');
    assert.match(el('spool-list').innerHTML, /PLA Red/);
  });

  it('calc-filaments-5 no active element: rows are re-rendered', async () => {
    document.activeElement = null;
    await fireSpools();
    assert.equal(el('filaments').innerHTML, '');
  });
});

describe('subscribeToGroup: settings and activity', () => {
  it('missing settings doc changes nothing', async () => {
    await subscribeToGroup('g1');
    last('groups/g1/settings/main')(docSnap(null, 'main'));
    await tick();
    assert.equal(localStorage.getItem(SETTINGS_KEY), null);
  });

  it('settings doc merges over defaults, persists, and isApplyingRemote brackets it', async () => {
    Object.assign(settings, { marketplacePreset: 'etsy', kwh: 99 });
    await subscribeToGroup('g1');
    const seen = [];
    const realSet = localStorage.setItem;
    localStorage.setItem = (k, v) => { seen.push(state.isApplyingRemote); realSet(k, v); };
    try {
      last('groups/g1/settings/main')(docSnap({ kwh: 0.5 }, 'main'));
      await tick();
    } finally { localStorage.setItem = realSet; }
    assert.deepEqual(seen, [true]);
    assert.equal(state.isApplyingRemote, false);
    assert.equal(settings.kwh, 0.5);
    assert.equal(settings.marketplacePreset, defaultSettings.marketplacePreset);
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    assert.equal(stored.kwh, 0.5);
    assert.equal(stored.marketplacePreset, defaultSettings.marketplacePreset);
  });

  it("the group's new currency symbol reaches the active printer and the spool suggestions", async () => {
    localStorage.setItem(PRINTERS_KEY, JSON.stringify([{ id: 1, name: 'P', hourlyRate: '2' }]));
    localStorage.setItem(ACTIVE_PRINTER_KEY, '1');
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 1, name: 'PLA', material: 'PLA', costPerKg: 20, remainingGrams: 500 }]));
    await subscribeToGroup('g1');
    for (const symbol of ['€', '$']) {
      last('groups/g1/settings/main')(docSnap({ currencySymbol: symbol }, 'main'));
      await tick();
      assert.ok(el('active-printer-meta').textContent.includes(symbol + '2.00'), symbol);
      assert.ok(el('spool-list').innerHTML.includes(symbol + '20.00/kg'), symbol);
    }
  });

  it("the group's default filament cost goes to the blank first row", async () => {
    resetFilaments();
    await subscribeToGroup('g1');
    last('groups/g1/settings/main')(docSnap({ filamentCost: '27' }, 'main'));
    await tick();
    assert.equal(filaments[0].costPerKg, '27');
  });

  it('settings isApplyingRemote is reset when the handler throws', async () => {
    await subscribeToGroup('g1');
    let thrown = null;
    globalThis.requestAnimationFrame = cb => { try { cb(); } catch (e) { thrown = e; } };
    const realSet = localStorage.setItem;
    localStorage.setItem = () => { throw new Error('quota'); };
    try { last('groups/g1/settings/main')(docSnap({ a: 1 }, 'main')); }
    finally { localStorage.setItem = realSet; }
    assert.ok(thrown);
    assert.equal(state.isApplyingRemote, false);
  });

  it('activity feed is sorted newest first before rendering', async () => {
    const added = [];
    document.createElement = () => {
      const parts = { '.activity-when': {}, '.activity-who': {}, '.activity-action': {} };
      return { innerHTML: '', className: '', querySelector: s => parts[s], parts };
    };
    el('activity-list').appendChild = item => added.push(item.parts['.activity-action'].textContent);
    await subscribeToGroup('g1');
    last('groups/g1/activity')(snap([
      ['a', { action: 'old', timestamp: 1 }],
      ['b', { action: 'newest', timestamp: 30 }],
      ['c', { action: 'mid', timestamp: 20 }],
      ['d', { action: 'none' }],
    ]));
    await tick();
    assert.deepEqual(added, ['newest', 'mid', 'old', 'none']);
    assert.equal(el('activity-wrap').style.display, '');
  });
});

describe('auth wrappers', () => {
  it('doSignIn / doSignUp pass auth, email and password through', async () => {
    const calls = [];
    fb.auth = { a: 1 };
    fb.signInWithEmailAndPassword = async (...a) => calls.push(['in', ...a]);
    fb.createUserWithEmailAndPassword = async (...a) => calls.push(['up', ...a]);
    await doSignIn('e@x.io', 'pw1');
    await doSignUp('n@x.io', 'pw2');
    assert.deepEqual(calls, [['in', fb.auth, 'e@x.io', 'pw1'], ['up', fb.auth, 'n@x.io', 'pw2']]);
  });

  it('doSignIn propagates auth failures', async () => {
    fb.signInWithEmailAndPassword = async () => { throw new Error('auth/wrong-password'); };
    await assert.rejects(doSignIn('e', 'p'), /wrong-password/);
  });

  it('doSignOut unsubscribes, clears group state and signs out', async () => {
    await subscribeToGroup('g1');
    state.groupDoc = { id: 'g1' }; state.members = [{ uid: 'u' }];
    let out = 0;
    fb.signOut = async a => { out++; assert.equal(a, fb.auth); };
    await doSignOut();
    assert.equal(out, 1);
    assert.ok(unsubs.every(u => u.calls === 1));
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
    assert.deepEqual(state.members, []);
  });
});

describe('rotateJoinCode', () => {
  function fakeBatch(failures = []) {
    const ops = [];
    return {
      ops,
      update: (r, d) => ops.push(['update', r, d]),
      set: (r, d) => ops.push(['set', r, d]),
      delete: r => ops.push(['delete', r]),
      commit: async () => { const f = failures.shift(); if (f) throw f; },
    };
  }
  const owner = () => {
    state.user = { uid: 'u1', email: 'o@x.io' }; state.groupId = 'g1';
    state.groupDoc = { id: 'g1', ownerUid: 'u1', joinCode: 'OLDX-CODE' };
  };

  it('refuses without a group, and for non-owners', async () => {
    state.user = { uid: 'u1' };
    await assert.rejects(rotateJoinCode(), /Join a group first/);
    state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u2' };
    await assert.rejects(rotateJoinCode(), /Only the group owner/);
  });

  it('updates the group, deletes our own old code doc and sets the new one', async () => {
    owner();
    const batch = fakeBatch();
    fb.writeBatch = () => batch;
    fb.getDoc = async () => ({ exists: () => true, data: () => ({ gid: 'g1' }) });
    fb.addDoc = async (c, d) => writes.push([c, d]);
    const code = await rotateJoinCode();
    assert.match(code, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    assert.deepEqual(batch.ops, [
      ['update', 'groups/g1', { joinCode: code }],
      ['delete', 'joinCodes/OLDX-CODE'],
      ['set', `joinCodes/${code}`, { gid: 'g1' }],
    ]);
    assert.equal(writes[0][0], 'groups/g1/activity');
    assert.equal(writes[0][1].action, 'changed the join code');
  });

  it('does not delete an old code doc that is missing or belongs to another group', async () => {
    owner();
    for (const getDoc of [
      async () => ({ exists: () => false }),
      async () => ({ exists: () => true, data: () => ({ gid: 'other' }) }),
      async () => { throw new Error('denied'); },
    ]) {
      const batch = fakeBatch();
      fb.writeBatch = () => batch;
      fb.getDoc = getDoc;
      fb.addDoc = async () => {};
      await rotateJoinCode();
      assert.ok(!batch.ops.some(o => o[0] === 'delete'));
    }
  });

  it('retries on permission-denied (taken code) and rethrows other errors', async () => {
    owner();
    const batches = [];
    const errs = [{ code: 'permission-denied' }, { code: 'permission-denied' }];
    fb.writeBatch = () => { const b = fakeBatch(errs); batches.push(b); return b; };
    fb.getDoc = async () => ({ exists: () => false });
    fb.addDoc = async () => {};
    await rotateJoinCode();
    assert.equal(batches.length, 3);

    fb.writeBatch = () => fakeBatch([new Error('network down')]);
    await assert.rejects(rotateJoinCode(), /network down/);
  });

  it('gives up after five permission-denied attempts', async () => {
    owner();
    let n = 0;
    fb.writeBatch = () => { n++; return fakeBatch([{ code: 'permission-denied' }]); };
    fb.getDoc = async () => ({ exists: () => false });
    await assert.rejects(rotateJoinCode(), /Could not change the join code/);
    assert.equal(n, 5);
  });
});

describe('leaveGroup', () => {
  it('does nothing without a group or user', async () => {
    let n = 0; fb.writeBatch = () => { n++; };
    await leaveGroup();
    assert.equal(n, 0);
  });

  it('refuses for the owner without writing', async () => {
    state.user = { uid: 'u1' }; state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1' };
    let n = 0; fb.writeBatch = () => { n++; };
    await assert.rejects(leaveGroup(), /You own this group/);
    assert.equal(n, 0);
    assert.equal(state.groupId, 'g1');
  });

  it('a member removes themself in one batch, then local state is cleared', async () => {
    state.user = { uid: 'u2', email: 'm@x.io' };
    await subscribeToGroup('g1');
    state.groupDoc = { ownerUid: 'u1' }; state.members = [{ uid: 'u2' }];
    fb.doc = (_db, ...p) => p.length ? p.join('/') : 'groups/g1/activity/new';
    const ops = []; let committed = 0;
    fb.writeBatch = () => ({
      update: (r, d) => ops.push(['update', r, d]),
      set: (r, d, o) => ops.push(['set', r, d, o]),
      commit: async () => { committed++; },
    });
    fb.arrayRemove = x => ({ remove: x });
    fb.deleteField = () => 'DEL';
    fb.addDoc = async (c, d) => writes.push([c, d.action]);
    await leaveGroup();
    assert.deepEqual(writes, []);
    assert.equal(ops.length, 3);
    assert.deepEqual(ops.slice(0, 2), [
      ['update', 'groups/g1', { members: { remove: 'u2' }, 'memberEmails.u2': 'DEL' }],
      ['set', 'users/u2', { currentGroupId: null, joinCode: 'DEL' }, { merge: true }],
    ]);
    assert.equal(ops[2][2].action, 'left the group');
    assert.equal(committed, 1);
    assert.ok(unsubs.every(u => u.calls === 1));
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
    assert.deepEqual(state.members, []);
  });

  it('keeps local group state when the batch fails', async () => {
    state.user = { uid: 'u2' }; state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1' };
    fb.writeBatch = () => ({ update() {}, set() {}, commit: async () => { throw new Error('offline'); } });
    fb.arrayRemove = x => x; fb.deleteField = () => 'DEL';
    fb.addDoc = async () => { writes.push('addDoc'); };
    await assert.rejects(leaveGroup(), /offline/);
    assert.equal(state.groupId, 'g1');
  });

  it('cloud-15: a refused activity entry retries the leave without it', async () => {
    state.user = { uid: 'u2', email: 'm@x.io' };
    await subscribeToGroup('g1');
    state.groupDoc = { ownerUid: 'u1' }; state.members = [{ uid: 'u2' }];
    fb.doc = (_db, ...p) => p.length ? p.join('/') : 'groups/g1/activity/new';
    const batches = [];
    fb.writeBatch = () => {
      const ops = []; batches.push(ops);
      return {
        update: (r, d) => ops.push(['update', r]),
        set: (r, d) => ops.push(['set', r, d.action]),
        commit: async () => {
          if (ops.some(o => o[2] === 'left the group')) throw { code: 'permission-denied' };
        },
      };
    };
    fb.arrayRemove = x => x; fb.deleteField = () => 'DEL';
    await leaveGroup();
    assert.equal(batches.length, 2);
    assert.equal(batches[0].length, 3);
    assert.equal(batches[1].length, 2);
    assert.equal(state.groupId, null);
  });

  it('cloud-15: a failed leave does not log an activity entry', async () => {
    state.user = { uid: 'u2' }; state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1' };
    fb.doc = (_db, ...p) => p.join('/');
    fb.writeBatch = () => ({ update() {}, set() {}, commit: async () => { throw new Error('offline'); } });
    fb.arrayRemove = x => x; fb.deleteField = () => 'DEL';
    fb.addDoc = async () => { writes.push('addDoc'); };
    await assert.rejects(leaveGroup(), /offline/);
    assert.deepEqual(writes, []);
  });
});

describe('startAuthListener', () => {
  let cb;
  beforeEach(() => {
    cb = null;
    fb.onAuthStateChanged = (_a, f) => { cb = f; return () => {}; };
  });

  it('signed in, no user doc: creates users/{uid} and leaves group state empty', async () => {
    const sets = [];
    fb.getDoc = async () => ({ exists: () => false });
    fb.setDoc = async (r, d) => sets.push([r, d]);
    await startAuthListener();
    const user = { uid: 'u1', isAnonymous: false, email: 'a@b.c' };
    await cb(user);
    assert.equal(state.user, user);
    assert.deepEqual(sets, [['users/u1', { email: 'a@b.c', createdAt: 'TS', currentGroupId: null }]]);
    assert.equal(state.groupId, null);
    assert.deepEqual(state.members, []);
  });

  it('signed in with an out-of-date email: updates it, then subscribes to currentGroupId', async () => {
    const updates = [];
    fb.getDoc = async () => ({ exists: () => true, data: () => ({ email: 'old@b.c', currentGroupId: 'g7' }) });
    fb.updateDoc = async (r, d) => updates.push([r, d]);
    await startAuthListener();
    await cb({ uid: 'u1', isAnonymous: false, email: 'new@b.c' });
    assert.deepEqual(updates, [['users/u1', { email: 'new@b.c' }]]);
    assert.equal(state.groupId, 'g7');
    assert.ok(listeners['groups/g7']);
  });

  it('signed in with matching email and no group: no writes, stale group state cleared', async () => {
    let wrote = 0;
    fb.getDoc = async () => ({ exists: () => true, data: () => ({ email: 'a@b.c', currentGroupId: null }) });
    fb.setDoc = fb.updateDoc = async () => { wrote++; };
    state.groupId = 'stale'; state.groupDoc = { id: 'x' }; state.members = [{ uid: 'z' }];
    await startAuthListener();
    await cb({ uid: 'u1', isAnonymous: false, email: 'a@b.c' });
    assert.equal(wrote, 0);
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
    assert.deepEqual(state.members, []);
  });

  it('anonymous user is treated as signed out', async () => {
    await subscribeToGroup('g1');
    state.groupDoc = { id: 'g1' };
    let reads = 0; fb.getDoc = async () => { reads++; };
    await startAuthListener();
    await cb({ uid: 'anon', isAnonymous: true });
    assert.equal(reads, 0);
    assert.ok(unsubs.every(u => u.calls === 1));
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
  });

  it('signed out (null user): unsubscribes and clears group state', async () => {
    await subscribeToGroup('g1');
    state.groupDoc = { id: 'g1' }; state.members = [{ uid: 'u' }];
    await startAuthListener();
    await cb(null);
    assert.equal(state.user, null);
    assert.ok(unsubs.every(u => u.calls === 1));
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
    assert.deepEqual(state.members, []);
  });
});

describe('createGroup (success path)', () => {
  it('writes group, seeds settings, points the user at it, subscribes and logs activity', async () => {
    state.user = { uid: 'u1', isAnonymous: false, email: 'a@b.c' };
    const sets = [], updates = [], adds = [];
    fb.addDoc = async (c, d) => { adds.push([c, d.action || d.name]); return { id: 'gNew' }; };
    fb.getDoc = async () => ({ data: () => ({ joinCode: 'ABCD-EFGH' }) });
    fb.setDoc = async (r) => { sets.push(r); };
    fb.updateDoc = async (r, d) => { updates.push([r, d]); };
    const id = await createGroup('  My Group ');
    assert.equal(id, 'gNew');
    assert.equal(adds[0][0], 'groups');
    assert.ok(sets.includes('joinCodes/ABCD-EFGH'));
    assert.ok(sets.includes('groups/gNew/settings/main'));
    assert.deepEqual(updates, [['users/u1', { currentGroupId: 'gNew' }]]);
    assert.equal(state.groupId, 'gNew');
    assert.ok(listeners['groups/gNew']);
    assert.equal(adds.at(-1)[1], 'created the group');
  });
});

describe('mutation pass: stale snapshot after enqueue', () => {
  it('a group snapshot whose generation changes before the debounced run does not touch the UI', async () => {
    state.user = { uid: 'u1', email: 'me@x.io' };
    await subscribeToGroup('g1');
    last('groups/g1')(docSnap({ name: 'Fresh', members: ['u1'] }));
    await tick();
    assert.equal(el('account-who').textContent, 'Fresh');

    el('account-who').textContent = 'untouched';
    last('groups/g1')(docSnap({ name: 'Late', members: ['u1'] }));
    state.syncGen++; // group changed after the snapshot was queued, before it ran
    await tick();
    assert.equal(el('account-who').textContent, 'untouched');
  });
});

describe('cloud-13: generation re-checked when the debounced render runs', () => {
  it('a snapshot queued before a group switch is dropped at the rAF', async () => {
    state.user = { uid: 'u1', email: 'me@x.io' };
    await subscribeToGroup('g1');
    const queued = [];
    globalThis.requestAnimationFrame = cb => queued.push(cb);
    el('account-who').textContent = 'untouched';
    last('groups/g1')(docSnap({ name: 'Late', members: ['u1'] }));
    state.syncGen++;
    queued.forEach(cb => cb());
    assert.equal(el('account-who').textContent, 'untouched');
  });
});

describe('mutation pass: joinGroupByCode', () => {
  function setup() {
    state.user = { uid: 'u1', email: 'm@x.io', isAnonymous: false };
    const ops = [], gets = [], adds = [];
    fb.getDoc = async ref => { gets.push(ref); return { exists: () => true, data: () => ({ gid: 'g9' }) }; };
    fb.writeBatch = () => ({
      update: (r, d) => ops.push(['update', r, d]),
      set: (r, d, o) => ops.push(['set', r, d, o]),
      commit: async () => {},
    });
    fb.arrayUnion = x => ['union', x];
    fb.addDoc = async (c, d) => { adds.push([c, d]); return {}; };
    return { ops, gets, adds };
  }

  it('normalises a legacy 6-character code to ABC-DEF and stores it on the user doc', async () => {
    const { ops, gets } = setup();
    await joinGroupByCode('abc def');
    assert.deepEqual(gets, ['joinCodes/ABC-DEF']);
    const userSet = ops.find(o => o[0] === 'set');
    assert.equal(userSet[1], 'users/u1');
    assert.deepEqual(userSet[2], { currentGroupId: 'g9', joinCode: 'ABC-DEF' });
  });

  it('normalises an 8-character code to ABCD-EFGH and rejects other lengths', async () => {
    const { gets } = setup();
    await joinGroupByCode('abcdefgh');
    assert.deepEqual(gets, ['joinCodes/ABCD-EFGH']);
    await assert.rejects(joinGroupByCode('abcde'), /8 characters/);
  });

  it('a new member is added to the group with their email; logs "joined the group"', async () => {
    const { ops, adds } = setup();
    await joinGroupByCode('ABCD-EFGH');
    const upd = ops.find(o => o[0] === 'update');
    assert.equal(upd[1], 'groups/g9');
    assert.deepEqual(upd[2].members, ['union', 'u1']);
    assert.equal(upd[2]['memberEmails.u1'], 'm@x.io');
    assert.equal(adds.at(-1)[1].action, 'joined the group');
  });

  it('an existing member of that group does not update the group doc', async () => {
    const { ops } = setup();
    state.groupId = 'g9';
    await joinGroupByCode('ABCD-EFGH');
    assert.equal(ops.filter(o => o[0] === 'update').length, 0);
    assert.equal(ops.filter(o => o[0] === 'set').length, 1);
  });

  it('permission-denied becomes a friendly message; unknown code is reported', async () => {
    const { } = setup();
    fb.writeBatch = () => ({ update() {}, set() {}, commit: async () => { throw { code: 'permission-denied' }; } });
    await assert.rejects(joinGroupByCode('ABCD-EFGH'), /may have just been changed/);
    fb.getDoc = async () => ({ exists: () => false });
    await assert.rejects(joinGroupByCode('ABCD-EFGH'), /No group found/);
  });
});

describe('mutation pass: logActivity', () => {
  it('writes uid, email, action and a current timestamp to the group activity collection', async () => {
    state.user = { uid: 'u1', email: 'm@x.io', isAnonymous: false }; state.groupId = 'g1';
    const adds = [];
    fb.addDoc = async (c, d) => { adds.push([c, d]); };
    const before = Date.now();
    await logActivity('did a thing');
    assert.equal(adds.length, 1);
    assert.equal(adds[0][0], 'groups/g1/activity');
    assert.equal(adds[0][1].uid, 'u1');
    assert.equal(adds[0][1].email, 'm@x.io');
    assert.equal(adds[0][1].action, 'did a thing');
    assert.ok(adds[0][1].timestamp >= before && adds[0][1].timestamp <= Date.now());
  });

  it('does nothing outside cloud mode (no group, or anonymous) and swallows write failures', async () => {
    let n = 0;
    fb.addDoc = async () => { n++; throw new Error('boom'); };
    state.user = { uid: 'u1', isAnonymous: false }; state.groupId = null;
    await logActivity('x');
    state.user = { uid: 'u1', isAnonymous: true }; state.groupId = 'g1';
    await logActivity('x');
    assert.equal(n, 0);
    state.user = { uid: 'u1', isAnonymous: false };
    await logActivity('x'); // addDoc throws, must not reject
    assert.equal(n, 1);
  });
});

describe('mutation pass: createGroup join-code registration', () => {
  function setupCreate(setFails) {
    state.user = { uid: 'u1', isAnonymous: false, email: 'a@b.c' };
    const sets = [], updates = [];
    let codes = ['AAAA-AAAA', 'BBBB-BBBB', 'CCCC-CCCC'], getN = 0;
    fb.addDoc = async () => ({ id: 'gNew' });
    fb.getDoc = async () => ({ data: () => ({ joinCode: codes[Math.min(getN++, codes.length - 1)] }) });
    fb.setDoc = async (r, d) => {
      sets.push(r);
      if (r.startsWith('joinCodes/') && setFails.length) { const f = setFails.shift(); if (f) throw new Error('taken'); }
    };
    fb.updateDoc = async (r, d) => { updates.push([r, d]); };
    return { sets, updates };
  }

  it('a taken code is replaced with a fresh one and registration is retried', async () => {
    const { sets, updates } = setupCreate([true]);
    await createGroup('G');
    assert.deepEqual(sets.filter(s => s.startsWith('joinCodes/')), ['joinCodes/AAAA-AAAA', 'joinCodes/BBBB-BBBB']);
    const regen = updates.filter(u => u[0] === 'groups/gNew' || (u[1] && u[1].joinCode));
    assert.equal(regen.length, 1);
    assert.match(regen[0][1].joinCode, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });

  it('gives up after five taken codes and never points the user at the group', async () => {
    const { sets, updates } = setupCreate([true, true, true, true, true, true, true]);
    await assert.rejects(createGroup('G'), /Could not create a join code/);
    assert.equal(sets.filter(s => s.startsWith('joinCodes/')).length, 5);
    assert.ok(!updates.some(u => u[0] === 'users/u1'));
  });
});
