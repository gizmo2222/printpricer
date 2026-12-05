import { describe, it, before, after, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp } from './helpers/reset.js';
import { el, fire } from './helpers/env.js';
import { state, SPOOLS_KEY, PRINTERS_KEY, PRODUCTS_KEY, HISTORY_KEY } from '../printpricer/js/state.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { updateAccountUI, renderGroupSection, initAuthUI, isLegacyJoinCode } from '../printpricer/js/auth-ui.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const cls = (id, c) => el(id).classList.contains(c);
const OWNER = { uid: 'u1', isAnonymous: false, email: 'owner@x.io' };

let saved, realCreate, realQSA, realQS, realConfirm;
let confirmCalls, confirmAnswer;
let tabs, sections;

function fakeNode(dataset) {
  const set = new Set();
  return {
    dataset, set, handlers: {},
    classList: { add: c => set.add(c), remove: c => set.delete(c), contains: c => set.has(c) },
    setAttribute() {},
    addEventListener(t, f) { this.handlers[t] = f; },
  };
}

before(() => {
  realCreate = document.createElement;
  realQSA = document.querySelectorAll;
  realQS = document.querySelector;
  realConfirm = globalThis.confirm;
  // initAuthUI wires [data-auth-tab] buttons through querySelectorAll; give it two.
  tabs = [fakeNode({ authTab: 'signin' }), fakeNode({ authTab: 'signup' })];
  sections = [fakeNode({ authSection: 'signin' }), fakeNode({ authSection: 'signup' })];
  document.querySelectorAll = sel => sel === '[data-auth-tab]' ? tabs
    : sel === '[data-auth-section]' ? sections : [];
  document.querySelector = sel => sections.find(s => sel === `[data-auth-section="${s.dataset.authSection}"]`) || null;
  initAuthUI();
});
after(() => {
  document.createElement = realCreate;
  document.querySelectorAll = realQSA;
  document.querySelector = realQS;
  globalThis.confirm = realConfirm;
});

beforeEach(() => {
  resetApp();
  saved = { ...fb };
  state.user = null; state.groupId = null; state.groupDoc = null; state.members = []; state.unsubs = [];
  confirmCalls = []; confirmAnswer = true;
  globalThis.confirm = msg => { confirmCalls.push(msg); return confirmAnswer; };
  fb.doc = (_db, ...p) => p.join('/');
  fb.collection = (_db, ...p) => p.join('/');
  fb.serverTimestamp = () => 0;
  fb.addDoc = async () => ({});
});
afterEach(() => {
  Object.assign(fb, saved);
  document.createElement = realCreate;
});

const toastText = () => el('toast').textContent;
const toastIsError = () => cls('toast', 'error');

describe('updateAccountUI', () => {
  it('shows Local mode when signed out', () => {
    el('account-pill').classList.add('signed-in', 'in-group');
    updateAccountUI();
    assert.equal(el('account-who').textContent, 'Local mode');
    assert.equal(cls('account-pill', 'signed-in'), false);
    assert.equal(cls('account-pill', 'in-group'), false);
    assert.equal(el('config-warning').style.display, 'none');
  });

  it('treats an anonymous user as local mode', () => {
    state.user = { uid: 'a', isAnonymous: true, email: 'ignored@x.io' };
    updateAccountUI();
    assert.equal(el('account-who').textContent, 'Local mode');
  });

  it('shows the email when signed in without a group', () => {
    state.user = OWNER;
    el('account-pill').classList.add('in-group');
    updateAccountUI();
    assert.equal(el('account-who').textContent, 'owner@x.io');
    assert.ok(cls('account-pill', 'signed-in'));
    assert.equal(cls('account-pill', 'in-group'), false);
  });

  it('falls back to "Signed in" when the user has no email', () => {
    state.user = { uid: 'u', isAnonymous: false };
    updateAccountUI();
    assert.equal(el('account-who').textContent, 'Signed in');
  });

  it('shows the group name and in-group class in a group', () => {
    state.user = OWNER; state.groupId = 'g1'; state.groupDoc = { name: 'Print Crew' };
    updateAccountUI();
    assert.equal(el('account-who').textContent, 'Print Crew');
    assert.ok(cls('account-pill', 'signed-in'));
    assert.ok(cls('account-pill', 'in-group'));
  });

  it('falls back to the email when the group has no name', () => {
    state.user = OWNER; state.groupId = 'g1'; state.groupDoc = {};
    updateAccountUI();
    assert.equal(el('account-who').textContent, 'owner@x.io');
    assert.ok(cls('account-pill', 'in-group'));
  });

  it('does not claim a group while the group doc is still loading', () => {
    state.user = OWNER; state.groupId = 'g1'; state.groupDoc = null;
    updateAccountUI();
    assert.equal(el('account-who').textContent, 'owner@x.io');
    assert.equal(cls('account-pill', 'in-group'), false);
  });
});

