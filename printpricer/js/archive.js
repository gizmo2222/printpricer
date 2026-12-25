// Archive (saved estimates) — list, load, clone, delete, CSV export, print.

import { settings, filaments, addons, LOW_STOCK_THRESHOLD, isInCloudMode } from './state.js?v=84';
import { loadHistory, saveHistory, loadSpools, saveSpools, saveHistoryAndSpools, getActivePrinter } from './storage.js?v=84';
import { num, fmt, escapeHtml, safeImageSrc, formatHours, toCsv, downloadFile, splitHours, printShell, printBizHeader, getCurrencySymbol, cleanSymbol, logSpoolChange, SPOOL_LOG_MAX } from './utils.js?v=84';
import { toast, toastWithUndo, switchToPane, openPrintSheet, activePane } from './ui.js?v=84';
import { markOnboardingComplete } from './onboarding.js?v=84';
import { renderFilaments, setFilaments, newFilament, spoolShortfalls } from './filaments.js?v=84';
import { renderSpools } from './spools.js?v=84';
import { renderPrinters } from './printers.js?v=84';
import { recalc, computeCost, quantityBreaks, clampQuantity, sheetInputs } from './calc.js?v=84';
import { logActivity } from './firebase.js?v=84';
import { clearEditingMode } from './products.js?v=84';
import { quotePayload, quoteBodyHtml, copyShareLink } from './share.js?v=84';

let lastStampAt = 0; // double-tap guard: taps within STAMP_DEBOUNCE_MS of the last stamp are ignored
let lastEntryId = 0; // keeps archive ids unique even within one millisecond
const STAMP_DEBOUNCE_MS = 700;
const FILTER_THRESHOLD = 10;
const filter = { search: '', month: '', status: '', customer: '', sort: 'date-desc' };

// B8: quote status. Absent reads as draft; the rules allow exactly these values.
export const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'printed', 'paid'];
const STATUS_LABELS = { draft: 'Draft', sent: 'Sent', accepted: 'Accepted', printed: 'Printed', paid: 'Paid' };
export function entryStatus(e) {
  return QUOTE_STATUSES.includes(e?.status) ? e.status : 'draft';
}
// B41: the customer said yes. A draft or a sent quote is not a sale yet.
const WON_STATUSES = ['accepted', 'printed', 'paid'];
const isWon = e => WON_STATUSES.includes(entryStatus(e));

function applyFilter(rows) {
  let out = rows.slice();
  const q = filter.search.trim().toLowerCase();
  if (q) out = out.filter(e => (e.name || '').toLowerCase().includes(q));
  if (filter.month) {
    out = out.filter(e => localYm(new Date(e.date)) === filter.month);
  }
  if (filter.status) out = out.filter(e => entryStatus(e) === filter.status);
  if (filter.customer) out = out.filter(e => (e.customerName || '') === filter.customer);
  out.sort((a, b) => {
    if (filter.sort === 'date-asc')   return new Date(a.date) - new Date(b.date);
    if (filter.sort === 'total-desc') return (b.breakdown?.total || 0) - (a.breakdown?.total || 0);
    if (filter.sort === 'total-asc')  return (a.breakdown?.total || 0) - (b.breakdown?.total || 0);
    return new Date(b.date) - new Date(a.date); // default: date-desc
  });
  return out;
}

function rebuildMonthDropdown(allRows) {
  const sel = document.getElementById('archive-month');
  if (!sel) return;
  const months = new Set();
  allRows.forEach(e => months.add(localYm(new Date(e.date))));
  const sorted = [...months].sort().reverse();
  const current = filter.month;
  sel.innerHTML = '<option value="">All months</option>' + sorted.map(ym => {
    const [y, m] = ym.split('-');
    const label = new Date(+y, +m - 1, 1).toLocaleString([], { month: 'short', year: 'numeric' });
    return `<option value="${ym}" ${ym === current ? 'selected' : ''}>${label}</option>`;
  }).join('');
}

