// B23 step 2: Firebase 13.x. The app pins one SDK version, sets up Firestore with a
// multi-tab offline cache, and falls back to the memory cache when that setup throws.
import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resetApp } from './helpers/reset.js';
import { stubCalls } from './stubs/firebase.js';
import { FIREBASE_SDK, loadFirebase } from '../printpricer/js/firebase.js';

const JS_DIR = new URL('../printpricer/js/', import.meta.url);

describe('Firebase SDK version (B23 step 2)', () => {
  it('points at a 13.x gstatic build', () => {
    assert.match(FIREBASE_SDK, /^https:\/\/www\.gstatic\.com\/firebasejs\/13\.\d+\.\d+$/);
  });

  it('no app file still names another SDK version', () => {
    for (const f of readdirSync(JS_DIR).filter(n => n.endsWith('.js'))) {
      const src = readFileSync(new URL(f, JS_DIR), 'utf8');
      for (const m of src.matchAll(/firebasejs\/(\d+\.\d+\.\d+)/g)) {
        assert.equal(`https://www.gstatic.com/firebasejs/${m[1]}`, FIREBASE_SDK, f);
      }
      assert.doesNotMatch(src, /enableIndexedDbPersistence\(/, f);
    }
  });
});

describe('Firestore offline cache (B23 step 2)', () => {
  const warn = console.warn;
  let warned = 0;
  after(() => { console.warn = warn; delete globalThis.__firestoreCacheFail; });

  it('falls back to getFirestore when initializeFirestore throws', async () => {
    resetApp();
    globalThis.__firestoreCacheFail = true;
    console.warn = () => { warned++; };
    await loadFirebase();
    const { fb } = await import('../printpricer/js/firebase.js');
    assert.ok(fb, 'fb is set');
    assert.deepEqual(fb.db, { memory: true });
    assert.equal(stubCalls.getFirestore, 1);
    assert.equal(stubCalls.firestoreInit.length, 0);
    assert.equal(warned, 1);
  });
});
