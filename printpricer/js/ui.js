// Shared UI primitives: toast (with sticky errors and undo affordance),
// the picker overlay used by both spool and printer pickers, and the tab
// switcher, and the sync indicator.

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function focusables(container) {
  const list = container.querySelectorAll ? Array.from(container.querySelectorAll(FOCUSABLE)) : [];
  return list.filter(n => !n.hidden && n.offsetParent !== null || n === document.activeElement);
}

// Keep Tab inside `container` and call onEscape on Escape. Returns a release function.
export function trapFocus(container, onEscape) {
  const handler = e => {
    if (e.key === 'Escape' && onEscape) { onEscape(); return; }
    if (e.key !== 'Tab') return;
    const items = focusables(container);
    if (!items.length) { e.preventDefault(); return; }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !container.contains(active))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (active === last || !container.contains(active))) { e.preventDefault(); first.focus(); }
  };
  container.addEventListener('keydown', handler);
  return () => container.removeEventListener('keydown', handler);
}

// Focus the first field (or the fallback element) inside a freshly shown dialog.
export function focusFirstIn(container, fallback) {
  const items = focusables(container);
  const target = items.find(n => /^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName)) || items[0] || fallback;
  if (target && target.focus) target.focus();
}

// Plain-words text for Firebase / auth error codes. Raw codes go to the console only.
export function friendlyError(e, fallback) {
  const code = (e && (e.code || '')) + '';
  const map = {
    'auth/invalid-credential': 'Email or password is wrong.',
    'auth/wrong-password': 'Email or password is wrong.',
    'auth/user-not-found': 'Email or password is wrong.',
    'auth/email-already-in-use': 'An account with this email already exists. Sign in instead.',
    'auth/invalid-email': 'That email address is not valid.',
    'auth/weak-password': 'Password must be at least 8 characters.',
    'auth/too-many-requests': 'Too many tries. Wait a minute and try again.',
    'auth/network-request-failed': 'No connection. Check your network and try again.',
    'unavailable': 'No connection. Check your network and try again.',
    'permission-denied': 'The group refused this change. You may no longer be a member.',
    'resource-exhausted': 'The sync quota was reached. Try again later.',
    'unauthenticated': 'You are signed out. Sign in again to sync.',
  };
  if (map[code]) return map[code];
  if (e && e.message && !/^Firebase:|\(auth\/|^[a-z-]+\/[a-z-]+$/i.test(e.message) && !code) return e.message;
  return fallback || 'Something went wrong. Please try again.';
}

let toastTimer = null;
let toastClickHandler = null;
let undoHandler = null;
let undoCloseFn = null;

// A plain toast goes after `ms`; an error stays until it is clicked.
export function toast(msg, isError, ms = 1800) {
  const t = document.getElementById('toast');
  if (undoCloseFn) undoCloseFn();
  t.textContent = msg;
  t.classList.remove('error', 'undo');
  if (isError) t.classList.add('error');
  t.classList.add('show');

  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  if (toastClickHandler) { t.removeEventListener('click', toastClickHandler); toastClickHandler = null; }
  undoHandler = null;

  if (isError) {
    // Sticky: stays until clicked.
    console.error('[toast]', msg);
    toastClickHandler = () => { t.classList.remove('show'); };
    t.addEventListener('click', toastClickHandler, { once: true });
  } else {
    toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }
}

// Open a print popup and write a whole page into it (see printShell in
// utils.js). Returns false, with an error toast, when popups are blocked.
export function openPrintSheet(html) {
  const w = window.open('', '_blank');
  if (!w) { toast('Popup blocked — allow popups to print', true); return false; }
  w.document.write(html);
  w.document.close();
  return true;
}

/** Close an open Undo toast, as any new toast does, without running its undo. */
export function closeUndo() {
  if (undoCloseFn) undoCloseFn();
}

// A toast with a button, "Undo" unless `label` says otherwise. The undoFn runs
// on click; auto-dismisses after `windowMs` (default 5000).
export function toastWithUndo(msg, undoFn, windowMs = 5000, label = 'Undo') {
  const t = document.getElementById('toast');
  if (undoCloseFn) undoCloseFn();
  t.classList.remove('error');
  t.classList.add('show', 'undo');
  t.innerHTML = '';
  const text = document.createElement('span');
  text.textContent = msg;
  const btn = document.createElement('button');
  btn.className = 'toast-undo-btn';
  btn.type = 'button';
  btn.textContent = label;
  t.appendChild(text);
  t.appendChild(btn);

  if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  if (toastClickHandler) { t.removeEventListener('click', toastClickHandler); toastClickHandler = null; }
  undoHandler = undoFn;

  let remaining = windowMs;
  let startedAt = Date.now();
  const close = () => {
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    t.classList.remove('show', 'undo');
    undoHandler = null;
    t.removeEventListener('mouseenter', pause);
    t.removeEventListener('focusin', pause);
    t.removeEventListener('mouseleave', resume);
    t.removeEventListener('focusout', resume);
    document.removeEventListener('keydown', onKey);
    if (undoCloseFn === close) undoCloseFn = null;
    // Nothing focusable may stay behind in the hidden toast.
    t.innerHTML = '';
  };
  // Close first: undoFn may show a toast of its own, and close() would wipe it.
  const run = () => { const fn = undoHandler; close(); if (fn) fn(); };
  function pause() {
    if (!toastTimer) return;
    clearTimeout(toastTimer); toastTimer = null;
    remaining = Math.max(1500, remaining - (Date.now() - startedAt));
  }
  function resume() {
    if (toastTimer || !undoHandler) return;
    startedAt = Date.now();
    toastTimer = setTimeout(close, remaining);
  }
  function onKey(e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); run(); }
  }
  undoCloseFn = close;
  btn.addEventListener('click', e => { e.stopPropagation(); run(); }, { once: true });
  t.addEventListener('mouseenter', pause);
  t.addEventListener('focusin', pause);
  t.addEventListener('mouseleave', resume);
  t.addEventListener('focusout', resume);
  document.addEventListener('keydown', onKey);
  btn.title = `${label} (Alt+Z)`;
  btn.setAttribute('aria-keyshortcuts', 'Alt+Z');

  toastTimer = setTimeout(close, windowMs);
}

