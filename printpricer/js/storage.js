// localStorage read/write for each collection, plus cloud-push wrappers
// that update only the docs that actually changed.
//
// Reads are always synchronous (localStorage). Writes go to localStorage
// first, then opportunistically push to Firestore when in cloud mode.

import {
  SETTINGS_KEY, HISTORY_KEY, SPOOLS_KEY, PRINTERS_KEY, PRODUCTS_KEY, ACTIVE_PRINTER_KEY, JOB_DETAILS_KEY,
  settings, defaultSettings, state, isInCloudMode,
} from './state.js?v=84';
import { updateSyncIndicator, toast } from './ui.js?v=84';
import { fb } from './firebase.js?v=84';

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
// B43: whether the printed quote, the quote link and the printed catalog name
// the printer, the grams and the print time. Off unless ticked; never synced.
export function loadJobDetails() {
  return localStorage.getItem(JOB_DETAILS_KEY) === '1';
}
export function saveJobDetails(on) {
  commit([{ key: JOB_DETAILS_KEY, text: on ? '1' : null }]);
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

// A change is { key, text, push }: what to store under `key` (null removes it)
// and, for data the group shares, the function that pushes it.

/**
 * Store all of these changes, or none of them and throw. A change that does not
 * fit is tried again after the others, because a list that gets shorter makes
 * room for one that grows. Putting back runs in reverse, so each step returns to
 * a state that was stored before and cannot run out of room itself.
 */
function writeAll(changes) {
  const put = (key, text) => (text == null ? localStorage.removeItem(key) : localStorage.setItem(key, text));
  const old = [];
  let left = changes;
  while (left.length) {
    let full;
    const waiting = left.filter(({ key, text }) => {
      const before = localStorage.getItem(key);
      try { put(key, text); } catch (err) { full = err; return true; }
      old.unshift([key, before]);
      return false;
    });
    if (waiting.length === left.length) {
      for (const [key, before] of old) put(key, before);
      throw full;
    }
    left = waiting;
  }
}

function pushAll(changes) {
  if (!isInCloudMode() || state.isApplyingRemote) return;
  for (const c of changes) c.push?.();
}

// Store changes, then push them. Tells the user when the browser quota is hit
// (photos are the usual cause) and rethrows so callers stop.
function commit(changes) {
  try {
    writeAll(changes);
  } catch (err) {
    toast('Browser storage is full: remove photos or old archive entries.', true);
    throw err;
  }
  pushAll(changes);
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
const settingsChange = next => ({
  key: SETTINGS_KEY,
  text: JSON.stringify(next),
  push: () => pushInBackground('settings',
    fb.setDoc(fb.doc(fb.db, 'groups', state.groupId, 'settings', 'main'), { ...next }),
    ok => { settingsFailed = !ok; }),
});
export function saveSettings() {
  commit([settingsChange(settings)]);
}

// Track one background push on the sync indicator; toast on failure.
// `onSettled(ok)` runs before the pending count drops.
function pushInBackground(kind, push, onSettled) {
  bumpPending(kind, +1);
  push
    .then(() => onSettled?.(true), err => {
      onSettled?.(false);
      console.warn(`cloud push (${kind}):`, err);
      toast(syncFailText(kind, err), true);
    })
    .finally(() => bumpPending(kind, -1));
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

// Save a collection: localStorage write + diff push to Firestore. `save.change`
// gives the change without storing it, to go in with others.
function makeCollectionSaver(key, collectionName, kind) {
  const save = after => commit([save.change(after)]);
  save.change = after => {
    const before = readJson(key, []);
    return {
      key,
      text: JSON.stringify(after),
      push: () => pushInBackground(kind, pushDiff(collectionName, before, after)),
    };
  };
  return save;
}

export const saveSpools   = makeCollectionSaver(SPOOLS_KEY,   'spools',   'spools');
export const saveHistory  = makeCollectionSaver(HISTORY_KEY,  'archive',  'history');
export const savePrinters = makeCollectionSaver(PRINTERS_KEY, 'printers', 'printers');
export const saveProducts = makeCollectionSaver(PRODUCTS_KEY, 'products', 'products');

/**
 * The archive and the spools as one change, for a stamp and its undo. When the
 * browser has no room for one of them, both stay as they were, nothing is pushed,
 * and this throws like the other savers.
 */
export function saveHistoryAndSpools(history, spools) {
  commit([saveHistory.change(history), saveSpools.change(spools)]);
}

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

// ---------- backup and restore ----------
// One JSON file with the settings, every collection and the active printer.
// Restore uses the savers' changes, so in a group it pushes per-doc diffs
// like any other edit (and members' archive edits are refused as usual).

export const BACKUP_FORMAT = 'printpricer-backup';
export const BACKUP_VERSION = 1;
// The app reads these names, lists and maps without a check, so one of the wrong
// kind would stop the redraw after the data was replaced. A missing one is fine
// (older versions lack some), except a spool's name: every spool lookup reads it.
const isText = v => typeof v === 'string';
const isMap = v => typeof v === 'object' && !Array.isArray(v);
const fits = (x, shape) => Object.entries(shape).every(([key, ok]) => x[key] == null || ok(x[key]));
const isRows = v => Array.isArray(v) && v.every(r => r && isMap(r) && fits(r, { name: isText }));
const BACKUP_PARTS = [
  ['spools',   'spools',          loadSpools,   saveSpools,
    x => isText(x.name) && fits(x, { refillHistory: isRows })],
  ['printers', 'printers',        loadPrinters, savePrinters,
    x => fits(x, { name: isText, preset: isText })],
  ['products', 'products',        loadProducts, saveProducts,
    x => fits(x, { name: isText, filaments: isRows, bom: isRows, photos: Array.isArray })],
  ['archive',  'archive entries', loadHistory,  saveHistory,
    x => fits(x, { name: isText, customerName: isText, printerName: isText, filaments: isRows, breakdown: isMap,
      settingsSnapshot: isMap, addons: a => isMap(a) && fits(a, { bom: isRows, photos: Array.isArray }) })],
];
const BACKUP_ID = /^[A-Za-z0-9_-]{1,64}$/;
const backupIdOk = id => (typeof id === 'number' || typeof id === 'string') && BACKUP_ID.test(String(id));

/** Everything this browser holds, as a backup object. */
export function buildBackup() {
  const out = { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), settings: { ...settings } };
  for (const [name, , load] of BACKUP_PARTS) out[name] = load();
  out.activePrinterId = getActivePrinter() && loadActivePrinterId();
  return out;
}

/** Parse and check a backup file's text. Throws an Error with a user-facing message. */
export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  if (!data || typeof data !== 'object' || data.format !== BACKUP_FORMAT) {
    throw new Error('This file is not a Print Pricer backup.');
  }
  if (typeof data.version !== 'number' || data.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of Print Pricer. Reload the page and try again.');
  }
  const out = { exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : '' };
  if (data.settings != null) {
    if (typeof data.settings !== 'object' || Array.isArray(data.settings)) throw new Error('The defaults in this backup are damaged.');
    // Only keys this app knows, so the group's settings schema accepts the push.
    const known = new Set([...Object.keys(defaultSettings), ...Object.keys(settings)]);
    out.settings = {};
    for (const [k, v] of Object.entries(data.settings)) {
      if (known.has(k) && (typeof v === 'string' || typeof v === 'number')) out.settings[k] = v;
    }
  }
  for (const [name, label, , , shapeOk] of BACKUP_PARTS) {
    const arr = data[name];
    if (arr == null) continue;
    const ok = Array.isArray(arr)
      && arr.every(x => x && isMap(x) && backupIdOk(x.id) && shapeOk(x))
      && new Set(arr.map(x => String(x.id))).size === arr.length;
    if (!ok) throw new Error(`The ${label} in this backup are damaged.`);
    out[name] = arr;
  }
  if (data.activePrinterId != null && backupIdOk(data.activePrinterId)) out.activePrinterId = String(data.activePrinterId);
  return out;
}

/** One line per part present, e.g. "3 spools, 2 printers". */
export function describeBackup(b) {
  const bits = BACKUP_PARTS.filter(([name]) => b[name]).map(([name, label]) => `${b[name].length} ${label}`);
  if (b.settings) bits.unshift('defaults');
  return bits.join(', ');
}

/**
 * Replace settings and each collection present in a parsed backup. When the
 * browser has no room for all of it, nothing changes, nothing is pushed, and
 * this throws an Error with a user-facing message.
 */
export function restoreBackup(b) {
  const changes = BACKUP_PARTS.filter(([name]) => b[name]).map(([name, , , save]) => save.change(b[name]));
  const next = b.settings && { ...settings, ...defaultSettings, ...b.settings };
  if (next) changes.unshift(settingsChange(next));
  // null comes from buildBackup() only, for the undo: no printer was active then.
  const id = b.activePrinterId;
  if (id === null || (b.printers || loadPrinters()).some(p => String(p.id) === id)) {
    changes.push({ key: ACTIVE_PRINTER_KEY, text: id });
  }
  try {
    writeAll(changes);
  } catch (err) {
    throw new Error('Browser storage is full: this backup does not fit, so nothing was changed.', { cause: err });
  }
  if (next) Object.assign(settings, next);
  pushAll(changes);
}