describe('renderGroupSection', () => {
  it('signed out: shows the logged-out block and the LOCAL callout', () => {
    renderGroupSection();
    assert.equal(el('group-content-loggedout').style.display, '');
    assert.equal(el('group-content-loggedin').style.display, 'none');
    assert.match(el('block-detail-account').innerHTML, /^LOCAL<span/);
    assert.ok(cls('block-detail-account', 'active-info'));
  });

  it('does nothing when the section is absent from the page', () => {
    const real = document.getElementById;
    document.getElementById = id => id === 'group-content-loggedout' ? null : real(id);
    try { renderGroupSection(); } finally { document.getElementById = real; }
    assert.equal(el('block-detail-account').innerHTML, '');
  });

  it('signed in, no group: PERSONAL callout, not-in-group panel', () => {
    state.user = OWNER;
    renderGroupSection();
    assert.match(el('block-detail-account').innerHTML, /^PERSONAL<span/);
    assert.equal(el('group-content-loggedout').style.display, 'none');
    assert.equal(el('group-content-loggedin').style.display, '');
    assert.equal(el('group-acct-email').textContent, 'owner@x.io');
    assert.equal(el('group-acct-name').textContent, '— not in a group —');
    assert.ok(cls('group-acct-name', 'dim'));
    assert.equal(el('group-no-group').style.display, '');
    assert.equal(el('group-in-group').style.display, 'none');
  });

  it('shows a dash when the signed-in user has no email', () => {
    state.user = { uid: 'u', isAnonymous: false };
    renderGroupSection();
    assert.equal(el('group-acct-email').textContent, '—');
  });

  it('member of a group: name, code, member list, rotate hidden', () => {
    state.user = { uid: 'u2', isAnonymous: false, email: 'm@x.io' };
    state.groupId = 'g1';
    state.groupDoc = { name: 'Crew', joinCode: 'ABCD-EFGH', ownerUid: 'u1' };
    state.members = [{ uid: 'u1', email: 'owner@x.io' }, { uid: 'u2', email: 'm@x.io' }];
    const items = [];
    document.createElement = tag => { const e = realCreate(tag); e.tag = tag; items.push(e); return e; };
    el('group-member-list').appendChild = li => { li.appended = true; };
    renderGroupSection();
    assert.match(el('block-detail-account').innerHTML, /^GROUP · 2 MEMBERS<span/);
    assert.equal(el('group-acct-name').textContent, 'Crew');
    assert.equal(cls('group-acct-name', 'dim'), false);
    assert.equal(el('group-no-group').style.display, 'none');
    assert.equal(el('group-in-group').style.display, '');
    assert.equal(el('group-code-display').textContent, 'ABCD-EFGH');
    assert.equal(el('btn-rotate-code').style.display, 'none');
    assert.deepEqual(items.map(i => i.textContent), ['owner@x.io', 'm@x.io']);
    assert.ok(items.every(i => i.tag === 'li' && i.appended));
    assert.equal(items[0].classList.contains('you'), false);
    assert.equal(items[1].classList.contains('you'), true);
  });

  it('owner sees the rotate button; one member reads "1 MEMBER"', () => {
    state.user = OWNER; state.groupId = 'g1';
    state.groupDoc = { name: 'Solo', joinCode: 'ABCD-EFGH', ownerUid: 'u1' };
    state.members = [{ uid: 'u1', email: 'owner@x.io' }];
    renderGroupSection();
    assert.equal(el('btn-rotate-code').style.display, '');
    assert.match(el('block-detail-account').innerHTML, /^GROUP · 1 MEMBER<span/);
  });

  it('B29: owner with a legacy 6-character code sees the rotate hint', () => {
    state.user = OWNER; state.groupId = 'g1';
    state.groupDoc = { name: 'Old', joinCode: 'ABC-DEF', ownerUid: 'u1' };
    state.members = [];
    renderGroupSection();
    assert.equal(el('group-code-legacy').style.display, '');
  });

  it('B29: no hint for an 8-character code, nor for a member with a legacy code', () => {
    state.user = OWNER; state.groupId = 'g1';
    state.groupDoc = { name: 'New', joinCode: 'ABCD-EFGH', ownerUid: 'u1' };
    state.members = [];
    renderGroupSection();
    assert.equal(el('group-code-legacy').style.display, 'none');
    state.user = { uid: 'u2', isAnonymous: false, email: 'm@x.io' };
    state.groupDoc = { name: 'Old', joinCode: 'ABC-DEF', ownerUid: 'u1' };
    renderGroupSection();
    assert.equal(el('group-code-legacy').style.display, 'none');
  });

  it('B29: isLegacyJoinCode counts letters and digits only', () => {
    assert.equal(isLegacyJoinCode('ABC-DEF'), true);
    assert.equal(isLegacyJoinCode('abcdef'), true);
    assert.equal(isLegacyJoinCode('ABCD-EFGH'), false);
    assert.equal(isLegacyJoinCode(undefined), false);
    assert.equal(isLegacyJoinCode(''), false);
  });

  it('zero members reads "0 MEMBERS" (plural)', () => {
    state.user = OWNER; state.groupId = 'g1';
    state.groupDoc = { name: 'Empty', joinCode: 'ABCD-EFGH', ownerUid: 'u1' };
    state.members = [];
    renderGroupSection();
    assert.match(el('block-detail-account').innerHTML, /^GROUP · 0 MEMBERS<span/);
  });

  it('shows a placeholder when the group has no join code', () => {
    state.user = OWNER; state.groupId = 'g1';
    state.groupDoc = { name: 'G', ownerUid: 'u1' };
    renderGroupSection();
    assert.equal(el('group-code-display').textContent, '——');
  });

  it('puts names and emails in as text, never as HTML', () => {
    state.user = OWNER; state.groupId = 'g1';
    const evil = '<img src=x onerror=alert(1)>';
    state.groupDoc = { name: evil, joinCode: 'ABCD-EFGH', ownerUid: 'u1' };
    state.members = [{ uid: 'u9', email: evil }];
    const items = [];
    document.createElement = tag => { const e = realCreate(tag); items.push(e); return e; };
    renderGroupSection();
    assert.equal(el('group-acct-name').textContent, evil);
    assert.equal(el('group-acct-name').innerHTML, '');
    assert.equal(items[0].textContent, evil);
    assert.equal(items[0].innerHTML, '');
    assert.equal(el('block-detail-account').innerHTML.includes('<img'), false);
  });

  it('clears the old member list before rebuilding', () => {
    state.user = OWNER; state.groupId = 'g1';
    state.groupDoc = { name: 'G', joinCode: 'ABCD-EFGH', ownerUid: 'u1' };
    state.members = [];
    el('group-member-list').innerHTML = '<li>stale</li>';
    renderGroupSection();
    assert.equal(el('group-member-list').innerHTML, '');
  });
});

