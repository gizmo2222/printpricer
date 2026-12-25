// Spools layer: filament inventory CRUD with a log of every change of a count.
//
// The log is the spool's `refillHistory` array (the name the rules know), written
// by logSpoolChange in utils.js: { date, op, grams, afterGrams } and an optional
// note. `op` is refill, weigh (with the empty weight as `tare`), edit (typed),
// print (a stamp, with the archive entry's id as `entry`) or return (put back).

import { settings, MATERIALS, LOW_STOCK_THRESHOLD } from './state.js?v=81';
import { loadSpools, saveSpools, loadHistory } from './storage.js?v=81';
import { escapeHtml, num, safeColor, fmt, getCurrencySymbol, logSpoolChange } from './utils.js?v=81';
import { toast, toastWithUndo, friendlyError } from './ui.js?v=81';
import { renderFilaments } from './filaments.js?v=81';
import { logActivity } from './firebase.js?v=81';

/** Clamp raw spool form strings to non-negative numbers. */
export function normalizeSpoolInput(f) {
  return {
    costPerKg: Math.max(0, num(f.costPerKg)),
    spoolGrams: Math.max(0, num(f.spoolGrams)) || 1000,
    remainingGrams: Math.max(0, num(f.remainingGrams)),
  };
}

// ---- B50 weighing a spool, and the log of its count ----
const WEIGH_HELP = 'Optional. Type what the scale shows and what the empty spool weighs, and Remaining is filled in.';

/**
 * What a scale reading leaves on the spool. `scale` and `tare` are the two fields
 * as typed, `full` is the filament of a full spool, `counted` the count so far
 * (null for a new spool). `left` is null while there is no usable reading, `error`
 * means it must not be saved, `over` that it is more than a full spool holds.
 */
export function weighSpool({ scale, tare, full = 0, counted = null }) {
  const read = v => (String(v ?? '').trim() === '' ? null : Number(v));
  const g = n => `${+n.toFixed(1)} g`;
  const refuse = text => ({ left: null, error: true, text });
  const gross = read(scale);
  const empty = read(tare);
  if (gross === null) return { left: null, text: WEIGH_HELP };
  if (Number.isNaN(gross) || Number.isNaN(empty)) return refuse('Type both weights as plain numbers, like 612.5.');
  if (empty === null || empty < 0) return refuse('Type what the empty spool weighs too.');
  if (gross < empty) return refuse('The scale shows less than the empty spool weighs. Check both numbers.');
  const left = +(gross - empty).toFixed(2);
  const note = `scale ${g(gross)}, empty ${g(empty)}`;
  if (full > 0 && left > full) {
    return { left, tare: empty, note, over: true, text: `${g(left)} left is more than a full spool holds (${g(full)}). Check the numbers.` };
  }
  const change = counted === null ? null : +(left - counted).toFixed(1);
  const versus = change === null ? '' : change === 0 ? ', the same as the count' : `, ${g(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than the count`;
  return { left, tare: empty, note, text: `${g(left)} left${versus}.` };
}

const SPOOL_LOG_WORDS = { refill: 'Refill', weigh: 'Weighed', edit: 'Typed', print: 'Print', return: 'Put back' };

// One line of the log as HTML. The lines are group data, so nothing in them is trusted.
function spoolLogLine(h) {
  const word = Object.hasOwn(SPOOL_LOG_WORDS, h?.op) ? SPOOL_LOG_WORDS[h.op] : 'Change';
  const grams = +num(h?.grams).toFixed(1);
  return `<div>${new Date(h?.date).toLocaleDateString()} · ${word} · ${grams > 0 ? '+' : ''}${grams.toFixed(1)}g · → ${num(h?.afterGrams).toFixed(1)}g${h?.note ? ' · ' + escapeHtml(h.note) : ''}</div>`;
}