// Picker swatch: hex colours or the app's own CSS variables only (items can
// carry synced data).
function pickerSwatch(c) {
  const v = typeof c === 'string' ? c.trim() : '';
  return /^#[0-9a-f]{3,8}$/i.test(v) || /^var\(--[a-z-]+\)$/i.test(v) ? v : 'var(--paper-dim)';
}

// Generic picker overlay — used by spool picker (filaments.js) and the
// active-printer picker (printers.js). Caller supplies a title and a list
// of items. Each item has { swatchColor, name, meta, costLabel, accent, onPick }.
export function openPicker({ title, items, emptyMessage }) {
  const overlay = document.getElementById('picker-overlay');
  const list = document.getElementById('picker-list');
  const head = document.querySelector('.picker-head h3');
  if (head) head.textContent = title;
  list.innerHTML = '';
  if (!items.length && emptyMessage) {
    const empty = document.createElement('div');
    empty.className = 'picker-empty';
    empty.textContent = emptyMessage;
    list.appendChild(empty);
  } else {
    items.forEach(item => {
      const btn = document.createElement('button');
      btn.className = 'picker-item';
      btn.type = 'button';
      const accentMark = item.accent ? '✓' : '';
      btn.innerHTML = `
        <div class="picker-swatch" style="background:${pickerSwatch(item.swatchColor)}"></div>
        <div>
          <div class="picker-name"></div>
          <div class="picker-meta"></div>
        </div>
        <div class="picker-cost"></div>
      `;
      btn.querySelector('.picker-name').textContent = item.name;
      btn.querySelector('.picker-meta').textContent = item.meta || '';
      btn.querySelector('.picker-cost').textContent = item.costLabel || accentMark;
      btn.addEventListener('click', () => { closePicker(); item.onPick(); });
      list.appendChild(btn);
    });
  }
  pickerReturnFocus = document.activeElement && document.activeElement.focus ? document.activeElement : null;
  overlay.classList.add('show');
  if (!releasePickerTrap) releasePickerTrap = trapFocus(overlay, null);
  const firstBtn = list.querySelector ? list.querySelector('button') : null;
  const closeBtn = document.getElementById('picker-close');
  const target = firstBtn || closeBtn;
  if (target && target.focus) target.focus();
}