describe('account modal', () => {
  it('opens as Sign In when signed out and clears the old error', async () => {
    el('auth-error').classList.add('show');
    await fire('account-pill', 'click');
    assert.ok(cls('account-modal', 'show'));
    assert.equal(el('auth-signin').style.display, '');
    assert.equal(el('auth-signedin').style.display, 'none');
    assert.equal(el('account-modal-title').textContent, 'Sign In');
    assert.equal(cls('auth-error', 'show'), false);
  });

  it('opens as Account when signed in with a group', async () => {
    state.user = OWNER; state.groupId = 'g1';
    await fire('account-pill', 'click');
    assert.equal(el('auth-signin').style.display, 'none');
    assert.equal(el('auth-signedin').style.display, '');
    assert.equal(el('signed-in-email').textContent, 'owner@x.io');
    assert.equal(el('sync-status').textContent, 'Live · synced to group');
    assert.equal(el('account-modal-title').textContent, 'Account');
  });

  it('says personal sync when signed in without a group', async () => {
    state.user = { uid: 'u', isAnonymous: false };
    await fire('account-pill', 'click');
    assert.equal(el('sync-status').textContent, 'Signed in · not syncing yet: create or join a group in 05 Defaults');
    assert.equal(el('signed-in-email').textContent, '—');
  });

  it('an anonymous user still gets the Sign In view', async () => {
    state.user = { uid: 'a', isAnonymous: true };
    await fire('account-pill', 'click');
    assert.equal(el('account-modal-title').textContent, 'Sign In');
  });

  it('pill opens on Enter and Space (and prevents default), ignores other keys', async () => {
    for (const key of ['Enter', ' ']) {
      el('account-modal').classList.remove('show');
      let prevented = false;
      await fire('account-pill', 'keydown', { key, preventDefault() { prevented = true; } });
      assert.ok(cls('account-modal', 'show'), key);
      assert.ok(prevented, key);
    }
    el('account-modal').classList.remove('show');
    await fire('account-pill', 'keydown', { key: 'a' });
    assert.equal(cls('account-modal', 'show'), false);
  });

  it('close button, backdrop click and both stay-local buttons close it', async () => {
    for (const [id, ev] of [['account-modal-close', {}], ['btn-stay-local', {}], ['btn-stay-local-2', {}],
      ['account-modal', { target: { id: 'account-modal' } }]]) {
      el('account-modal').classList.add('show');
      await fire(id, 'click', ev);
      assert.equal(cls('account-modal', 'show'), false, id);
    }
  });

  it('a click inside the dialog (not the backdrop) leaves it open', async () => {
    el('account-modal').classList.add('show');
    await fire('account-modal', 'click', { target: { id: 'something-else' } });
    assert.ok(cls('account-modal', 'show'));
  });

  it('auth tabs switch the active tab and section', async () => {
    const [t1, t2] = tabs; const [s1, s2] = sections;
    t1.set.add('active'); s1.set.add('active');
    await t2.handlers.click();
    assert.equal(t1.set.has('active'), false);
    assert.equal(s1.set.has('active'), false);
    assert.ok(t2.set.has('active'));
    assert.ok(s2.set.has('active'));
  });

  it('group-signin button opens the modal', async () => {
    await fire('group-signin-btn', 'click');
    assert.ok(cls('account-modal', 'show'));
  });
});

