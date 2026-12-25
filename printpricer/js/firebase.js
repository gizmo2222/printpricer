// Firebase init, auth, group operations, and Firestore listeners.
//
// Exports an `fb` object that other modules use to call Firestore. It stays
// null until `loadFirebase()` settles (and for good when cloud is off or the SDK fails).
// Listeners are guarded with a generation counter so a snapshot fired
// after the user has switched groups can detect it's stale and bail.

import {
  CLOUD_ENABLED, FIREBASE_CONFIG,
  SPOOLS_KEY, HISTORY_KEY, PRINTERS_KEY, PRODUCTS_KEY, SETTINGS_KEY,
  defaultSettings, settings, state, isInCloudMode,
} from './state.js?v=84';
import { rafDebounce, generateJoinCode } from './utils.js?v=84';
import { activePane, toast } from './ui.js?v=84';
import { renderSpools } from './spools.js?v=84';
import { renderPrinters, updateActivePrinterDisplay } from './printers.js?v=84';
import { renderProducts } from './products.js?v=84';
import { renderHistory } from './archive.js?v=84';
import { renderActivity } from './activity.js?v=84';
import { renderFilaments, updateSpoolDatalist, applyDefaultCost } from './filaments.js?v=84';
import { recalc, loadSettingsToForm } from './calc.js?v=84';
import { renderGroupSection, updateAccountUI } from './auth-ui.js?v=84';
import { loadHistory, loadSpools, loadPrinters, loadProducts, seedGroupCollection } from './storage.js?v=84';

export let fb = null;
export let cloudLoadFailed = false;

/** Firebase web SDK on gstatic (B23 step 2: 10.13.0 to 13.4.0). */
export const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/13.4.0';

// The SDK loads on demand (B23): no top-level await, so local-only users never
// wait on gstatic before the app renders. One memoized promise; it never rejects.
let loadPromise = null;
let loadSettled = !CLOUD_ENABLED;

/** True while cloud is configured and the SDK has not finished loading (or failing). */
export function isFirebaseLoading() { return !loadSettled; }

/** Load the Firebase SDK once. Sets `fb`, or `cloudLoadFailed` when the import fails. */
export function loadFirebase() {
  if (!loadPromise) {
    loadPromise = importSdk().then(() => {
      loadSettled = true;
      try { refreshGroupUI(); } catch (e) { console.warn('account UI refresh failed', e); }
    });
  }
  return loadPromise;
}

// A blocked or failed SDK download must not kill the app: leave fb null and run local-only.
async function importSdk() {
  if (!CLOUD_ENABLED) return;
  try {
    const [
      appMod, authMod, fsMod,
    ] = await Promise.all([
      import(`${FIREBASE_SDK}/firebase-app.js`),
      import(`${FIREBASE_SDK}/firebase-auth.js`),
      import(`${FIREBASE_SDK}/firebase-firestore.js`),
    ]);
    const app = appMod.initializeApp(FIREBASE_CONFIG);
    const auth = authMod.getAuth(app);
    fb = { auth, db: openFirestore(fsMod, app), ...authMod, ...fsMod };
  } catch (e) {
    console.warn('Firebase SDK failed to load; running local-only', e);
    fb = null;
    cloudLoadFailed = true;
  }
}

// Offline cache shared by every open tab (replaces the deprecated enableIndexedDbPersistence).
// If the cache cannot be set up, fall back to the default in-memory Firestore.
function openFirestore(fsMod, app) {
  try {
    return fsMod.initializeFirestore(app, {
      localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() }),
    });
  } catch (e) {
    console.warn('Firestore offline cache unavailable; using memory cache', e);
    return fsMod.getFirestore(app);
  }
}

// ---- generation guard for listeners ----