let pickerReturnFocus = null;
let releasePickerTrap = null;

export function closePicker() {
  const overlay = document.getElementById('picker-overlay');
  const wasOpen = overlay.classList.contains('show');
  overlay.classList.remove('show');
  if (releasePickerTrap) { releasePickerTrap(); releasePickerTrap = null; }
  if (wasOpen && pickerReturnFocus && pickerReturnFocus.focus) {
    try { pickerReturnFocus.focus(); } catch { /* element gone */ }
  }
  pickerReturnFocus = null;
}

export function initPickerOverlay() {
  document.getElementById('picker-close').addEventListener('click', closePicker);
  document.getElementById('picker-overlay').addEventListener('click', e => {
    if (e.target.id === 'picker-overlay') closePicker();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closePicker();
      // Also close account modal if open.
      const m = document.getElementById('account-modal');
      if (m && m.classList.contains('show')) m.classList.remove('show');
    }
  });
}

// ---- decimal comma ----
// Number fields only take a point. Chrome in English drops a typed comma, so
// "1,5" reads 15; Firefox keeps it, and the field then holds no number at all.
// In a browser language that writes 1,5 the comma works, which only shows at the
// key after it. So that key decides. The field is never changed: "1,000" may
// well be a thousand.
const COMMA_NOTE = 'A comma does not work here. Use a point for decimals, like 1.5.';
const COMMA_NOTE_MS = 6000;
let commaTimer = null;

function hideCommaNote() {
  clearTimeout(commaTimer);
  const note = document.getElementById('comma-note');
  note.textContent = '';
  note.style.left = note.style.top = '0';
}

function showCommaNote(field) {
  hideCommaNote();
  const note = document.getElementById('comma-note');
  note.textContent = COMMA_NOTE;
  // Above the field, like the hints, so it does not cover the next one.
  const box = field.getBoundingClientRect();
  const above = box.top - note.offsetHeight - 8;
  const maxLeft = document.documentElement.clientWidth - note.offsetWidth - 8;
  note.style.left = `${window.scrollX + Math.max(8, Math.min(box.left, maxLeft))}px`;
  note.style.top = `${window.scrollY + (above < 0 ? box.bottom + 8 : above)}px`;
  commaTimer = setTimeout(hideCommaNote, COMMA_NOTE_MS);
}

export function initCommaNote() {
  let field = null;     // the number field the last comma was typed in
  let entered = false;  // whether the browser let that comma in
  let data = '';        // the text the next input event is about
  document.addEventListener('beforeinput', e => {
    if (e.target.type !== 'number') return;
    data = e.data || '';
    if (data.includes(',')) { field = e.target; entered = false; }
  }, true);
  document.addEventListener('input', e => {
    if (e.target !== field) return;
    if (data === ',') { entered = true; return; }
    const works = data.includes(',')
      ? field.value.includes('.')                  // pasted in one go
      : entered && !field.validity.badInput;
    if (!works) showCommaNote(field);
    field = null;
  }, true);
}