describe('sign in', () => {
  it('requires email and password', async () => {
    let called = false;
    fb.signInWithEmailAndPassword = async () => { called = true; };
    el('auth-email').value = 'a@b.c'; el('auth-password').value = '';
    await fire('btn-signin', 'click');
    assert.equal(called, false);
    assert.equal(el('auth-error').textContent, 'Email and password required');
    assert.ok(cls('auth-error', 'show'));
  });

  it('signs in with the trimmed email, closes the modal and toasts', async () => {
    let args;
    fb.signInWithEmailAndPassword = async (_auth, e, p) => { args = [e, p]; };
    el('account-modal').classList.add('show');
    el('auth-email').value = '  a@b.c  '; el('auth-password').value = 'secret pw ';
    await fire('btn-signin', 'click');
    assert.deepEqual(args, ['a@b.c', 'secret pw ']);
    assert.equal(cls('account-modal', 'show'), false);
    assert.equal(toastText(), 'Signed in');
  });

  it('shows the error message and keeps the modal open on failure', async () => {
    fb.signInWithEmailAndPassword = async () => { throw new Error('bad password'); };
    el('account-modal').classList.add('show');
    el('auth-email').value = 'a@b.c'; el('auth-password').value = 'x';
    await fire('btn-signin', 'click');
    assert.equal(el('auth-error').textContent, 'bad password');
    assert.ok(cls('account-modal', 'show'));
    assert.notEqual(toastText(), 'Signed in');
  });

  it('uses a generic message when the error has none', async () => {
    fb.signInWithEmailAndPassword = async () => { throw {}; };
    el('auth-email').value = 'a@b.c'; el('auth-password').value = 'x';
    await fire('btn-signin', 'click');
    assert.equal(el('auth-error').textContent, 'Sign-in failed. Please try again.');
  });
});