function withGen(fn) {
  const gen = state.syncGen;
  // Re-check when the debounced render runs: a group switch can land between
  // the snapshot arriving and the next animation frame (cloud-13).
  const debouncedFn = rafDebounce((...args) => {
    if (gen !== state.syncGen) return;
    fn(...args);
  });
  return (...args) => {
    if (gen !== state.syncGen) return; // stale listener — group changed
    debouncedFn(...args);
  };
}

function applyRemote(fn) {
  state.isApplyingRemote = true;
  try { fn(); } finally { state.isApplyingRemote = false; }
}

function clearListeners() {
  state.unsubs.forEach(u => { try { u(); } catch {} });
  state.unsubs = [];
  state.syncGen++;
}

function resetGroupState() {
  state.groupId = null;
  state.groupDoc = null;
  state.members = [];
}

function refreshGroupUI() {
  updateAccountUI();
  renderGroupSection();
}

// ---- members lookup ----

// Emails are stored on the group (memberEmails) because the security rules
// only let each user read their own users/{uid} record.
function membersFromGroup(groupDoc) {
  const emails = groupDoc?.memberEmails || {};
  return [...new Set(groupDoc?.members || [])].map(uid => ({
    uid,
    email: emails[uid] || (uid === state.user?.uid && state.user.email) || uid,
  }));
}

async function ensureUserDoc(user) {
  if (!fb || !user || user.isAnonymous) return;
  const ref = fb.doc(fb.db, 'users', user.uid);
  const snap = await fb.getDoc(ref);
  if (!snap.exists()) {
    await fb.setDoc(ref, {
      email: user.email || '',
      createdAt: fb.serverTimestamp(),
      currentGroupId: null,
    });
  } else if (user.email && snap.data().email !== user.email) {
    await fb.updateDoc(ref, { email: user.email });
  }
}

async function loadUserGroup() {
  if (!fb || !state.user || state.user.isAnonymous) return;
  const ref = fb.doc(fb.db, 'users', state.user.uid);
  const snap = await fb.getDoc(ref);
  const gid = snap.exists() ? (snap.data().currentGroupId || null) : null;
  if (gid) {
    await subscribeToGroup(gid);
  } else {
    resetGroupState();
  }
}

// ---- subscribe ----

export async function subscribeToGroup(gid) {
  if (!fb) return;
  clearListeners();
  state.syncError = null;
  state.groupId = gid;
  const myGen = state.syncGen;

  // One shared error handler for every listener of this subscription.
  let toasted = false;
  const onErr = err => {
    if (state.syncGen !== myGen) return; // stale subscription
    console.warn('Firestore listener error', err);
    const denied = err?.code === 'permission-denied';
    if (!denied) { state.syncError = 'stopped'; refreshGroupUI(); }
    if (!toasted) {
      toasted = true;
      toast(denied ? 'Sync stopped. You no longer have access to this group.'
        : 'Sync stopped. Reload the page to reconnect.', true);
    }
    if (denied) { clearListeners(); resetGroupState(); refreshGroupUI(); }
  };

  const listen = (ref, fn) => { state.unsubs.push(fb.onSnapshot(ref, withGen(fn), onErr)); };

  const groupRef = fb.doc(fb.db, 'groups', gid);
  listen(groupRef, snap => {
    if (!snap.exists()) {
      resetGroupState();
      clearListeners();
      refreshGroupUI();
      return;
    }
    state.groupDoc = { id: snap.id, ...snap.data() };
    state.members = membersFromGroup(state.groupDoc);
    if (state.syncGen !== myGen) return;
    refreshGroupUI();
  });

  // ---- subcollection listeners ----
  function makeListener(name, key, onAfterMirror) {
    const ref = fb.collection(fb.db, 'groups', gid, name);
    listen(ref, snap => {
      const arr = [];
      snap.forEach(d => { arr.push({ ...d.data(), id: parseInt(d.id) || d.id }); });
      if (name === 'archive') arr.sort((a, b) => (b.id || 0) - (a.id || 0));
      applyRemote(() => {
        localStorage.setItem(key, JSON.stringify(arr));
        onAfterMirror();
      });
    });
  }

  makeListener('spools', SPOOLS_KEY, () => {
    if (activePane() === 'spools') renderSpools();
    // Re-rendering the rows would steal focus while the user types in one.
    const rows = document.getElementById('filaments');
    const active = document.activeElement;
    if (active && rows && rows.contains(active)) updateSpoolDatalist();
    else renderFilaments();
  });

  makeListener('archive', HISTORY_KEY, () => {
    if (activePane() === 'history') renderHistory();
  });

  makeListener('printers', PRINTERS_KEY, () => {
    if (activePane() === 'printers') renderPrinters();
    updateActivePrinterDisplay();
    recalc();
  });

  makeListener('products', PRODUCTS_KEY, () => {
    if (activePane() === 'products') renderProducts();
  });

  // settings is a single doc, not a collection
  const settingsRef = fb.doc(fb.db, 'groups', gid, 'settings', 'main');
  listen(settingsRef, snap => {
    if (!snap.exists()) return;
    const data = snap.data();
    applyRemote(() => {
      Object.assign(settings, defaultSettings, data);
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      loadSettingsToForm();
      updateActivePrinterDisplay(); // both hold a price in the group's currency
      updateSpoolDatalist();
      applyDefaultCost();
      recalc();
    });
  });

  // activity feed (group events)
  const activityRef = fb.collection(fb.db, 'groups', gid, 'activity');
  const activityQuery = fb.query(activityRef, fb.orderBy('timestamp', 'desc'), fb.limit(50));
  listen(activityQuery, snap => {
    const arr = [];
    snap.forEach(d => arr.push({ id: d.id, ...d.data() }));
    arr.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    renderActivity(arr);
  });

  const status = document.getElementById('sync-status');
  if (status) status.textContent = 'Live · synced';
}