// ---- B22 spool details: location, vendor, purchase and dried dates ----
export const SPOOL_DETAIL_KEYS = ['location', 'vendor', 'purchasedAt', 'driedAt'];
const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Clean the optional detail fields as firestore.rules wants them: text up to 100, dates YYYY-MM-DD or ''. */
export function normalizeSpoolDetails(f = {}) {
  const text = v => String(v ?? '').trim().slice(0, 100);
  const day = v => (YMD.test(String(v ?? '').trim()) ? String(v).trim() : '');
  return { location: text(f.location), vendor: text(f.vendor), purchasedAt: day(f.purchasedAt), driedAt: day(f.driedAt) };
}

/** Value of the filament left on a spool: remaining kg times cost per kg. */
export function spoolValue(s) {
  return Math.max(0, num(s?.remainingGrams)) / 1000 * Math.max(0, num(s?.costPerKg));
}

/** Total value of the filament on hand. */
export function stockValue(spools) {
  return (spools || []).reduce((t, s) => t + spoolValue(s), 0);
}

/** Whole days from a YYYY-MM-DD date to `now` (local), or null. */
export function daysSince(ymd, now = new Date()) {
  if (!YMD.test(String(ymd || ''))) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const then = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - then) / 86400000);
}

function agoText(days) {
  if (days == null) return '';
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

/** One line of the details a card shows: vendor, location, dried. */
export function spoolDetailText(s, now = new Date()) {
  const bits = [];
  if (s?.vendor) bits.push(s.vendor);
  if (s?.location) bits.push(`at ${s.location}`);
  const dried = daysSince(s?.driedAt, now);
  if (dried != null && dried >= 0) bits.push(`dried ${agoText(dried)}`);
  return bits.join(' · ');
}

// ---- CSV import ----
export const MAX_CSV_BYTES = 1024 * 1024;
export const MAX_CSV_ROWS = 1000;

/** RFC-4180 parser: quoted fields, doubled quotes, CRLF or LF, BOM stripped. Returns an array of rows. */
export function parseCsv(text) {
  const src = String(text).replace(/^﻿/, '');
  const rows = [];
  let row = [], field = '', quoted = false;
  const endRow = () => { row.push(field); field = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && src[i + 1] === '\n') i++; endRow(); }
    else field += c;
  }
  if (field !== '' || row.length) endRow();
  return rows;
}

// Header aliases, matched after lower-casing, dropping a unit such as [g] and turning _ and . into spaces.
// A column in kg, mg, lb, oz or % keeps its unit and so stays unknown: its numbers are not grams.
const CSV_ALIASES = {
  name: ['name', 'spool', 'filament', 'filament name', 'spool name'],
  material: ['material', 'type', 'filament material'],
  color: ['color', 'colour', 'color hex', 'colour hex', 'hex', 'filament color hex', 'color code'],
  costPerKg: ['cost/kg', 'cost per kg', 'price', 'price per kg', 'cost', 'filament price'],
  remainingGrams: ['remaining', 'remaining weight', 'grams', 'weight', 'remaining grams'],
  usedGrams: ['used weight', 'used grams'],
  spoolGrams: ['spool weight', 'initial weight', 'spool grams', 'net weight', 'filament weight'],
  vendor: ['vendor', 'brand', 'manufacturer', 'vendor name', 'filament vendor name'],
  location: ['location', 'storage', 'storage location'],
};

// The spool exports of Spoolman and of OctoPrint's SpoolManager, known by headers that only they write (names taken
// from their export code). A price there buys a full spool, so each price lists the weights it can belong to, best
// first. Their "spool weight" is the empty spool and is never read as filament.
const SPOOL_EXPORTS = [
  {
    marks: ['filament.name', 'used_weight'],
    full: ['initial_weight', 'filament.weight'],
    prices: { price: ['initial_weight', 'filament.weight'], 'filament.price': ['filament.weight', 'initial_weight'] },
  },
  {
    marks: ['spool name', 'total weight [g]'],
    full: ['total weight [g]'],
    prices: { cost: ['total weight [g]'] },
  },
];