describe('sign up', () => {
  it('requires email and password', async () => {
    el('signup-email').value = ''; el('signup-password').value = 'longenough';
    await fire('btn-signup', 'click');
    assert.equal(el('auth-error').textContent, 'Email and password required');
  });

  it('rejects passwords under 8 characters without calling Firebase', async () => {
    let called = false;
    fb.createUserWithEmailAndPassword = async () => { called = true; };
    el('signup-email').value = 'a@b.c'; el('signup-password').value = '1234567';
    await fire('btn-signup', 'click');
    assert.equal(called, false);
    assert.equal(el('auth-error').textContent, 'Password must be at least 8 characters');
  });

  it('accepts exactly 8 characters, closes the modal, toasts', async () => {
    let args;
    fb.createUserWithEmailAndPassword = async (_a, e, p) => { args = [e, p]; };
    el('account-modal').classList.add('show');
    el('signup-email').value = ' new@b.c '; el('signup-password').value = '12345678';
    await fire('btn-signup', 'click');
    assert.deepEqual(args, ['new@b.c', '12345678']);
    assert.equal(cls('account-modal', 'show'), false);
    assert.equal(toastText(), 'Account created');
  });

  it('shows Firebase errors, with a generic fallback', async () => {
    el('signup-email').value = 'a@b.c'; el('signup-password').value = '12345678';
    fb.createUserWithEmailAndPassword = async () => { throw new Error('email in use'); };
    await fire('btn-signup', 'click');
    assert.equal(el('auth-error').textContent, 'email in use');
    fb.createUserWithEmailAndPassword = async () => { throw {}; };
    await fire('btn-signup', 'click');
    assert.equal(el('auth-error').textContent, 'Could not create the account. Please try again.');
  });
});

describe('sign out', () => {
  function signedInGroup() {
    state.user = OWNER; state.groupId = 'g1'; state.groupDoc = { name: 'G' }; state.members = [{ uid: 'u1' }];
    let out = 0; fb.signOut = async () => { out++; };
    return () => out;
  }

  it('modal sign-out button clears group state, signs out, closes, toasts', async () => {
    const outs = signedInGroup();
    el('account-modal').classList.add('show');
    await fire('btn-signout', 'click');
    assert.equal(outs(), 1);
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
    assert.deepEqual(state.members, []);
    assert.equal(cls('account-modal', 'show'), false);
    assert.equal(toastText(), 'Signed out');
  });

  it('Defaults-pane sign-out signs out and toasts without touching the modal', async () => {
    const outs = signedInGroup();
    el('account-modal').classList.add('show');
    await fire('btn-acct-signout', 'click');
    assert.equal(outs(), 1);
    assert.equal(state.groupId, null);
    assert.ok(cls('account-modal', 'show'));
    assert.equal(toastText(), 'Signed out');
  });
});