// ---- auth ----

export function cloudUnavailableText() {
  return cloudLoadFailed
    ? 'Cloud sync could not load (network or blocker). Your data is safe in this browser; reload to retry.'
    : 'Cloud not configured';
}
export async function doSignIn(email, password) {
  await loadFirebase();
  if (!fb) throw new Error(cloudUnavailableText());
  await fb.signInWithEmailAndPassword(fb.auth, email, password);
}
export async function doSignUp(email, password) {
  await loadFirebase();
  if (!fb) throw new Error(cloudUnavailableText());
  await fb.createUserWithEmailAndPassword(fb.auth, email, password);
}
export async function doSignOut() {
  await loadFirebase();
  if (!fb) return;
  clearListeners();
  resetGroupState();
  state.syncError = null;
  await fb.signOut(fb.auth);
}

// ---- groups ----

export async function createGroup(name) {
  await loadFirebase();
  if (!fb || !state.user || state.user.isAnonymous) throw new Error('Sign in first');
  if (!name?.trim()) throw new Error('Group name required');

  const localSpools  = loadSpools();
  const localHistory = loadHistory();
  const localPrinters = loadPrinters();
  const localProducts = loadProducts();
  const localSettings = { ...settings };

  const ref = await fb.addDoc(fb.collection(fb.db, 'groups'), {
    name: name.trim(),
    joinCode: generateJoinCode(),
    ownerUid: state.user.uid,
    members: [state.user.uid],
    memberEmails: { [state.user.uid]: state.user.email || '' },
    createdAt: fb.serverTimestamp(),
  });
  await registerJoinCode(ref);
  try {
    // Seed first: only point the user at the group once it is fully written.
    if (localSpools.length)   await seedGroupCollection('spools', localSpools, ref.id);
    if (localHistory.length)  await seedGroupCollection('archive', localHistory, ref.id);
    if (localPrinters.length) await seedGroupCollection('printers', localPrinters, ref.id);
    if (localProducts.length) await seedGroupCollection('products', localProducts, ref.id);
    await fb.setDoc(fb.doc(fb.db, 'groups', ref.id, 'settings', 'main'), localSettings);
    await fb.updateDoc(fb.doc(fb.db, 'users', state.user.uid), { currentGroupId: ref.id });
    state.groupId = ref.id;
    await subscribeToGroup(ref.id);
  } catch (e) {
    state.groupId = null;
    throw e;
  }
  await logActivity(`created the group`);
  return ref.id;
}