function headerKey(h) {
  return String(h).toLowerCase().replace(/\[(?!\s*(?:kg|mg|lbs?|oz|%)\s*\])[^\]]*\]\s*$/, '').replace(/[_.]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function csvNumber(v) {
  if (/^\s*[\d.]+e[-+]?\d+\s*$/i.test(v ?? '')) return String(v).trim(); // 5.7e-14, as Python writes a rounding rest
  let t = String(v ?? '').replace(/[^0-9.,]/g, '');
  t = t.includes(',') && !t.includes('.') ? t.replace(',', '.') : t.replace(/,/g, '');
  return t;
}

/** Grams on a full spool and cost per kg ('' = no price given) from one row of such an export. */
function exportFigures(kind, head, row) {
  const cell = h => csvNumber(row[head.indexOf(h)]);
  const grams = names => names.map(h => num(cell(h))).find(g => g > 0);
  const price = Object.keys(kind.prices).find(h => cell(h) !== '');
  return {
    spoolGrams: grams(kind.full),
    costPerKg: price ? (num(cell(price)) / (grams(kind.prices[price]) || 1000) * 1000).toFixed(2) : '',
  };
}

/** SpoolManager quotes every cell but does not double a quote inside one: 2.85" would shift the rest of the file. */
function spoolManagerRows(text) {
  const src = String(text).replace(/^\uFEFF/, '');
  if (!/^"spool name","/i.test(src)) return null;
  // A row ends at quote, line break, quote. A line break inside a note does not end it.
  const rows = src.replace(/^"|"\s*$/g, '').split(/"(?:\r?\n)+"/).map(row => row.split('","'));
  return rows.every(r => r.length === rows[0].length) ? rows : null;
}

/**
 * Turn CSV text into spool objects (existing fields only). Returns { spools, skipped }.
 * Rows without a name are skipped. Throws when there is no name column or too many rows.
 */
export function parseSpoolCsv(text, now = Date.now()) {
  const rows = spoolManagerRows(text) || parseCsv(text);
  if (!rows.length) throw new Error('This CSV file is empty.');
  const cols = {};
  rows[0].forEach((h, i) => {
    const k = headerKey(h);
    for (const [field, names] of Object.entries(CSV_ALIASES)) if (!(field in cols) && names.includes(k)) cols[field] = i;
  });
  if (!('name' in cols)) throw new Error('No name column found. The first row needs a header such as name, material, color, cost/kg, remaining.');
  if (rows.length - 1 > MAX_CSV_ROWS) throw new Error(`This file has more than ${MAX_CSV_ROWS} rows.`);
  const head = rows[0].map(h => String(h).trim().toLowerCase());
  const kind = SPOOL_EXPORTS.find(k => k.marks.every(h => head.includes(h)));
  const get = (r, f) => {
    const v = f in cols ? String(r[cols[f]] ?? '').trim() : '';
    return kind && v === '-' ? '' : v; // SpoolManager writes - for a missing value
  };
  const spools = [];
  let skipped = 0;
  for (const r of rows.slice(1)) {
    const name = get(r, 'name').slice(0, 200); // firestore.rules caps spool names at 200
    if (!name) { skipped++; continue; }
    const mat = get(r, 'material').toLowerCase();
    const material = MATERIALS.find(m => m.toLowerCase() === mat) || 'Other';
    let hex = get(r, 'color');
    if (/^[0-9a-f]{3,8}$/i.test(hex)) hex = '#' + hex;
    const full = kind ? exportFigures(kind, head, r)
      : { spoolGrams: csvNumber(get(r, 'spoolGrams')), costPerKg: csvNumber(get(r, 'costPerKg')) };
    const norm = normalizeSpoolInput({
      costPerKg: full.costPerKg || settings.filamentCost || '25',
      spoolGrams: full.spoolGrams,
      remainingGrams: '0',
    });
    const remaining = csvNumber(get(r, 'remainingGrams')), used = csvNumber(get(r, 'usedGrams'));
    const det = normalizeSpoolDetails({ vendor: get(r, 'vendor'), location: get(r, 'location') });
    spools.push({
      id: now + spools.length,
      name, material,
      color: safeColor(hex, '#222222'),
      costPerKg: norm.costPerKg,
      spoolGrams: norm.spoolGrams,
      remainingGrams: remaining !== '' ? Math.max(0, num(remaining))
        : used !== '' ? Math.max(0, +(norm.spoolGrams - num(used)).toFixed(2)) : norm.spoolGrams,
      notes: '',
      ...(det.vendor && { vendor: det.vendor }),
      ...(det.location && { location: det.location }),
      refillHistory: [],
    });
  }
  return { spools, skipped };
}

/** Read a CSV file, confirm the counts, append the spools, offer undo. Exported for tests. */
export async function importSpoolsFromFile(file) {
  try {
    if (file.size > MAX_CSV_BYTES) throw new Error('This file is too large to be a spool list.');
    const { spools, skipped } = parseSpoolCsv(await file.text());
    if (!spools.length) throw new Error('No spools found: every row was missing a name.');
    const skipText = skipped ? `, ${skipped} row${skipped === 1 ? '' : 's'} skipped` : '';
    if (!confirm(`Import ${spools.length} spool${spools.length === 1 ? '' : 's'}${skipText}?`)) return;
    saveSpools([...loadSpools(), ...spools]);
    renderSpools();
    renderFilaments();
    logActivity(`imported ${spools.length} spools from CSV`);
    toastWithUndo(`Imported ${spools.length} spool${spools.length === 1 ? '' : 's'}`, () => {
      // Out of the list as it is by now: the others may have changed since.
      const imported = new Set(spools.map(s => s.id));
      saveSpools(loadSpools().filter(s => !imported.has(s.id)));
      renderSpools();
      renderFilaments();
      toast('Import undone');
    });
  } catch (err) {
    toast(friendlyError(err, 'Could not import this CSV.'), true);
  }
}

let editingSpoolId = null;
let isAddingSpool = false;
let formKey = null;

export function getEditingSpoolId() { return editingSpoolId; }

export function renderSpools() {
  const container = document.getElementById('spools-grid');
  const count = document.getElementById('spool-count');
  const formContainer = document.getElementById('spool-form-container');
  if (!container) return;
  const spools = loadSpools();

  const total = spools.length;
  const lowCount = spools.filter(s => s.remainingGrams < LOW_STOCK_THRESHOLD).length;
  const value = stockValue(spools);
  count.innerHTML = total === 0
    ? 'No spools tracked yet'
    : `<strong>${total}</strong> spool${total !== 1 ? 's' : ''} on hand` +
      (value > 0 ? ` · <span class="stock-value">${escapeHtml(fmt(value))} in stock</span>` : '') +
      (lowCount ? ` · <span style="color:var(--rust)">${lowCount} low</span>` : '');

  const callout = document.getElementById('block-detail-spools');
  if (callout) {
    if (total > 0) {
      callout.classList.add('active-info');
      const totalGrams = spools.reduce((s, sp) => s + (+sp.remainingGrams || 0), 0);
      callout.innerHTML = `${total} · ${(totalGrams / 1000).toFixed(2)} KG${lowCount ? ` · ${lowCount} LOW` : ''}<span class="id">A</span>`;
    } else {
      callout.classList.remove('active-info');
      callout.innerHTML = `Filament library<span class="id">A</span>`;
    }
  }

  // A record deleted (here or remotely) while being edited leaves no form to show.
  if (editingSpoolId !== null && !spools.some(s => String(s.id) === String(editingSpoolId))) editingSpoolId = null;
  // Keep the open form (and what the user typed) across re-renders.
  const key = isAddingSpool ? 'add' : (editingSpoolId === null ? null : String(editingSpoolId));
  if (key === null || key !== formKey || !formContainer.firstChild) {
    formContainer.innerHTML = '';
    formKey = null;
    if (key !== null) {
      const editing = editingSpoolId !== null ? spools.find(s => String(s.id) === String(editingSpoolId)) : null;
      formContainer.appendChild(buildSpoolForm(editing));
      formKey = key;
    }
  }

  container.innerHTML = '';
  if (spools.length === 0 && !isAddingSpool && editingSpoolId === null) {
    container.innerHTML = '<div class="empty"><strong>Empty inventory</strong>Add a spool to start tracking what you have on hand. Estimated prints will deduct from these spools when archived.</div>';
    return;
  }

  spools.forEach(s => {
    const pct = s.spoolGrams > 0 ? Math.max(0, Math.min(100, (s.remainingGrams / s.spoolGrams) * 100)) : 0;
    const isLow = s.remainingGrams < LOW_STOCK_THRESHOLD;
    const isEditing = editingSpoolId !== null && String(s.id) === String(editingSpoolId);
    const forecast = forecastSpoolDays(s);
    const item = document.createElement('div');
    item.className = 'spool-item' + (isEditing ? ' editing' : '');
    item.innerHTML = `
      <div class="spool-swatch" style="background: ${safeColor(s.color, '#e7decd')}"></div>
      <div class="spool-info">
        <div class="spool-name"></div>
        <div class="spool-meta">
          <span class="material-badge"></span>
          <span class="spool-meta-grams"></span>
          <span class="spool-meta-notes"></span>
        </div>
        <div class="spool-details"></div>
        <div class="spool-stock">
          <div class="stock-bar ${isLow ? 'low' : ''}"><div class="fill" style="width: ${pct.toFixed(1)}%"></div></div>
          <div class="stock-amount">
            <strong style="color:var(--ink);font-weight:600">${num(s.remainingGrams)}g</strong>
            <span>remaining${s.remainingGrams < s.spoolGrams ? ` of ${num(s.spoolGrams)}g` : ''}</span>
            ${isLow ? '<span class="low-tag">· low</span>' : ''}
            ${forecast ? `<span class="forecast">${forecast}</span>` : ''}
          </div>
        </div>
      </div>
      <div class="spool-actions">
        <div class="spool-cost">${fmt((+s.costPerKg))}<span class="unit">/ kg</span></div>
        ${spoolValue(s) > 0 ? `<div class="spool-value">${escapeHtml(fmt(spoolValue(s)))} left</div>` : ''}
        <div class="actions-row">
          <button class="link-btn" data-edit="${escapeHtml(String(s.id))}">Edit</button>
          <button class="link-btn danger" data-del-spool="${escapeHtml(String(s.id))}">Delete</button>
        </div>
      </div>
    `;
    item.querySelector('.spool-name').textContent = s.name;
    item.querySelector('.material-badge').textContent = s.material || 'Other';
    item.querySelector('.spool-meta-grams').textContent = `${s.spoolGrams}g spool`;
    if (s.notes) item.querySelector('.spool-meta-notes').textContent = `· ${s.notes}`;
    item.querySelector('.spool-details').textContent = spoolDetailText(s);
    container.appendChild(item);
  });

  container.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', e => {
      const hit = loadSpools().find(s => String(s.id) === String(e.target.dataset.edit));
      editingSpoolId = hit ? hit.id : e.target.dataset.edit;
      isAddingSpool = false;
      renderSpools();
    });
  });
  container.querySelectorAll('[data-del-spool]').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.dataset.delSpool;
      const sp = loadSpools().find(s => String(s.id) === String(id));
      if (!confirm(`Delete spool "${sp?.name || ''}"?`)) return;
      if (String(editingSpoolId) === String(id)) editingSpoolId = null;
      saveSpools(loadSpools().filter(s => String(s.id) !== String(id)));
      renderSpools();
      renderFilaments();
      logActivity(`deleted spool "${sp?.name || ''}"`);
    });
  });
}