describe('create group', () => {
  it('toasts the error (sticky) and keeps the typed name when signed out', async () => {
    el('group-create-name').value = 'My Crew';
    await fire('btn-create-group', 'click');
    assert.equal(toastText(), 'Sign in first');
    assert.ok(toastIsError());
    assert.equal(el('group-create-name').value, 'My Crew');
  });

  it('rejects an empty name', async () => {
    state.user = OWNER;
    el('group-create-name').value = '   ';
    await fire('btn-create-group', 'click');
    assert.equal(toastText(), 'Group name required');
    assert.ok(toastIsError());
  });

  it('creates the group, toasts, and clears the name field', async () => {
    state.user = OWNER;
    let created;
    fb.addDoc = async (col, data) => { if (col === 'groups') created = data; return { id: 'gNew' }; };
    fb.getDoc = async () => ({ data: () => ({ joinCode: 'ABCD-EFGH' }) });
    fb.setDoc = async () => {};
    fb.updateDoc = async () => {};
    fb.onSnapshot = () => () => {};
    el('group-create-name').value = '  My Crew ';
    await fire('btn-create-group', 'click');
    assert.equal(created.name, 'My Crew');
    assert.equal(created.ownerUid, 'u1');
    assert.equal(state.groupId, 'gNew');
    assert.equal(toastText(), 'Group created · share the code');
    assert.equal(toastIsError(), false);
    assert.equal(el('group-create-name').value, '');
  });
});

describe('join group (cloud-3)', () => {
  const localKeys = [['spools', SPOOLS_KEY], ['printers', PRINTERS_KEY], ['products', PRODUCTS_KEY], ['archive', HISTORY_KEY]];

  function stubJoin() {
    const log = { batchCommits: 0 };
    fb.getDoc = async () => ({ exists: () => true, data: () => ({ gid: 'g9' }) });
    fb.writeBatch = () => ({ update() {}, set() {}, commit: async () => { log.batchCommits++; } });
    fb.arrayUnion = x => x;
    fb.onSnapshot = () => () => {};
    return log;
  }

  it('toasts and returns when the code field is blank, without confirming', async () => {
    state.user = OWNER;
    localStorage.setItem(SPOOLS_KEY, '[{"id":1}]');
    el('group-join-code').value = '   ';
    await fire('btn-join-group', 'click');
    assert.equal(toastText(), 'Enter a code first');
    assert.ok(toastIsError());
    assert.equal(confirmCalls.length, 0);
  });

  for (const [label, key] of localKeys) {
    it(`asks for confirmation when only ${label} exist locally; no join on cancel`, async () => {
      state.user = OWNER;
      localStorage.setItem(key, JSON.stringify([{ id: 1, name: 'x' }]));
      const log = stubJoin();
      confirmAnswer = false;
      el('group-join-code').value = 'abcd-efgh';
      await fire('btn-join-group', 'click');
      assert.equal(confirmCalls.length, 1);
      assert.match(confirmCalls[0], /Joining replaces the spools, printers, products, archive and defaults/);
      assert.equal(log.batchCommits, 0);
      assert.equal(state.groupId, null);
      assert.equal(el('group-join-code').value, 'abcd-efgh');
      assert.notEqual(toastText(), 'Joined group');
    });
  }

  it('joins when the user confirms', async () => {
    state.user = OWNER;
    localStorage.setItem(SPOOLS_KEY, '[{"id":1}]');
    const log = stubJoin();
    confirmAnswer = true;
    el('group-join-code').value = 'abcd-efgh';
    await fire('btn-join-group', 'click');
    assert.equal(confirmCalls.length, 1);
    assert.equal(log.batchCommits, 1);
    assert.equal(state.groupId, 'g9');
    assert.equal(toastText(), 'Joined group');
    assert.equal(el('group-join-code').value, '');
    // Local data is backed up before the group overwrites it.
    assert.equal(localStorage.getItem('printpricer:prejoin:spools'), '[{"id":1}]');
  });

  it('joins without asking when nothing is stored locally', async () => {
    state.user = OWNER;
    const log = stubJoin();
    confirmAnswer = false; // would block if it were asked
    el('group-join-code').value = 'ABCD-EFGH';
    await fire('btn-join-group', 'click');
    assert.equal(confirmCalls.length, 0);
    assert.equal(log.batchCommits, 1);
    assert.equal(state.groupId, 'g9');
    assert.equal(toastText(), 'Joined group');
  });

  it('empty stored arrays count as no local data', async () => {
    state.user = OWNER;
    for (const [, key] of localKeys) localStorage.setItem(key, '[]');
    stubJoin();
    el('group-join-code').value = 'ABCD-EFGH';
    await fire('btn-join-group', 'click');
    assert.equal(confirmCalls.length, 0);
    assert.equal(state.groupId, 'g9');
  });

  it('toasts the error and keeps the code when joinGroupByCode fails', async () => {
    state.user = OWNER;
    el('group-join-code').value = 'nope';
    await fire('btn-join-group', 'click');
    assert.match(toastText(), /Join codes are 8 characters/);
    assert.ok(toastIsError());
    assert.equal(el('group-join-code').value, 'nope');
    assert.equal(state.groupId, null);
  });

  it('reports "No group found" for an unknown code', async () => {
    state.user = OWNER;
    fb.getDoc = async () => ({ exists: () => false });
    el('group-join-code').value = 'ABCD-EFGH';
    await fire('btn-join-group', 'click');
    assert.equal(toastText(), 'No group found with that code');
    assert.ok(toastIsError());
  });
});

