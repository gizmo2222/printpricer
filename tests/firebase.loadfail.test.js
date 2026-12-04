// B23: a blocked SDK download. The stub throws on import when this flag is
// set, so loadFirebase() must settle with fb null and cloudLoadFailed true.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp } from './helpers/reset.js';
import { el } from './helpers/env.js';
import {
  fb, cloudLoadFailed, loadFirebase, isFirebaseLoading, doSignIn,
} from '../printpricer/js/firebase.js';
import { updateAccountUI } from '../printpricer/js/auth-ui.js';

let warn, warned;
before(() => {
  globalThis.__firebaseStubFail = true;
  warn = console.warn; warned = 0; console.warn = () => { warned++; };
  resetApp();
  updateAccountUI();
});
after(() => { console.warn = warn; delete globalThis.__firebaseStubFail; });

describe('lazy Firebase load: SDK import fails (B23)', () => {
  it('starts in the loading state', () => {
    assert.equal(isFirebaseLoading(), true);
    assert.equal(el('account-who').textContent, 'Connecting…');
    assert.equal(el('btn-signin').disabled, true);
  });

  it('resolves (never rejects), leaves fb null and sets cloudLoadFailed', async () => {
    await loadFirebase();
    assert.equal(fb, null);
    assert.equal(cloudLoadFailed, true);
    assert.equal(isFirebaseLoading(), false);
    assert.equal(warned, 1);
  });

  it('shows cloud unavailable and re-enables the sign-in buttons', () => {
    assert.equal(el('account-who').textContent, 'Local only · cloud unavailable');
    assert.equal(el('config-warning').style.display, 'block');
    assert.equal(el('btn-signin').disabled, false);
    assert.equal(el('btn-signup').disabled, false);
  });

  it('sign-in rejects with the cloud-unavailable text', async () => {
    await assert.rejects(doSignIn('a@x.io', 'pw'), /could not load/);
  });
});