// Publishes joinCodes/{code} → { gid }. That lookup is the only way for a
// non-member to find a group. If the code is already taken by another group
// (the create is refused), pick a new code and try again.
async function registerJoinCode(groupRef) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const snap = await fb.getDoc(groupRef);
    const code = snap.data().joinCode;
    try {
      await fb.setDoc(fb.doc(fb.db, 'joinCodes', code), { gid: groupRef.id });
      return;
    } catch {
      await fb.updateDoc(groupRef, { joinCode: generateJoinCode() });
    }
  }
  throw new Error('Could not create a join code — try again');
}

// Normalise what the user typed to the stored form: 8 characters as
// ABCD-EFGH, or 6 as ABC-DEF for groups made before codes grew. Accepts
// "abcdefgh", "ABCD EFGH", "abcd-efgh", ... Returns null if neither length.
function normalizeJoinCode(code) {
  const chars = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (chars.length === 8) return `${chars.slice(0, 4)}-${chars.slice(4)}`;
  if (chars.length === 6) return `${chars.slice(0, 3)}-${chars.slice(3)}`;
  return null;
}

export async function joinGroupByCode(code) {
  await loadFirebase();
  if (!fb || !state.user || state.user.isAnonymous) throw new Error('Sign in first');
  const joinCode = normalizeJoinCode(code);
  if (!joinCode) throw new Error('Join codes are 8 characters, like ABCD-EFGH (older groups: ABC-DEF)');
  const snap = await fb.getDoc(fb.doc(fb.db, 'joinCodes', joinCode)).catch(e => {
    if (e && (e.code === 'unavailable' || e.code === 'deadline-exceeded')) {
      throw new Error('Could not reach the server. Check your connection.');
    }
    return null;
  });
  if (!snap?.exists()) throw new Error('No group found with that code');
  const gid = snap.data().gid;
  // The rules only let a non-member in if users/{uid}.joinCode equals the
  // group's current code in the same batch. A repeat join by an existing
  // member leaves members unchanged.
  const batch = fb.writeBatch(fb.db);
  if (state.groupId !== gid) {
    batch.update(fb.doc(fb.db, 'groups', gid), {
      members: fb.arrayUnion(state.user.uid),
      [`memberEmails.${state.user.uid}`]: state.user.email || '',
    });
  }
  batch.set(fb.doc(fb.db, 'users', state.user.uid), { currentGroupId: gid, joinCode }, { merge: true });
  try {
    await batch.commit();
  } catch (e) {
    if (e?.code === 'permission-denied') {
      throw new Error('Could not join: that code may have just been changed. Ask the group owner for the current code.');
    }
    throw e;
  }
  // Keep a copy of this browser's data: the first snapshots overwrite it.
  try {
    for (const key of [SETTINGS_KEY, HISTORY_KEY, SPOOLS_KEY, PRINTERS_KEY, PRODUCTS_KEY]) {
      const v = localStorage.getItem(key);
      if (v != null) localStorage.setItem(key.replace('printpricer:', 'printpricer:prejoin:'), v);
    }
  } catch (e) { console.warn('prejoin backup failed:', e); }
  await subscribeToGroup(gid);
  await logActivity(`joined the group`);
}

