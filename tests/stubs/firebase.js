// Stands in for the three Firebase CDN modules (app, auth, firestore).
// firebase.js spreads these into `fb` at load time; tests that exercise sync or auth
// overwrite the fb.* functions they need. isInCloudMode() is false unless a test sets state.user.

export function initializeApp(config) { return { config }; }
export function getAuth() { return {}; }
export function getFirestore() { return {}; }
export async function enableIndexedDbPersistence() {}
export function onAuthStateChanged() { return () => {}; }
export function query(ref) { return ref; }
export function orderBy(field, dir) { return { orderBy: [field, dir] }; }
export function limit(n) { return { limit: n }; }