// Predict how soon a spool runs out, based on the average grams per day
// from the user's archive over the last 30 days.
const DAY_MS = 86400000;
export function forecastSpoolDays(spool) {
  const history = loadHistory();
  if (!history.length || spool.remainingGrams <= 0) return null;
  const cutoff = Date.now() - 30 * DAY_MS;
  let gramsForThisSpool = 0;
  let earliest = Infinity;
  history.forEach(entry => {
    const ts = entry.id || 0;
    if (ts < cutoff) return;
    earliest = Math.min(earliest, ts);
    const qty = Math.max(1, Math.floor(+entry.quantity) || 1); // B7: grams are per unit
    (entry.filaments || []).forEach(f => {
      if (f.spoolId === spool.id) {
        gramsForThisSpool += (+f.grams || 0) * qty;
      }
    });
  });
  if (gramsForThisSpool < 1) return null;
  const span = Math.max(1, (Date.now() - earliest) / DAY_MS);
  const ratePerDay = gramsForThisSpool / span;
  if (ratePerDay < 0.1) return null;
  const daysLeft = Math.round(spool.remainingGrams / ratePerDay);
  if (daysLeft < 1) return '· runs out today';
  if (daysLeft < 365) return `· ~${daysLeft}d at current use`;
  return null;
}