describe('leave group', () => {
  function stubLeave() {
    const log = { commits: 0 };
    fb.writeBatch = () => ({ update() {}, set() {}, commit: async () => { log.commits++; } });
    fb.arrayRemove = x => x; fb.deleteField = () => null;
    return log;
  }

  it('non-owner: confirms, leaves, clears group state, toasts', async () => {
    state.user = { uid: 'u2', isAnonymous: false, email: 'm@x.io' };
    state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1', name: 'G' }; state.members = [{ uid: 'u1' }];
    const log = stubLeave();
    await fire('btn-leave-group', 'click');
    assert.equal(confirmCalls.length, 1);
    assert.match(confirmCalls[0], /^Leave this group\?/);
    assert.equal(log.commits, 1);
    assert.equal(state.groupId, null);
    assert.equal(state.groupDoc, null);
    assert.equal(toastText(), 'Left the group');
  });

  it('non-owner cancelling the confirm stays in the group', async () => {
    state.user = { uid: 'u2', isAnonymous: false };
    state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1' };
    const log = stubLeave();
    confirmAnswer = false;
    await fire('btn-leave-group', 'click');
    assert.equal(log.commits, 0);
    assert.equal(state.groupId, 'g1');
  });

  it('owner: skips the confirm and shows the "you own this group" error', async () => {
    state.user = OWNER; state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1' };
    const log = stubLeave();
    await fire('btn-leave-group', 'click');
    assert.equal(confirmCalls.length, 0);
    assert.equal(log.commits, 0);
    assert.match(toastText(), /You own this group/);
    assert.ok(toastIsError());
    assert.equal(state.groupId, 'g1');
  });

  it('toasts a failure from the batch commit', async () => {
    state.user = { uid: 'u2', isAnonymous: false };
    state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1' };
    stubLeave();
    fb.writeBatch = () => ({ update() {}, set() {}, commit: async () => { throw new Error('offline'); } });
    await fire('btn-leave-group', 'click');
    assert.equal(toastText(), 'offline');
    assert.ok(toastIsError());
    assert.equal(state.groupId, 'g1');
  });
});