function rebuildCustomerDropdown(allRows) {
  const sel = document.getElementById('archive-customer');
  if (!sel) return;
  const names = [...new Set(allRows.map(e => e.customerName || '').filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
  // A customer that vanished (entry deleted) stops filtering.
  if (filter.customer && !names.includes(filter.customer)) filter.customer = '';
  sel.innerHTML = '<option value="">All customers</option>' + names.map(n =>
    `<option value="${escapeHtml(n)}" ${n === filter.customer ? 'selected' : ''}>${escapeHtml(n)}</option>`
  ).join('');
}

function statusSelectHtml(e) {
  const cur = entryStatus(e);
  const id = escapeHtml(String(e.id));
  // The hint stands on the box: a browser draws no ::after on a <select>.
  return `<div class="history-stage" data-hint="Where this quote stands. Group members can change it." data-hint-pos="below"><select class="history-status is-${cur}" data-status="${id}" aria-label="Quote status">` +
    QUOTE_STATUSES.map(s => `<option value="${s}" ${s === cur ? 'selected' : ''}>${STATUS_LABELS[s]}</option>`).join('') +
    '</select></div>';
}

// Change only `status`: group members may update an entry when nothing else differs.
export function setEntryStatus(id, status) {
  if (!QUOTE_STATUSES.includes(status)) return false;
  const h = loadHistory();
  const e = h.find(x => x.id === id);
  if (!e || entryStatus(e) === status) return false;
  e.status = status;
  saveHistory(h);
  logActivity(`marked "${e.name || 'quote'}" ${STATUS_LABELS[status].toLowerCase()}`);
  renderHistory();
  return true;
}

// kWh an entry used: electricity cost over the $/kWh rate it was priced at.
function entryKwh(e) {
  const cost = num(e.breakdown?.electricity);
  const rate = num(e.settingsSnapshot?.kwh);
  return cost > 0 && rate > 0 ? cost / rate : 0;
}

function entryNet(e) {
  const b = e.breakdown || {};
  return b.net != null && b.net !== '' ? num(b.net) : num(b.total) - num(b.fees);
}

/**
 * Archive totals for the last `months` local calendar months (oldest first),
 * plus per-printer quotes, hours and kWh over the same window.
 * Entries with an unparseable date, or outside the window, are skipped.
 * B41: once any entry in the window is won (accepted, printed or paid), only won
 * entries count (`wonOnly`) and the others are summed in `open`. With no such
 * status, every entry counts.
 */
export function summarizeArchive(entries, { months = 12, now = new Date() } = {}) {
  const count = Math.max(1, Math.floor(num(months)) || 1);
  const rows = [];
  const byYm = new Map();
  for (let i = count - 1; i >= 0; i--) {
    const ym = localYm(new Date(now.getFullYear(), now.getMonth() - i, 1));
    const row = { ym, quotes: 0, revenue: 0, net: 0, margin: 0, hours: 0, kwh: 0 };
    rows.push(row);
    byYm.set(ym, row);
  }
  const inWindow = [];
  for (const e of entries || []) {
    if (!e) continue;
    const d = new Date(e.date);
    if (isNaN(d.getTime())) continue;
    const row = byYm.get(localYm(d));
    if (row) inWindow.push([e, row]);
  }
  const wonOnly = inWindow.some(([e]) => isWon(e));
  const open = { quotes: 0, revenue: 0 };
  const byPrinter = new Map();
  for (const [e, row] of inWindow) {
    if (wonOnly && !isWon(e)) {
      open.quotes += 1;
      open.revenue += num(e.breakdown?.total);
      continue;
    }
    const hours = num(e.hours) * clampQuantity(e.quantity); // B7: e.hours is per unit
    const kwh = entryKwh(e);
    row.quotes += 1;
    row.revenue += num(e.breakdown?.total);
    row.net += entryNet(e);
    row.margin += num(e.breakdown?.margin);
    row.hours += hours;
    row.kwh += kwh;
    const name = e.printerName || 'No printer';
    const key = e.printerId != null && e.printerId !== '' ? 'id:' + e.printerId : 'name:' + name;
    if (!byPrinter.has(key)) byPrinter.set(key, { name, quotes: 0, hours: 0, kwh: 0 });
    const p = byPrinter.get(key);
    p.quotes += 1;
    p.hours += hours;
    p.kwh += kwh;
  }
  const printers = [...byPrinter.values()]
    .sort((a, b) => b.hours - a.hours || a.name.localeCompare(b.name));
  const totals = rows.reduce((t, r) => {
    for (const k of ['quotes', 'revenue', 'net', 'margin', 'hours', 'kwh']) t[k] += r[k];
    return t;
  }, { quotes: 0, revenue: 0, net: 0, margin: 0, hours: 0, kwh: 0 });
  return { months: rows, printers, totals, wonOnly, open };
}

function monthLabel(ym, opts) {
  const [y, m] = ym.split('-');
  return new Date(+y, +m - 1, 1).toLocaleString([], opts);
}

// Inline SVG bars: revenue as the outer bar, net as a darker inner bar.
function dashboardChart(months, totals) {
  const W = 480, H = 170, TOP = 10, BASE = 140, SLOT = W / months.length;
  const max = Math.max(0, ...months.map(r => Math.max(r.revenue, r.net)));
  const scale = v => (max > 0 ? (Math.max(0, v) / max) * (BASE - TOP) : 0);
  const bars = months.map((r, i) => {
    const x = i * SLOT;
    const revH = scale(r.revenue), netH = scale(r.net);
    const revW = SLOT * 0.64, netW = SLOT * 0.3;
    const tip = `${monthLabel(r.ym, { month: 'long', year: 'numeric' })}: revenue ${fmt(r.revenue)}, ` +
      `net ${fmt(r.net)}, ${r.quotes} quote${r.quotes === 1 ? '' : 's'}`;
    return `<g class="dash-month"><title>${escapeHtml(tip)}</title>` +
      `<rect class="dash-slot" x="${x.toFixed(1)}" y="${TOP}" width="${SLOT.toFixed(1)}" height="${BASE - TOP}"></rect>` +
      `<rect class="dash-rev" x="${(x + (SLOT - revW) / 2).toFixed(1)}" y="${(BASE - revH).toFixed(1)}" width="${revW.toFixed(1)}" height="${revH.toFixed(1)}"></rect>` +
      `<rect class="dash-net" x="${(x + (SLOT - netW) / 2).toFixed(1)}" y="${(BASE - netH).toFixed(1)}" width="${netW.toFixed(1)}" height="${netH.toFixed(1)}"></rect>` +
      `<text class="dash-label" x="${(x + SLOT / 2).toFixed(1)}" y="${BASE + 18}" text-anchor="middle">${escapeHtml(monthLabel(r.ym, { month: 'short' }))}</text></g>`;
  }).join('');
  const label = `Monthly revenue and net for the last ${months.length} months: revenue ${fmt(totals.revenue)}, net ${fmt(totals.net)}`;
  return `<svg class="dash-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(label)}">` +
    `${bars}<line class="dash-base" x1="0" y1="${BASE}" x2="${W}" y2="${BASE}"></line></svg>`;
}

/** Fill #archive-dashboard from the archive; hidden when the window has no entries. */
export function renderDashboard(entries = loadHistory()) {
  const block = document.getElementById('archive-dashboard');
  const body = document.getElementById('archive-dashboard-body');
  if (!block || !body) return;
  const { months, printers, totals, open } = summarizeArchive(entries);
  if (totals.quotes === 0) {
    block.toggleAttribute('hidden', true);
    body.innerHTML = '';
    return;
  }
  block.toggleAttribute('hidden', false);
  const stat = (k, v) => `<div class="dash-stat"><span class="dash-k">${k}</span><span class="dash-v">${v}</span></div>`;
  const rows = printers.map(p => `<tr><th scope="row">${escapeHtml(p.name)}</th>` +
    `<td>${p.quotes}</td><td>${formatHours(p.hours)}</td><td>${p.kwh.toFixed(1)}</td></tr>`).join('');
  body.innerHTML =
    dashboardChart(months, totals) +
    `<div class="dash-legend"><span class="dash-key dash-key-rev"></span>Revenue` +
    `<span class="dash-key dash-key-net"></span>Net</div>` +
    `<div class="dash-totals">` +
      stat('Quotes', totals.quotes) +
      stat('Revenue', fmt(totals.revenue)) +
      stat('Net', fmt(totals.net)) +
      stat('Markup', fmt(totals.margin)) +
      stat('Hours', formatHours(totals.hours)) +
      stat('kWh', totals.kwh.toFixed(1)) +
    `</div>` +
    (open.quotes > 0
      ? `<p class="note-11">Only accepted, printed and paid quotes count here. ${open.quotes} ` +
        `quote${open.quotes === 1 ? '' : 's'} not won yet: ${escapeHtml(fmt(open.revenue))}.</p>`
      : '') +
    `<table class="dash-printers"><thead><tr><th scope="col">Printer</th><th scope="col">Quotes</th>` +
    `<th scope="col">Hours</th><th scope="col">kWh</th></tr></thead><tbody>${rows}</tbody></table>`;
}

export function renderHistory() {
  const h = loadHistory();
  const list = document.getElementById('history-list');
  const actions = document.getElementById('history-actions');
  const callout = document.getElementById('block-detail-archive');
  const filterEl = document.getElementById('archive-filter');
  if (!list) return;
  // Before the early returns below, so every refresh path updates it.
  renderDashboard(h);

  if (callout) {
    if (h.length > 0) {
      const { wonOnly } = summarizeArchive(h); // B41: the same rule as the dashboard
      const counted = wonOnly ? h.filter(isWon) : h;
      const revenue = escapeHtml(fmt(counted.reduce((s, e) => s + num(e.breakdown?.total), 0)));
      callout.classList.add('active-info');
      callout.innerHTML = (wonOnly ? `${counted.length} OF ${h.length} WON · ${revenue}` : `${h.length} · ${revenue} TOTAL`) +
        '<span class="id">A</span>';
    } else {
      callout.classList.remove('active-info');
      callout.innerHTML = `Saved estimates<span class="id">A</span>`;
    }
  }

  // Conditional filter bar — only when 10+ entries.
  if (filterEl) {
    if (h.length >= FILTER_THRESHOLD) {
      filterEl.style.display = '';
      rebuildMonthDropdown(h);
      rebuildCustomerDropdown(h);
    } else {
      filterEl.style.display = 'none';
      // Reset filter state so filter doesn't silently apply when bar is hidden
      filter.search = '';
      filter.month = '';
      filter.status = '';
      filter.customer = '';
      filter.sort = 'date-desc';
      const statusEl = document.getElementById('archive-status');
      if (statusEl) statusEl.value = '';
      const searchEl = document.getElementById('archive-search');
      if (searchEl) searchEl.value = '';
      const sortEl = document.getElementById('archive-sort');
      if (sortEl) sortEl.value = 'date-desc';
    }
  }

  if (h.length === 0) {
    list.innerHTML = '<div class="empty"><strong>Empty archive</strong>Estimate a print and tap "Stamp &amp; Archive" to record it here. Saved entries can be cloned to start a similar print, exported as CSV for accounting, or printed as a customer-ready quote.</div>';
    actions.style.display = 'none';
    return;
  }
  actions.style.display = 'flex';

  const visible = applyFilter(h);
  const meta = document.getElementById('filter-meta');
  if (meta && filterEl && filterEl.style.display !== 'none') {
    if (visible.length === h.length) {
      meta.textContent = `${h.length} entries`;
    } else {
      const filteredTotal = visible.reduce((s, e) => s + num(e.breakdown?.total), 0);
      meta.textContent = `${visible.length} of ${h.length} · ${fmt(filteredTotal)}`;
    }
  }

  list.innerHTML = '';
  if (visible.length === 0) {
    list.innerHTML = '<div class="empty" style="padding:18px 22px"><strong>No matches</strong>Try clearing the search, month, status or customer filter.</div>';
    return;
  }
  visible.forEach(e => {
    const d = new Date(e.date);
    const dateStr = d.toLocaleDateString() + ' · ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const item = document.createElement('div');
    item.className = 'history-item';
    item.innerHTML = `
      <div>
        <div class="history-name"></div>
        <div class="history-meta"></div>
        <div class="history-actions">
          <button class="link-btn" data-load="${escapeHtml(String(e.id))}">Load</button>
          <button class="link-btn" data-clone="${escapeHtml(String(e.id))}">Clone</button>
          <button class="link-btn" data-print="${escapeHtml(String(e.id))}">Print</button>
          <button class="link-btn" data-share="${escapeHtml(String(e.id))}">Share link</button>
          <button class="link-btn danger" data-del="${escapeHtml(String(e.id))}">Delete</button>
        </div>
      </div>
      <div class="history-side">
        <div class="history-price">${escapeHtml(fmt(num(e.breakdown?.total), e.currencySymbol))}</div>
        ${statusSelectHtml(e)}
      </div>
    `;
    item.querySelector('.history-name').textContent = e.name;
    // B36: the price is for the order; an entry stores one unit's grams and hours.
    const qty = clampQuantity(e.quantity);
    item.querySelector('.history-meta').textContent =
      `${dateStr}${qty > 1 ? ` · ${qty} units` : ''} · ${(num(e.grams) * qty).toFixed(1)} g · ${formatHours(num(e.hours) * qty)}` +
      (e.printerName ? ' · ' + e.printerName : '') +
      (e.customerName ? ' · ' + e.customerName : '');
    list.appendChild(item);
  });
  list.querySelectorAll('[data-load]').forEach(btn => btn.addEventListener('click', e => loadFromHistory(+e.target.dataset.load)));
  list.querySelectorAll('[data-clone]').forEach(btn => btn.addEventListener('click', e => cloneFromHistory(+e.target.dataset.clone)));
  list.querySelectorAll('[data-print]').forEach(btn => btn.addEventListener('click', e => printQuote(+e.target.dataset.print)));
  list.querySelectorAll('[data-share]').forEach(btn => btn.addEventListener('click', e => copyShareLink(+e.target.dataset.share)));
  list.querySelectorAll('[data-del]').forEach(btn => btn.addEventListener('click', e => deleteFromHistory(+e.target.dataset.del)));
  list.querySelectorAll('[data-status]').forEach(sel => sel.addEventListener('change', e => setEntryStatus(+e.target.dataset.status, e.target.value)));
}

export function applyEntryToSheet(e) {
  clearEditingMode();
  const { hrs, mins } = splitHours(num(e.hours));
  document.getElementById('time-h').value = hrs || '';
  document.getElementById('time-m').value = mins || '';
  setFilaments(e.filaments?.length ? e.filaments : [newFilament()]);
  // Restore add-ons (labor / packaging / shipping / bom / notes / sellPrice)
  const a = e.addons || {};
  addons.laborMinutes  = a.laborMinutes  != null ? String(a.laborMinutes)  : '';
  addons.packagingCost = a.packagingCost != null ? String(a.packagingCost) : '';
  addons.shippingCost  = a.shippingCost  != null ? String(a.shippingCost)  : '';
  addons.notes         = a.notes     != null ? String(a.notes)     : '';
  addons.sellPrice     = a.sellPrice != null ? String(a.sellPrice) : '';
  addons.rush          = a.rush === true;
  // Photos: normalize to an array. Legacy entries may carry a single
  // `photo` string instead — promote it to a one-element array.
  addons.photos = (Array.isArray(a.photos) ? a.photos
                : a.photo ? [a.photo]
                : []).filter(x => safeImageSrc(x));
  addons.bom = (a.bom || []).map(b => ({
    name: b.name || '',
    qty:  b.qty != null ? String(b.qty) : '',
    unitCost: b.unitCost != null ? String(b.unitCost) : '',
  }));
  document.getElementById('addon-labor').value     = addons.laborMinutes;
  document.getElementById('addon-packaging').value = addons.packagingCost;
  document.getElementById('addon-shipping').value  = addons.shippingCost;
  const notesEl = document.getElementById('print-notes');
  if (notesEl) notesEl.value = addons.notes;
  const targetEl = document.getElementById('print-target-price');
  if (targetEl) targetEl.value = addons.sellPrice;
  const rushEl = document.getElementById('rush-job');
  if (rushEl) rushEl.value = addons.rush ? 'rush' : '';
  addons.customerName    = e.customerName    ? String(e.customerName)    : '';
  addons.customerContact = e.customerContact ? String(e.customerContact) : '';
  addons.quantity = clampQuantity(e.quantity);
  document.getElementById('quantity').value = addons.quantity;
  document.getElementById('customer-name').value    = addons.customerName;
  document.getElementById('customer-contact').value = addons.customerContact;
  renderFilaments();
  document.dispatchEvent(new CustomEvent('bom:render'));
  document.dispatchEvent(new CustomEvent('photo:render'));
  recalc();
}

function loadFromHistory(id) {
  const e = loadHistory().find(x => x.id === id);
  if (!e) return;
  document.getElementById('print-name').value = e.name;
  applyEntryToSheet(e);
  switchToPane('calc');
  toast(`Loaded "${e.name}"`);
}

function cloneFromHistory(id) {
  const e = loadHistory().find(x => x.id === id);
  if (!e) return;
  document.getElementById('print-name').value = `${e.name} (copy)`;
  applyEntryToSheet(e);
  switchToPane('calc');
  toast('Cloned — adjust and re-archive');
}

function deleteFromHistory(id) {
  const entry = loadHistory().find(x => x.id === id);
  const label = entry && entry.name ? `"${entry.name}"` : 'this entry';
  if (!confirm(`Delete ${label} from the archive? This cannot be undone.`)) return;
  saveHistory(loadHistory().filter(x => x.id !== id));
  renderHistory();
  offerGramsBack(entry);
}

/**
 * B41: what deleting `entry`, or undoing its stamp, could give back, as
 * [{ spool, grams }] with spools from the list passed in. The rows say what the stamp really took (`taken`, for
 * the whole order). Entries from before B41 do not: for them it is grams ×
 * quantity, up to a full spool. A spool whose count was set by hand after the
 * stamp (refilled, weighed or typed, its log says so) is left out, because that
 * count is right. Later prints and grams put back do not make it so. Also left
 * out: a spool that got this entry's grams back already, and one whose log no
 * longer holds the stamp (undone, never saved, or too many lines ago).
 */
function gramsToPutBack(entry, spools) {
  const stampedAt = new Date(entry?.date).getTime();
  const qty = clampQuantity(entry?.quantity);
  const parts = [];
  for (const f of entry?.filaments || []) {
    const spool = f?.spoolId ? spools.find(s => s.id === f.spoolId) : null;
    if (!spool) continue;
    const log = spool.refillHistory || [];
    const logged = op => log.some(r => r?.op === op && r.entry === entry.id);
    if (logged('return')) continue;
    if (f.taken != null ? !logged('print') : log.length >= SPOOL_LOG_MAX && !(new Date(log[0]?.date).getTime() <= stampedAt)) continue;
    if (log.some(r => r?.op !== 'print' && r?.op !== 'return' && new Date(r?.date).getTime() > stampedAt)) continue;
    let part = parts.find(p => p.spool === spool);
    if (!part) parts.push(part = { spool, grams: 0 });
    if (f.taken != null) {
      part.grams += Math.max(0, num(f.taken));
    } else {
      const full = num(spool.spoolGrams);
      const room = full > 0 ? Math.max(0, full - num(spool.remainingGrams) - part.grams) : Infinity;
      part.grams += Math.min(room, Math.max(0, num(f.grams)) * qty);
    }
  }
  return parts.map(p => ({ spool: p.spool, grams: +p.grams.toFixed(2) })).filter(p => p.grams > 0);
}

// "200 g was taken from Black PLA, 50 g from Red PLA"; a long list becomes one sum.
function gramsPhrase(parts, verb, prep) {
  const g = n => `${+n.toFixed(1)} g`;
  if (parts.length > 3) return `${g(parts.reduce((s, p) => s + p.grams, 0))} ${verb} ${prep} ${parts.length} spools`;
  return parts.map((p, i) => `${g(p.grams)} ${i ? '' : verb + ' '}${prep} ${p.spool.name}`).join(', ');
}

// Adds the parts from gramsToPutBack to the counts as they are now, with a line in
// each log. An undo right after the stamp takes the line of the stamp out instead.
function putGramsBack(entry, parts, isUndo = false) {
  for (const { spool, grams } of parts) {
    spool.remainingGrams = +(num(spool.remainingGrams) + grams).toFixed(2);
    const last = spool.refillHistory?.at(-1);
    if (isUndo && last?.op === 'print' && last.entry === entry.id) spool.refillHistory = spool.refillHistory.slice(0, -1);
    else logSpoolChange(spool, { op: 'return', entry: entry.id, grams, afterGrams: spool.remainingGrams, note: String(entry.name ?? '').slice(0, 80) });
  }
}

// Asks, never puts grams back on its own: a job that was printed really used them.
function offerGramsBack(entry) {
  const taken = gramsToPutBack(entry, loadSpools());
  if (!taken.length) return;
  toastWithUndo(`Deleted. ${gramsPhrase(taken, 'was taken', 'from')}`, () => {
    const spools = loadSpools();
    const back = gramsToPutBack(entry, spools);
    if (!back.length) { toast('Nothing put back: that spool was changed in the meantime'); return; }
    putGramsBack(entry, back);
    try {
      saveSpools(spools);
    } catch {
      toast(`Browser storage is full, so nothing was put back. Remove photos or old archive entries, then correct the count by hand: ${back.map(p => gramsPhrase([p], 'more', 'on')).join(', ')}`, true);
      return;
    }
    renderFilaments();
    if (activePane() === 'spools') renderSpools();
    recalc();
    logActivity(`put ${gramsPhrase(back, 'back', 'on')}`);
    toast(gramsPhrase(back, 'back', 'on'));
  }, 8000, 'Put it back');
}

export function initArchive() {
  lastStampAt = 0;
  document.getElementById('save-quote').addEventListener('click', stampAndArchive);
  document.getElementById('reset-quote').addEventListener('click', () => {
    document.getElementById('print-name').value = '';
    document.getElementById('time-h').value = '';
    document.getElementById('time-m').value = '';
    document.getElementById('addon-labor').value = '';
    document.getElementById('addon-packaging').value = '';
    document.getElementById('addon-shipping').value = '';
    const notesEl = document.getElementById('print-notes');
    if (notesEl) notesEl.value = '';
    const targetEl = document.getElementById('print-target-price');
    if (targetEl) targetEl.value = '';
    addons.laborMinutes  = '';
    addons.packagingCost = '';
    addons.shippingCost  = '';
    addons.notes     = '';
    addons.sellPrice = '';
    addons.rush = false;
    const rushEl = document.getElementById('rush-job');
    if (rushEl) rushEl.value = '';
    addons.customerName    = '';
    addons.customerContact = '';
    addons.quantity = 1;
    document.getElementById('quantity').value = 1;
    document.getElementById('customer-name').value = '';
    document.getElementById('customer-contact').value = '';
    addons.photos    = [];
    addons.bom = [];
    setFilaments([newFilament()]);
    renderFilaments();
    document.dispatchEvent(new CustomEvent('bom:render'));
    document.dispatchEvent(new CustomEvent('photo:render'));
    clearEditingMode();
    recalc();
  });
  document.getElementById('clear-history').addEventListener('click', () => {
    if (!confirm('Clear all archived estimates? This cannot be undone.')) return;
    saveHistory([]);
    renderHistory();
    toast('Archive cleared');
  });
  document.getElementById('export-csv').addEventListener('click', exportArchiveCsv);

  // Archive filter inputs (only used when count >= FILTER_THRESHOLD).
  document.getElementById('archive-search')?.addEventListener('input', e => {
    filter.search = e.target.value;
    renderHistory();
  });
  document.getElementById('archive-month')?.addEventListener('change', e => {
    filter.month = e.target.value;
    renderHistory();
  });
  document.getElementById('archive-status')?.addEventListener('change', e => {
    filter.status = e.target.value;
    renderHistory();
  });
  document.getElementById('archive-customer')?.addEventListener('change', e => {
    filter.customer = e.target.value;
    renderHistory();
  });
  document.getElementById('archive-sort')?.addEventListener('change', e => {
    filter.sort = e.target.value;
    renderHistory();
  });
}

async function stampAndArchive() {
  const nowMs = Date.now();
  if (nowMs - lastStampAt < STAMP_DEBOUNCE_MS) return;
  lastStampAt = nowMs;
  const btn = document.getElementById('save-quote');
  btn.disabled = true;
  btn.classList.add('busy');
  try {
    const result = recalc();
    // B7: the same sheet inputs, for the quantity, unit price and break table.
    const inputs = sheetInputs();
    const order = computeCost(inputs);
    if (result.total <= 0) {
      toast(`Nothing to stamp yet: the price is ${fmt(0)}. Add print time, filament grams and ${getCurrencySymbol()}/kg, or set rates in 05 Defaults.`, true);
      return;
    }
    const printer = getActivePrinter();
    // Pre-stamp guard: warn if no printer is selected — electricity AND time
    // are silently $0 in that case, which can lead to under-quoting.
    if (!printer) {
      const ok = confirm(
        'No printer selected.\n\n' +
        `Without a printer, electricity and machine time are ${fmt(0)} in this quote. ` +
        'Stamp anyway?'
      );
      if (!ok) return;
    }
    const name = document.getElementById('print-name').value.trim() || 'Untitled print';
    const totalGrams = filaments.reduce((s, f) => s + Math.max(0, num(f.grams)), 0);
    const existing = loadHistory();
    const id = Math.max(Date.now(), lastEntryId + 1, ...existing.map(x => Number(x.id) || 0).map(n => n + 1));
    lastEntryId = id;

    // What each linked spool loses, worked out before the entry is saved so its
    // rows can say it (B41): `taken` is what the whole order really took, and a
    // short spool gives only what it has. `touched` keeps the before-values for the log.
    const spools = loadSpools();
    const touched = []; // [{id, before}]
    let deductedTotal = 0;
    const newlyLow = [];
    const shortages = spoolShortfalls(spools); // before deducting; never blocks
    const rows = filaments.map(f => {
      const { taken: _loaded, ...row } = f; // a loaded entry's figure is not this one's
      if (!f.spoolId) return row;
      const spool = spools.find(s => s.id === f.spoolId);
      if (!spool) return { ...row, taken: 0 };
      // B7: the order prints every unit, so deduct grams × quantity.
      const used = Math.max(0, num(f.grams)) * order.quantity;
      const had = spool.remainingGrams;
      if (!touched.some(t => t.id === spool.id)) touched.push({ id: spool.id, before: had });
      spool.remainingGrams = Math.max(0, +(had - used).toFixed(2));
      deductedTotal += used;
      if (had >= LOW_STOCK_THRESHOLD && spool.remainingGrams < LOW_STOCK_THRESHOLD) newlyLow.push(spool.name);
      return { ...row, taken: +Math.max(0, num(had) - num(spool.remainingGrams)).toFixed(2) };
    });
    // B50: one line per spool in its log, with what the count really lost.
    for (const t of touched) {
      const spool = spools.find(s => s.id === t.id);
      const lost = +(num(t.before) - num(spool.remainingGrams)).toFixed(2);
      if (lost > 0) logSpoolChange(spool, { op: 'print', grams: -lost, afterGrams: spool.remainingGrams, note: name.slice(0, 80), entry: id });
    }

    const entry = {
      id,
      name,
      date: new Date().toISOString(),
      hours: result.hours,
      grams: totalGrams,
      printerId: printer?.id || null,
      printerName: printer?.name || null,
      filaments: rows,
      addons: {
        laborMinutes:  num(addons.laborMinutes),
        packagingCost: num(addons.packagingCost),
        shippingCost:  num(addons.shippingCost),
        notes:     addons.notes     || '',
        sellPrice: addons.sellPrice || '',
        ...(addons.rush ? { rush: true } : {}),
        photos:    Array.isArray(addons.photos) ? addons.photos.slice() : [],
        bom: (addons.bom || []).map(b => ({
          name: b.name || '',
          qty: num(b.qty),
          unitCost: num(b.unitCost),
        })),
      },
      breakdown: {
        filament: result.filamentCost,
        electricity: result.electricity,
        time: result.timeCost,
        overhead: result.overheadCost || 0,
        labor: result.laborCost || 0,
        packaging: result.packagingCost || 0,
        bom: result.bomCost || 0,
        shipping: result.shippingCost || 0,
        subtotal: result.subtotal,
        failure: result.failureAmt,
        margin: result.marginAmt,
        rush: result.rushAmt || 0,
        rounding: result.roundAmt || 0,
        total: result.total,
        vat: result.vatAmt || 0,
        gross: result.gross,
        fees: result.feeAmt || 0,
        net: result.net,
        unitGross: order.unitGross,
        breaks: quantityBreaks(inputs),
      },
      settingsSnapshot: { ...settings },
      vatPct: result.vatPct || 0,
      currencySymbol: getCurrencySymbol(),
    };
    // B5: the customer goes on the printed quote; stored only when given.
    const customerName = String(addons.customerName || '').trim().slice(0, 200);
    const customerContact = String(addons.customerContact || '').trim().slice(0, 500);
    if (customerName) entry.customerName = customerName;
    if (customerContact) entry.customerContact = customerContact;
    // B7: quantity only when more than one unit was priced.
    if (order.quantity > 1) entry.quantity = order.quantity;

    if (isInCloudMode()) {
      const bytes = new Blob([JSON.stringify(entry)]).size;
      if (bytes > 950 * 1024 || entry.addons.photos.length > 24) {
        toast('This quote is too large to sync (1 MB cloud limit). Remove some photos before stamping.', true);
        return;
      }
    }

    const h = loadHistory();
    h.unshift(entry);
    // Only a quote that was saved takes the grams, and only one that took them is saved.
    try {
      if (deductedTotal > 0) saveHistoryAndSpools(h, spools);
      else saveHistory(h);
    } catch (err) {
      toast('Storage is full, so the quote was not saved. Remove photos or old archive entries and try again.', true);
      return;
    }
    if (deductedTotal > 0) renderFilaments();

    // Undo: removes the new archive entry and gives back what it took, on top of the
    // counts as they are by then. A spool counted by hand since keeps its count.
    const undo = () => {
      const cur = loadSpools();
      const back = gramsToPutBack(entry, cur);
      const took = new Set(rows.filter(r => r.taken > 0).map(r => r.spoolId));
      const kept = cur.filter(s => took.has(s.id) && !back.some(p => p.spool === s)).map(s => s.name);
      putGramsBack(entry, back, true);
      try {
        saveHistoryAndSpools(loadHistory().filter(x => x.id !== entry.id), cur);
      } catch {
        toast('Browser storage is full, so the stamp was not undone. Remove photos or old archive entries, then delete this one in the archive.', true);
        return;
      }
      renderFilaments();
      if (activePane() === 'spools') renderSpools();
      if (activePane() === 'history') renderHistory();
      if (activePane() === 'printers') renderPrinters(); // the service line counts archive hours
      recalc();
      logActivity(`undid archive of "${name}"`);
      toast('Stamp undone' + (kept.length ? `. Counted by hand since, so left as is: ${kept.join(', ')}` : ''));
    };

    // One undo toast; any low-stock warning rides along in its message.
    toastWithUndo(
      `Stamped & archived · ${fmt(result.total)}` +
        (newlyLow.length ? ` · Low stock: ${newlyLow.join(', ')}` : '') +
        (shortages.length ? ` · Short on stock: ${shortages.map(x => `${x.spool.name} by ${+x.short.toFixed(1)} g`).join(', ')}` : ''),
      undo, 8000);
    logActivity(`archived "${name}" — ${fmt(result.total)}`);
    markOnboardingComplete(); // user has shipped a real estimate; dismiss welcome
    // Stamping a product-derived estimate is a "use", not a template change.
    // Exit edit mode so subsequent edits don't accidentally hit Update product.
    clearEditingMode();
  } finally {
    btn.disabled = false;
    btn.classList.remove('busy');
  }
}

function localYm(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function localYmd(d) {
  return localYm(d) + '-' + String(d.getDate()).padStart(2, '0');
}

export function exportArchiveCsv() {
  const all = loadHistory();
  if (!all.length) { toast('Archive is empty', true); return; }
  // CSV exports whatever the user is currently looking at (filter applied).
  const h = applyFilter(all);
  if (!h.length) { toast('No entries match the current filter', true); return; }
  const rows = h.map(e => ({
    date: localYmd(new Date(e.date)),
    name: e.name,
    customer: e.customerName || '',
    customer_contact: e.customerContact || '',
    notes: e.addons?.notes || '',
    printer: e.printerName || '',
    hours: num(e.hours).toFixed(3),
    grams: num(e.grams).toFixed(2),
    filaments: (e.filaments || []).map(f => `${f.name}:${num(f.grams).toFixed(1)}g`).join('; '),
    filament_cost: num(e.breakdown?.filament).toFixed(2),
    electricity_cost: num(e.breakdown?.electricity).toFixed(2),
    machine_time: num(e.breakdown?.time).toFixed(2),
    labor: num(e.breakdown?.labor).toFixed(2),
    packaging: num(e.breakdown?.packaging).toFixed(2),
    bom_cost: num(e.breakdown?.bom).toFixed(2),
    bom_items: (e.addons?.bom || []).map(b => `${b.name}:${num(b.qty).toFixed(0)}@${num(b.unitCost).toFixed(2)}`).join('; '),
    shipping: num(e.breakdown?.shipping).toFixed(2),
    subtotal: num(e.breakdown?.subtotal).toFixed(2),
    failure_markup: num(e.breakdown?.failure).toFixed(2),
    margin: num(e.breakdown?.margin).toFixed(2),
    total: num(e.breakdown?.total).toFixed(2),
    vat_pct: num(e.vatPct).toFixed(2),
    vat: num(e.breakdown?.vat).toFixed(2),
    total_incl_vat: num(e.breakdown?.gross != null ? e.breakdown.gross : e.breakdown?.total).toFixed(2),
    currency: e.currencySymbol ? cleanSymbol(e.currencySymbol) : '$',
    target_price: num(e.addons?.sellPrice).toFixed(2),
    marketplace_fees: num(e.breakdown?.fees).toFixed(2),
    net: num(e.breakdown?.net != null ? e.breakdown.net : e.breakdown?.total).toFixed(2),
    quantity: clampQuantity(e.quantity),
    status: entryStatus(e),
    rush: num(e.breakdown?.rush).toFixed(2),
    rounding: num(e.breakdown?.rounding).toFixed(2),
    overhead: num(e.breakdown?.overhead).toFixed(2),
    // B53: hours and grams above are for one unit; these are for the order.
    order_hours: (num(e.hours) * clampQuantity(e.quantity)).toFixed(3),
    order_grams: (num(e.grams) * clampQuantity(e.quantity)).toFixed(2),
  }));
  const cols = ['date','name','notes','printer','hours','grams','filaments',
    'filament_cost','electricity_cost','machine_time','labor','packaging','bom_cost','bom_items','shipping',
    'subtotal','failure_markup','margin','total','vat_pct','vat','total_incl_vat','currency',
    'target_price','marketplace_fees','net','customer','customer_contact','quantity','status','rush','rounding','overhead',
    'order_hours','order_grams'];
  const csv = toCsv(rows, cols);
  const filename = `printpricer-archive-${localYmd(new Date())}.csv`;
  downloadFile(filename, csv, 'text/csv;charset=utf-8');
  const ofMsg = rows.length === all.length ? '' : ` of ${all.length}`;
  toast(`Exported ${rows.length}${ofMsg} rows to ${filename}`);
}

export function printQuote(id) {
  const e = loadHistory().find(x => x.id === id);
  if (!e) return;

  // Customer-facing quote — show only the price, filament list, and delivery
  // total. Breakdown line items are kept simple so the recipient sees a
  // clean quote, not your internal margin math. The settings snapshot on
  // the entry is read from when available; fall back to current settings
  // (this matters when looking at an old archive after editing biz info).
  const payload = quotePayload(e, { customer: true });

  openPrintSheet(printShell({ title: `Quote · ${payload.name}`, css: `
  h1 { font-size: 26px; letter-spacing: 1px; margin-bottom: 4px; }
  .sub { color: #6a7585; font-size: 13px; letter-spacing: 0.5px; text-transform: uppercase; margin-bottom: 24px; }
  table { margin: 18px 0; }
  th, td { padding: 8px 10px; border-bottom: 1px solid #d4cdb8; text-align: left; }
  th { font-size: 11px; letter-spacing: 1.4px; text-transform: uppercase; color: #6a7585; }
  .totals { margin-top: 16px; font-variant-numeric: tabular-nums; }
  .totals tr td:last-child { text-align: right; }
  .total-row { font-size: 20px; font-weight: 700; border-top: 2px solid #16202d; }
  .meta { font-size: 12px; color: #6a7585; margin-top: 32px; }
  .quote-label { font-size: 11px; letter-spacing: 1.4px; text-transform: uppercase; color: #6a7585; margin-bottom: 4px; }
  .quote-to { margin: 0 0 18px; line-height: 1.5; }
  .quote-to-name { font-weight: 700; }
  .quote-terms { margin-top: 24px; font-size: 13px; line-height: 1.5; }
  @media print { body { margin: 12mm; } }
`, body: quoteBodyHtml(payload) }));
}