function buildSpoolForm(editing) {
  const wrap = document.createElement('div');
  wrap.className = 'spool-form' + (editing ? '' : ' adding');
  const s = editing || { name: '', material: 'PLA', color: '#222222', costPerKg: settings.filamentCost || '25', spoolGrams: 1000, remainingGrams: 1000, notes: '' };
  // The form stays open while a stamp or a group member changes the spool.
  const spoolNow = () => loadSpools().find(x => x.id === editing.id) || editing;
  const log = editing?.refillHistory || [];
  const lastTare = log.filter(h => h?.op === 'weigh' && h.tare != null).pop()?.tare;
  wrap.innerHTML = `
    <div class="spool-form-row" style="grid-template-columns: 2fr 1fr 60px;">
      <div class="field">
        <label for="sf-name">Spool name</label>
        <input type="text" id="sf-name" placeholder="Polymaker PLA Pro Black" value="${escapeHtml(s.name)}">
      </div>
      <div class="field">
        <label for="sf-material">Material</label>
        <select class="input" id="sf-material">
          ${MATERIALS.map(m => `<option ${m === s.material ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="sf-color">Color</label>
        <div class="color-input-wrap">
          <input type="color" id="sf-color" value="${safeColor(s.color, '#222222')}">
        </div>
      </div>
    </div>
    <div class="spool-form-row three">
      <div class="field">
        <label for="sf-cost">Cost</label>
        <div class="suffix-wrap">
          <input type="number" id="sf-cost" min="0" step="0.01" value="${escapeHtml(s.costPerKg)}">
          <span class="suffix"><span class="cur">${getCurrencySymbol()}</span> / kg</span>
        </div>
      </div>
      <div class="field">
        <label for="sf-spool-grams">Filament when full</label>
        <div class="suffix-wrap">
          <input type="number" id="sf-spool-grams" min="0" step="1" value="${escapeHtml(s.spoolGrams)}">
          <span class="suffix">g</span>
        </div>
      </div>
      <div class="field">
        <label for="sf-remaining">Remaining</label>
        <div class="suffix-wrap">
          <input type="number" id="sf-remaining" min="0" step="0.1" value="${escapeHtml(s.remainingGrams)}">
          <span class="suffix">g</span>
        </div>
      </div>
    </div>
    <div class="spool-form-row two">
      <div class="field">
        <label for="sf-scale">On the scale</label>
        <div class="suffix-wrap">
          <input type="number" id="sf-scale" min="0" step="0.1" aria-describedby="sf-weigh-note">
          <span class="suffix">g</span>
        </div>
      </div>
      <div class="field">
        <label for="sf-tare">Empty spool</label>
        <div class="suffix-wrap">
          <input type="number" id="sf-tare" min="0" step="0.1" value="${lastTare == null ? '' : Math.max(0, num(lastTare))}" aria-describedby="sf-weigh-note">
          <span class="suffix">g</span>
        </div>
      </div>
    </div>
    <div class="spool-weigh-note" id="sf-weigh-note" role="status"></div>
    <div class="spool-form-row two">
      <div class="field">
        <label for="sf-vendor">Vendor</label>
        <input type="text" id="sf-vendor" maxlength="100" placeholder="optional — e.g. Polymaker" value="${escapeHtml(s.vendor || '')}">
      </div>
      <div class="field">
        <label for="sf-location">Location</label>
        <input type="text" id="sf-location" maxlength="100" placeholder="optional — e.g. dry box A3" value="${escapeHtml(s.location || '')}">
      </div>
    </div>
    <div class="spool-form-row dates">
      <div class="field">
        <label for="sf-purchased">Purchased</label>
        <input type="date" id="sf-purchased" value="${escapeHtml(s.purchasedAt || '')}">
      </div>
      <div class="field">
        <label for="sf-dried">Last dried</label>
        <input type="date" id="sf-dried" value="${escapeHtml(s.driedAt || '')}">
      </div>
    </div>
    <div class="field">
      <label for="sf-notes">Notes</label>
      <input type="text" id="sf-notes" placeholder="optional — e.g. opened 2026-04, dry box A3" value="${escapeHtml(s.notes || '')}">
    </div>
    <div class="btn-row" style="margin-top: 12px;">
      <button class="btn" id="sf-save">${editing ? 'Save changes' : 'Add spool'}</button>
      <button class="btn btn-ghost" id="sf-cancel">Cancel</button>
      ${editing ? `<button class="btn btn-add" id="sf-refill" type="button" style="margin-left:auto">Refill to ${escapeHtml(s.spoolGrams)}g</button>` : ''}
      ${log.length ? `<button class="link-btn" id="sf-history" type="button" aria-expanded="false" aria-controls="sf-history-panel">History</button>` : ''}
    </div>
    <div id="sf-history-panel" class="spool-log-panel" style="display:none">
      <div class="spool-log-title">History</div>
      <div id="sf-history-list" class="spool-log" tabindex="0" role="region" aria-label="History of this spool"></div>
    </div>
  `;

  const spoolGramsInput = wrap.querySelector('#sf-spool-grams');
  const remainingInput  = wrap.querySelector('#sf-remaining');
  const scaleInput = wrap.querySelector('#sf-scale');
  const tareInput  = wrap.querySelector('#sf-tare');
  const weighNote  = wrap.querySelector('#sf-weigh-note');
  const openedWith = remainingInput.value;
  let typedLeft = openedWith; // Remaining without the scale, for when the reading is cleared
  let countSet = false;       // Remaining was typed or refilled in this form, and not emptied again
  // Firefox hands over '' for text that is not a number, which is not the same as blank.
  const typed = field => (field.validity?.badInput ? 'not a number' : field.value);
  const weigh = () => weighSpool({
    scale: typed(scaleInput),
    tare: typed(tareInput),
    full: normalizeSpoolInput({ spoolGrams: spoolGramsInput.value }).spoolGrams,
    counted: editing ? num(spoolNow().remainingGrams) : null,
  });
  // An error waits for the end of the entry: "6" is on its way to "612".
  const showWeighed = done => {
    const w = weigh();
    const early = w.error && !done;
    weighNote.textContent = early ? WEIGH_HELP : w.text;
    weighNote.className = `spool-weigh-note${(w.error && done) || w.over ? ' warn' : ''}`;
    return w;
  };
  // The last thing typed wins: a reading fills Remaining, a count typed there clears the reading.
  const onWeigh = done => { remainingInput.value = showWeighed(done).left ?? typedLeft; };
  const onCount = () => {
    typedLeft = remainingInput.value;
    countSet = typed(remainingInput) !== '';
    scaleInput.value = '';
    showWeighed(true);
  };
  for (const field of [scaleInput, tareInput]) {
    field.addEventListener('input', () => onWeigh(false));
    field.addEventListener('change', () => onWeigh(true));
  }
  remainingInput.addEventListener('input', onCount);
  spoolGramsInput.addEventListener('input', () => {
    if (!editing && !countSet) typedLeft = spoolGramsInput.value; // a new spool starts full
    onWeigh(true);
  });
  showWeighed(true);
  wrap.querySelector('#sf-cancel').addEventListener('click', () => {
    editingSpoolId = null;
    isAddingSpool = false;
    renderSpools();
  });
  if (editing) {
    wrap.querySelector('#sf-refill').addEventListener('click', () => {
      remainingInput.value = spoolGramsInput.value;
      onCount();
    });
    const historyBtn = wrap.querySelector('#sf-history');
    historyBtn?.addEventListener('click', () => {
      const panel = wrap.querySelector('#sf-history-panel');
      const open = panel.style.display === 'none';
      if (open) wrap.querySelector('#sf-history-list').innerHTML = (spoolNow().refillHistory || []).map(spoolLogLine).reverse().join('');
      panel.style.display = open ? '' : 'none';
      historyBtn.setAttribute('aria-expanded', String(open));
    });
  }

  wrap.querySelector('#sf-save').addEventListener('click', () => {
    const name = wrap.querySelector('#sf-name').value.trim();
    if (!name) { toast('Spool name required', true); return; }
    const weighed = weigh();
    if (weighed.error) { toast(weighed.text, true); return; }
    const left = weighed.left ?? typed(remainingInput);
    if (left === '' || isNaN(left)) { toast('Type how much is left on the spool, or 0 if it is empty.', true); return; }
    const norm = normalizeSpoolInput({
      costPerKg: wrap.querySelector('#sf-cost').value,
      spoolGrams: wrap.querySelector('#sf-spool-grams').value,
      remainingGrams: left,
    });
    const data = {
      name,
      material:  wrap.querySelector('#sf-material').value,
      color:     wrap.querySelector('#sf-color').value,
      costPerKg: norm.costPerKg,
      spoolGrams:    norm.spoolGrams,
      remainingGrams: norm.remainingGrams,
      notes:     wrap.querySelector('#sf-notes').value.trim(),
    };
    const det = normalizeSpoolDetails({
      vendor: wrap.querySelector('#sf-vendor').value,
      location: wrap.querySelector('#sf-location').value,
      purchasedAt: wrap.querySelector('#sf-purchased').value,
      driedAt: wrap.querySelector('#sf-dried').value,
    });
    // Blank details are left off, unless they clear a value the spool had.
    for (const k of SPOOL_DETAIL_KEYS) {
      if (det[k] !== '' || (editing && k in editing)) data[k] = det[k];
    }
    const weighLine = weighed.left === null ? null : { op: 'weigh', tare: weighed.tare, note: weighed.note };
    const all = loadSpools();
    if (editing) {
      const idx = all.findIndex(x => x.id === editing.id);
      if (idx === -1) {
        toast('That spool was deleted in the meantime, so nothing was saved.', true);
        renderSpools(); // closes the form too
        return;
      }
      // The count may have changed since the form opened. A Remaining nobody
      // touched keeps it as it is now, and the log takes the change from there.
      const before = Math.max(0, num(all[idx].remainingGrams));
      if (!weighLine && !countSet && remainingInput.value === openedWith) data.remainingGrams = before;
      const afterGrams = data.remainingGrams;
      const grams = +(afterGrams - before).toFixed(2);
      const spool = { ...all[idx], ...data, refillHistory: all[idx].refillHistory || [] };
      if (weighLine) logSpoolChange(spool, { ...weighLine, grams, afterGrams });
      else if (grams) logSpoolChange(spool, { op: grams > 1 ? 'refill' : 'edit', grams, afterGrams });
      all[idx] = spool;
      toast('Spool updated');
    } else {
      const newSpool = { id: Date.now(), ...data, refillHistory: [] };
      if (weighLine) logSpoolChange(newSpool, { ...weighLine, grams: 0, afterGrams: data.remainingGrams });
      all.push(newSpool);
      toast('Spool added');
    }
    saveSpools(all);
    editingSpoolId = null;
    isAddingSpool = false;
    renderSpools();
    renderFilaments();
    logActivity(editing ? `updated spool "${name}"` : `added spool "${name}"`);
  });

  return wrap;
}

export function initSpoolsUI() {
  const csvFile = document.getElementById('spool-import-file');
  document.getElementById('spool-import-btn').addEventListener('click', () => csvFile.click());
  csvFile.addEventListener('change', async () => {
    const file = csvFile.files && csvFile.files[0];
    csvFile.value = '';
    if (file) await importSpoolsFromFile(file);
  });
  document.getElementById('spool-add-btn').addEventListener('click', () => {
    if (isAddingSpool) return;
    isAddingSpool = true;
    editingSpoolId = null;
    renderSpools();
  });
}