describe('rotate join code', () => {
  function stubRotate(commit) {
    const log = { sets: [], updates: [], deletes: [] };
    fb.getDoc = async () => ({ exists: () => true, data: () => ({ gid: 'g1' }) });
    fb.writeBatch = () => ({
      update: (...a) => log.updates.push(a), set: (...a) => log.sets.push(a),
      delete: (...a) => log.deletes.push(a), commit: commit || (async () => {}),
    });
    return log;
  }
  const asOwner = () => { state.user = OWNER; state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1', joinCode: 'OLDC-ODE1' }; };

  it('does nothing when the owner declines the confirm', async () => {
    asOwner();
    const log = stubRotate();
    confirmAnswer = false;
    await fire('btn-rotate-code', 'click');
    assert.equal(confirmCalls.length, 1);
    assert.match(confirmCalls[0], /^Change the join code\?/);
    assert.equal(log.updates.length, 0);
  });

  it('rotates, deletes the old code doc and toasts the new code', async () => {
    asOwner();
    const log = stubRotate();
    await fire('btn-rotate-code', 'click');
    assert.equal(log.updates.length, 1);
    const newCode = log.updates[0][1].joinCode;
    assert.match(newCode, /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    assert.deepEqual(log.deletes, [['joinCodes/OLDC-ODE1']]);
    assert.equal(log.sets[0][0], `joinCodes/${newCode}`);
    assert.equal(toastText(), `New join code: ${newCode}`);
    assert.equal(toastIsError(), false);
  });

  it('toasts the owner-only error for a non-owner member', async () => {
    state.user = { uid: 'u2', isAnonymous: false };
    state.groupId = 'g1'; state.groupDoc = { ownerUid: 'u1', joinCode: 'ABCD-EFGH' };
    stubRotate();
    await fire('btn-rotate-code', 'click');
    assert.equal(toastText(), 'Only the group owner can change the join code');
    assert.ok(toastIsError());
  });

  it('toasts a non-permission commit failure', async () => {
    asOwner();
    stubRotate(async () => { throw new Error('quota'); });
    await fire('btn-rotate-code', 'click');
    assert.equal(toastText(), 'quota');
    assert.ok(toastIsError());
  });
});

describe('copy join code', () => {
  let realClip;
  beforeEach(() => { realClip = Object.getOwnPropertyDescriptor(globalThis.navigator, 'clipboard'); });
  afterEach(() => {
    if (realClip) Object.defineProperty(globalThis.navigator, 'clipboard', realClip);
    else delete globalThis.navigator.clipboard;
  });
  const setClip = writeText => Object.defineProperty(globalThis.navigator, 'clipboard',
    { value: { writeText }, configurable: true, writable: true });

  it('copies the displayed code and toasts', async () => {
    let copied;
    setClip(async t => { copied = t; });
    await fire('group-code-display', 'click', { target: { textContent: ' ABCD-EFGH ' } });
    await new Promise(r => setTimeout(r, 0));
    assert.equal(copied, 'ABCD-EFGH');
    assert.equal(toastText(), 'Code copied');
  });

  it('ignores the placeholder and an empty code', async () => {
    let n = 0;
    setClip(async () => { n++; });
    await fire('group-code-display', 'click', { target: { textContent: '——' } });
    await fire('group-code-display', 'click', { target: { textContent: '  ' } });
    assert.equal(n, 0);
  });

  it('does not throw when the clipboard API is missing', async () => {
    Object.defineProperty(globalThis.navigator, 'clipboard', { value: undefined, configurable: true, writable: true });
    await fire('group-code-display', 'click', { target: { textContent: 'ABCD-EFGH' } });
  });
});
