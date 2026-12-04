// B23: the Firebase SDK loads lazily. These tests run in order in one process,
// starting before anything has called loadFirebase().
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp } from './helpers/reset.js';
import { el, fire } from './helpers/env.js';
import { stubCalls } from './stubs/firebase.js';
import {
  fb, cloudLoadFailed, loadFirebase, isFirebaseLoading, doSignIn,
} from '../printpricer/js/firebase.js';
import { updateAccountUI, initAuthUI } from '../printpricer/js/auth-ui.js';

before(() => {
  resetApp();
  initAuthUI();
  updateAccountUI(); // what main.js does at startup, before the deferred load
});

describe('lazy Firebase load (B23)', () => {
  it('nothing loads at import: fb is null and the UI shows the loading state', () => {
    assert.equal(fb, null);
    assert.equal(stubCalls.init, 0);
    assert.equal(isFirebaseLoading(), true);
    assert.equal(el('account-who').textContent, 'Connecting…');
    assert.equal(el('btn-signin').disabled, true);
    assert.equal(el('btn-signup').disabled, true);
  });

  it('a sign-in click while loading does nothing', async () => {
    el('auth-email').value = 'a@x.io';
    el('auth-password').value = 'pw123456';
    await fire('btn-signin', 'click');
    assert.equal(stubCalls.signIn.length, 0);
    assert.equal(stubCalls.init, 0);
  });

  it('doSignIn waits for the load, then signs in', async () => {
    const p = doSignIn('a@x.io', 'pw1');
    assert.equal(fb, null);
    assert.equal(stubCalls.signIn.length, 0);
    await p;
    assert.ok(fb);
    assert.deepEqual(stubCalls.signIn, [['a@x.io', 'pw1']]);
  });

  it('is memoized: every call returns one promise and the SDK initialises once', async () => {
    const a = loadFirebase();
    const b = loadFirebase();
    assert.equal(a, b);
    await Promise.all([a, b, loadFirebase()]);
    assert.equal(stubCalls.init, 1);
    assert.equal(cloudLoadFailed, false);
    // B23 step 2: one initializeFirestore with the multi-tab persistent cache, no getFirestore.
    assert.deepEqual(stubCalls.firestoreInit,
      [{ localCache: { kind: 'persistent', tabManager: { kind: 'multi-tab' } } }]);
    assert.equal(stubCalls.getFirestore, 0);
    assert.deepEqual(fb.db.opts, stubCalls.firestoreInit[0]);
  });

  it('refreshes the account UI and group section when the load settles', () => {
    assert.equal(isFirebaseLoading(), false);
    assert.equal(el('account-who').textContent, 'Local mode');
    assert.equal(el('btn-signin').disabled, false);
    assert.equal(el('btn-signup').disabled, false);
    assert.equal(el('group-content-loggedout').style.display, '');
    assert.equal(el('group-content-loggedin').style.display, 'none');
  });

  it('a later refresh does not re-enable a button that busy() disabled', () => {
    el('btn-signin').disabled = true; // as busy() leaves it mid sign-in
    updateAccountUI();
    assert.equal(el('btn-signin').disabled, true);
    el('btn-signin').disabled = false;
  });
});
