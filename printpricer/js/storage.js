// localStorage read/write for each collection, plus cloud-push wrappers
// that update only the docs that actually changed.
//
// Reads are always synchronous (localStorage). Writes go to localStorage
// first, then opportunistically push to Firestore when in cloud mode.

import {
  SETTINGS_KEY, HISTORY_KEY, SPOOLS_KEY, PRINTERS_KEY, PRODUCTS_KEY, ACTIVE_PRINTER_KEY,
  settings, state, isInCloudMode,
} from './state.js?v=38';
import { updateSyncIndicator, toast } from './ui.js?v=38';
import { fb } from './firebase.js?v=38';

// ---------- read helpers ----------

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const loadHistory  = ()  => readJson(HISTORY_KEY,  []);
export const loadSpools   = ()  => readJson(SPOOLS_KEY,   []);
export const loadPrinters = ()  => readJson(PRINTERS_KEY, []);
export const loadProducts = ()  => readJson(PRODUCTS_KEY, []);

export function loadActivePrinterId() {
  return localStorage.getItem(ACTIVE_PRINTER_KEY) || null;
}
export function saveActivePrinterId(id) {
  if (id == null) localStorage.removeItem(ACTIVE_PRINTER_KEY);
  else localStorage.setItem(ACTIVE_PRINTER_KEY, String(id));
}
export function getActivePrinter() {
  const id = loadActivePrinterId();
  if (!id) return null;
  return loadPrinters().find(p => String(p.id) === String(id)) || null;
}

// ---------- write helpers ----------

function bumpPending(kind, delta) {
  state.pending[kind] = Math.max(0, (state.pending[kind] || 0) + delta);
  const total = Object.values(state.pending).reduce((s, n) => s + n, 0);
  updateSyncIndicator(total, failedTotal());
}

function syncFailText(what, err) {
  const code = err && err.code;
  const why = code === 'permission-denied' ? ' (no permission; check you are still a member)'
    : code === 'unavailable' ? ' (offline; it retries on your next save)' : '';
  return `Saved in this browser, but could not sync ${what} to your group${why}.`;
}

// localStorage write that tells the user when the browser quota is hit
// (photos are the usual cause) and rethrows so callers stop.
function writeLocal(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    toast('Browser storage is full: remove photos or old archive entries.', true);
    throw err;
  }
}

// Per-collection ids whose last Firestore push failed; retried on next save.
const failedIds = new Map();
let settingsFailed = false;
function failedTotal() {
  let n = settingsFailed ? 1 : 0;
  for (const set of failedIds.values()) n += set.size;
  return n;
}
function failedSet(name) {
  if (!failedIds.has(name)) failedIds.set(name, new Set());
  return failedIds.get(name);
}

// settings — single doc.
export function saveSettings() {
  writeLocal(SETTINGS_KEY, JSON.stringify(settings));
  if (!isInCloudMode() || state.isApplyingRemote) return;
  bumpPending('settings', +1);
  fb.setDoc(fb.doc(fb.db, 'groups', state.groupId, 'settings', 'main'), { ...settings })
    .then(() => { settingsFailed = false; })
    .catch(err => {
      settingsFailed = true;
      console.warn('cloud push (settings):', err);
      toast(syncFailText('settings', err), true);
    })
    .finally(() => bumpPending('settings', -1));
}

// Generic per-doc-diff push. `before` is the previous array (from
// localStorage *before* this save); `after` is the new array. Adds/updates
// docs that changed; deletes docs that disappeared. Ids whose last push failed are retried.
async function pushDiff(collectionName, before, after) {
  const gid = state.groupId;
  const failed = failedSet(collectionName);
  const beforeMap = new Map(before.map(x => [String(x.id), x]));
  const afterMap  = new Map(after.map(x  => [String(x.id), x]));
  const jobs = []; // { id, p }
  for (const [id, val] of afterMap) {
    const prev = beforeMap.get(id);
    if (!prev || failed.has(id) || JSON.stringify(prev) !== JSON.stringify(val)) {
      const { id: _, ...data } = val;
      jobs.push({ id, p: fb.setDoc(fb.doc(fb.db, 'groups', gid, collectionName, id), data) });
    }
  }
  const gone = new Set(beforeMap.keys());
  for (const id of failed) gone.add(id);
  for (const id of gone) {
    if (!afterMap.has(id)) {
      jobs.push({ id, p: fb.deleteDoc(fb.doc(fb.db, 'groups', gid, collectionName, id)) });
    }
  }
  const results = await Promise.allSettled(jobs.map(j => j.p));
  let anyFailed = false;
  let firstErr;
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') failed.delete(jobs[i].id);
    else {
      failed.add(jobs[i].id);
      if (!anyFailed) firstErr = r.reason; // may be falsy (undefined, null, 0, '')
      anyFailed = true;
    }
  });
  if (anyFailed) throw firstErr;
}

// Save a collection: localStorage write + diff push to Firestore.
function makeCollectionSaver(key, collectionName, kind) {
  return function save(after) {
    const before = readJson(key, []);
    writeLocal(key, JSON.stringify(after));
    if (!isInCloudMode() || state.isApplyingRemote) return;
    bumpPending(kind, +1);
    pushDiff(collectionName, before, after)
      .catch(err => {
        console.warn(`cloud push (${kind}):`, err);
        toast(syncFailText(kind, err), true);
      })
      .finally(() => bumpPending(kind, -1));
  };
}

export const saveSpools   = makeCollectionSaver(SPOOLS_KEY,   'spools',   'spools');
export const saveHistory  = makeCollectionSaver(HISTORY_KEY,  'archive',  'history');
export const savePrinters = makeCollectionSaver(PRINTERS_KEY, 'printers', 'printers');
export const saveProducts = makeCollectionSaver(PRODUCTS_KEY, 'products', 'products');

// Used by firebase.js to seed a freshly-created group with the user's
// existing local data. Forces a full-collection write since the remote is
// known to be empty.
export async function seedGroupCollection(collectionName, data, gid = state.groupId) {
  if (!fb || !gid) return;
  const writes = data.map(item => {
    const { id, ...rest } = item;
    return fb.setDoc(fb.doc(fb.db, 'groups', gid, collectionName, String(id)), rest);
  });
  await Promise.all(writes);
}