// Owner only: replace the join code. One batch updates the group, deletes
// the old joinCodes doc and creates the new one, so the old code (and the
// group ID alone) stop letting anyone in. Members already in are unaffected.
export async function rotateJoinCode() {
  await loadFirebase();
  if (!fb || !state.groupId || !state.user) throw new Error('Join a group first');
  if (state.groupDoc?.ownerUid !== state.user.uid) throw new Error('Only the group owner can change the join code');
  const gid = state.groupId;
  const oldCode = state.groupDoc.joinCode;
  const oldRef = oldCode ? fb.doc(fb.db, 'joinCodes', oldCode) : null;
  const oldSnap = oldRef ? await fb.getDoc(oldRef).catch(() => null) : null;
  // Deleting a code doc that is missing or belongs to another group would
  // fail the whole batch, so only delete our own.
  const deleteOld = oldSnap?.exists() && oldSnap.data().gid === gid;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateJoinCode();
    const batch = fb.writeBatch(fb.db);
    batch.update(fb.doc(fb.db, 'groups', gid), { joinCode: code });
    if (deleteOld) batch.delete(oldRef);
    batch.set(fb.doc(fb.db, 'joinCodes', code), { gid });
    try {
      await batch.commit();
      await logActivity(`changed the join code`);
      return code;
    } catch (e) {
      // A taken code turns the set into an update, which the rules refuse;
      // try another code. Anything else is a real failure.
      if (e?.code !== 'permission-denied') throw e;
    }
  }
  throw new Error('Could not change the join code. Check that the latest firestore.rules are published, then try again.');
}

export async function leaveGroup() {
  await loadFirebase();
  if (!fb || !state.groupId || !state.user) return;
  if (state.groupDoc?.ownerUid === state.user.uid) {
    throw new Error('You own this group, so you can’t leave it: there is no way to hand it over yet. Members can leave at any time.');
  }
  const gid = state.groupId;
  const leaveBatch = (withActivity) => {
    const batch = fb.writeBatch(fb.db);
    batch.update(fb.doc(fb.db, 'groups', gid), {
      members: fb.arrayRemove(state.user.uid),
      [`memberEmails.${state.user.uid}`]: fb.deleteField(),
    });
    batch.set(fb.doc(fb.db, 'users', state.user.uid), { currentGroupId: null, joinCode: fb.deleteField() }, { merge: true });
    // cloud-15: the activity create rule needs isMember, which reads the group doc
    // as it was before the batch, and a separate write after commit would be
    // rejected. So the entry goes in the same batch: it lands only if the leave does.
    if (withActivity) {
      batch.set(fb.doc(fb.collection(fb.db, 'groups', gid, 'activity')), {
        uid: state.user.uid,
        email: state.user.email || '',
        action: 'left the group',
        timestamp: Date.now(),
      });
    }
    return batch.commit();
  };
  const withActivity = isInCloudMode();
  try {
    await leaveBatch(withActivity);
  } catch (e) {
    // The activity entry is best-effort: if the rules refuse it (e.g. a skewed
    // clock fails the timestamp window), leave without it rather than not at all.
    if (!withActivity || e?.code !== 'permission-denied') throw e;
    await leaveBatch(false);
  }
  clearListeners();
  resetGroupState();
  refreshGroupUI();
}

// ---- activity feed write ----

export async function logActivity(action) {
  if (!isInCloudMode()) return;
  try {
    await fb.addDoc(fb.collection(fb.db, 'groups', state.groupId, 'activity'), {
      uid: state.user.uid,
      email: state.user.email || '',
      action,
      timestamp: Date.now(),
    });
  } catch (e) { /* activity logs are best-effort */ }
}

// ---- auth state change wiring ----

// main.js calls this after first paint; the SDK load starts here.
export async function startAuthListener() {
  await loadFirebase();
  if (!fb) return;
  fb.onAuthStateChanged(fb.auth, async user => {
    state.user = user;
    try {
      if (user && !user.isAnonymous) {
        await ensureUserDoc(user);
        await loadUserGroup();
      } else {
        clearListeners();
        resetGroupState();
      }
    } catch (e) {
      console.warn('auth listener:', e);
      toast('Could not reach your group, working offline', true);
    } finally {
      refreshGroupUI();
    }
  });
}