// ---- hints with the keyboard ----
// The hint of a field (data-hint) sits on the box or the label, as a browser
// draws nothing beside an input itself. The stylesheet opens it for the mouse,
// but not for a field in focus: it would then lie over the page all the time
// somebody types. So Tab opens it here, and the first character closes it.
export function initFieldHints() {
  let byTab = false;  // whether it is a Tab that moves the focus now
  let open = null;    // the box or label whose hint is open
  const close = () => { open?.classList.remove('hint-open'); open = null; };
  document.addEventListener('keydown', e => {
    byTab = e.key === 'Tab';
    if (e.key !== 'Escape' || !open) return;
    close();
    // This Escape is used up: it does not also close a dialog or empty a search
    // field.
    e.stopPropagation();
    if (e.target.type === 'search') e.preventDefault();
  }, true);
  for (const type of ['keyup', 'pointerdown']) document.addEventListener(type, () => { byTab = false; }, true);
  document.addEventListener('focusin', e => {
    close();
    const field = e.target;
    if (!byTab || !/^(INPUT|SELECT|TEXTAREA)$/.test(field.tagName)) return;
    open = field.closest('[data-hint]') || Array.from(field.labels || []).find(l => l.dataset.hint) || null;
    open?.classList.add('hint-open');
  });
  // beforeinput as well: a comma that Chrome drops never gets as far as input.
  for (const type of ['focusout', 'beforeinput', 'input']) document.addEventListener(type, close, true);
}

// Tab switcher with per-pane on-show callback.
const tabHandlers = {};
export function onPaneShow(pane, fn) { tabHandlers[pane] = fn; }

export function initTabs() {
  const tabs = Array.from(document.querySelectorAll('.layer'));
  tabs.forEach(tab => {
    if (!tab.hasAttribute('aria-selected')) tab.setAttribute('aria-selected', tab.classList.contains('active') ? 'true' : 'false');
    tab.addEventListener('keydown', e => {
      const i = tabs.indexOf(tab);
      let j = -1;
      if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = tabs.length - 1;
      if (j < 0 || !tabs[j]) return;
      e.preventDefault();
      tabs[j].focus();
      tabs[j].click();
    });
    tab.addEventListener('click', () => {
      hideCommaNote();
      const pane = tab.dataset.pane;
      document.querySelectorAll('.layer').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      tab.setAttribute('aria-selected', 'true');
      document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('pane-' + pane).classList.add('active');
      if (tabHandlers[pane]) tabHandlers[pane]();
    });
  });
}

export function activePane() {
  return document.querySelector('.layer.active')?.dataset.pane || null;
}

export function switchToPane(pane) {
  document.querySelector(`.layer[data-pane="${pane}"]`)?.click();
}

// Pending-writes indicator inside the title-block account cell.
//   pending > 0  → "syncing N"
//   pending = 0  → "synced ✓" (briefly), then blank
let lastPending = 0;
let syncedFlashTimer = null;
export function updateSyncIndicator(pending, failed = 0) {
  const el = document.getElementById('sync-indicator');
  if (!el) return;
  if (pending <= 0 && failed > 0) {
    if (syncedFlashTimer) { clearTimeout(syncedFlashTimer); syncedFlashTimer = null; }
    el.textContent = ` · ${failed} not synced`;
    el.classList.remove('pending', 'complete');
    el.classList.add('error');
    lastPending = pending;
    return;
  }
  el.classList.remove('error');
  if (pending > 0) {
    if (syncedFlashTimer) { clearTimeout(syncedFlashTimer); syncedFlashTimer = null; }
    el.textContent = ` · syncing ${pending}`;
    el.classList.add('pending');
    el.classList.remove('complete');
  } else if (lastPending > 0) {
    // Just transitioned to caught-up — show a brief stamp moment.
    el.textContent = ' · synced ✓';
    el.classList.remove('pending');
    el.classList.add('complete');
    if (syncedFlashTimer) clearTimeout(syncedFlashTimer);
    syncedFlashTimer = setTimeout(() => {
      el.textContent = '';
      el.classList.remove('complete');
    }, 1500);
  } else {
    if (syncedFlashTimer) { clearTimeout(syncedFlashTimer); syncedFlashTimer = null; }
    el.textContent = '';
    el.classList.remove('pending', 'complete');
  }
  lastPending = pending;
}
