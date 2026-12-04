// Stands in for the three Firebase CDN modules (app, auth, firestore).
// firebase.js spreads these into `fb` when loadFirebase() runs; tests that exercise sync or auth
// overwrite the fb.* functions they need. isInCloudMode() is false unless a test sets state.user.
// Set globalThis.__firebaseStubFail before the first loadFirebase() to make the import fail,
// or globalThis.__firestoreCacheFail to make initializeFirestore throw (memory-cache fallback).

if (globalThis.__firebaseStubFail) throw new Error('stub: Firebase SDK blocked');

/** Counts for the lazy-load tests: initializeApp calls and sign-ins. */
export const stubCalls = { init: 0, signIn: [], firestoreInit: [], getFirestore: 0 };

export function initializeApp(config) { stubCalls.init++; return { config }; }
export function getAuth() { return {}; }
export function getFirestore() { stubCalls.getFirestore++; return { memory: true }; }
export function initializeFirestore(app, opts) {
  if (globalThis.__firestoreCacheFail) throw new Error('stub: no IndexedDB');
  stubCalls.firestoreInit.push(opts);
  return { app, opts };
}
export function persistentLocalCache(opts) { return { kind: 'persistent', ...opts }; }
export function persistentMultipleTabManager() { return { kind: 'multi-tab' }; }
export function onAuthStateChanged() { return () => {}; }
export async function signInWithEmailAndPassword(_auth, email, password) { stubCalls.signIn.push([email, password]); }
export function query(ref) { return ref; }
export function orderBy(field, dir) { return { orderBy: [field, dir] }; }
export function limit(n) { return { limit: n }; }
