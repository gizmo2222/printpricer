// Filament rows on the Estimate sheet — type/color, grams, $/kg per row.
// Supports linking to a saved Spool (auto-fills $/kg, shows color swatch),
// undoable row delete, and is the input source for cost calculation.

import { settings, filaments, addons, LOW_STOCK_THRESHOLD } from './state.js?v=81';
import { loadSpools } from './storage.js?v=81';
import { escapeHtml, num, safeColor, fmt, getCurrencySymbol } from './utils.js?v=81';
import { recalc, clampQuantity } from './calc.js?v=81';
import { toastWithUndo, openPicker } from './ui.js?v=81';

const defaultCost = () => settings.filamentCost || '';
const costHint = () => settings.filamentCost || 'e.g. 25';
let givenDefault = ''; // the default cost the rows know

export function newFilament() {
  return {
    name: '',
    grams: '',
    costPerKg: defaultCost(),
    spoolId: null,
  };
}

export function resetFilaments() {
  givenDefault = defaultCost();
  filaments.length = 0;
  filaments.push(newFilament());
}

/**
 * After the settings changed: a new default cost goes to the rows without a cost, and to a row
 * nobody typed in, which still has the old default. In place, so a field in use keeps the focus.
 */
export function applyDefaultCost() {
  const old = givenDefault;
  givenDefault = defaultCost();
  if (String(givenDefault) === String(old)) return;
  filaments.forEach(f => {
    const untouched = !f.name && !f.grams && String(f.costPerKg) === String(old);
    if (untouched || (f.costPerKg ?? '') === '') f.costPerKg = givenDefault;
  });
  document.getElementById('filaments')?.querySelectorAll('[data-k="costPerKg"]').forEach(input => {
    input.value = filaments[+input.dataset.i].costPerKg;
    input.placeholder = costHint();
  });
}

export function setFilaments(arr) {
  filaments.length = 0;
  arr.forEach(f => filaments.push({ ...f }));
}

function findSpoolByName(name, spools) {
  if (!name) return null;
  const target = name.trim().toLowerCase();
  if (!target) return null;
  return spools.find(s => s.name.toLowerCase() === target) || null;
}

// Rows linked to the same spool count together against its remaining grams.
// Returns [{spool, need, have, short}] for each spool the rows would overdraw.
export function spoolShortfalls(spools = loadSpools()) {
  const need = new Map();
  const qty = clampQuantity(addons.quantity); // B7: the order prints every unit
  filaments.forEach(f => {
    if (!f.spoolId) return;
    need.set(f.spoolId, (need.get(f.spoolId) || 0) + Math.max(0, num(f.grams)) * qty);
  });
  const out = [];
  need.forEach((n, id) => {
    const spool = spools.find(s => s.id === id);
    if (!spool) return;
    const have = Math.max(0, num(spool.remainingGrams));
    if (n > have) out.push({ spool, need: n, have, short: +(n - have).toFixed(2) });
  });
  return out;
}

function shortText(have) { return `Only ${+have.toFixed(1)} g left on this spool`; }

// Re-check shortages in place (no re-render, so typing keeps focus).
function updateShortages(container) {
  const spools = loadSpools();
  const short = new Map(spoolShortfalls(spools).map(x => [x.spool.id, x]));
  container.querySelectorAll('[data-short-i]').forEach(tag => {
    const f = filaments[+tag.dataset.shortI];
    const hit = f && f.spoolId ? short.get(f.spoolId) : null;
    tag.textContent = hit ? shortText(hit.have) : '';
    const row = tag.closest ? tag.closest('.filament-row') : null;
    if (row) row.classList.toggle('is-short', !!hit);
  });
}

// What a row shows of the spool it is linked to: the colour chip and the tags under the name.
function spoolMarks(spool, i, note = '') {
  if (!spool) return { chip: '', tags: '' };
  const color = safeColor(spool.color);
  return {
    chip: color ? `<span class="filament-swatch" style="background:${color}"></span>` : '',
    tags: `<span class="spool-link-tag">linked: ${escapeHtml(spool.name)}</span>`
      + `<span class="spool-short-tag" data-short-i="${i}">${escapeHtml(note)}</span>`,
  };
}

function removeLabel(f, i) { return `Remove filament ${i + 1}${f.name ? ` (${f.name})` : ''}`; }

// A name was typed or picked from the list: link the row to the spool of that name, or unlink it.
// The row is brought up to date where it stands. A rebuild would take the focus from the next
// field and swallow a click that is on its way to another button.
function applyName(input, container) {
  const i = +input.dataset.i;
  const f = filaments[i];
  if (!f) return;
  const spools = loadSpools();
  const match = findSpoolByName(input.value, spools);
  f.name = input.value;
  f.spoolId = match ? match.id : null;
  if (match) f.costPerKg = String(match.costPerKg);
  const row = input.closest ? input.closest('.filament-row') : null;
  if (row) {
    const marks = spoolMarks(match, i);
    row.querySelector('.filament-chip').innerHTML = marks.chip;
    row.querySelector('.filament-tags').innerHTML = marks.tags;
    if (match) row.querySelector('[data-k="costPerKg"]').value = f.costPerKg;
    row.querySelector('[data-remove]').setAttribute('aria-label', removeLabel(f, i));
    row.classList.remove('is-short'); // updateShortages puts it back when it holds
  }
  updateShortages(container);
}

export function updateSpoolDatalist() {
  const dl = document.getElementById('spool-list');
  if (!dl) return;
  const spools = loadSpools();
  dl.innerHTML = spools.map(s =>
    `<option value="${escapeHtml(s.name)}">${escapeHtml(s.material || '')} · ${fmt((+s.costPerKg))}/kg · ${num(s.remainingGrams)}g left</option>`
  ).join('');
}

export function renderFilaments() {
  updateSpoolDatalist();
  const container = document.getElementById('filaments');
  if (!container) return;
  container.innerHTML = '';
  const spools = loadSpools();
  const shortById = new Map(spoolShortfalls(spools).map(x => [x.spool.id, x]));
  filaments.forEach((f, i) => {
    const linkedSpool = f.spoolId ? spools.find(s => s.id === f.spoolId) : null;
    const hit = linkedSpool ? shortById.get(linkedSpool.id) : null;
    const marks = spoolMarks(linkedSpool, i, hit ? shortText(hit.have) : '');
    const row = document.createElement('div');
    row.className = 'filament-row';
    if (hit) row.classList.add('is-short');
    row.innerHTML = `
      <div class="field field-with-pick">
        ${i === 0 ? '<label>Type / color</label>' : ''}
        <div class="filament-name-line">
          <span class="filament-chip">${marks.chip}</span>
          <input type="text" list="spool-list" aria-label="Filament ${i + 1} type or color" placeholder="PLA black" value="${escapeHtml(f.name)}" data-i="${i}" data-k="name">
          <button type="button" class="pick-spool-btn" data-pick="${i}" data-hint="Pick a saved spool to auto-fill cost, link inventory, and show the swatch.">▾ PICK</button>
        </div>
        <div class="filament-tags">${marks.tags}</div>
      </div>
      <div class="field">
        ${i === 0 ? '<label>Grams</label>' : ''}
        <input type="number" min="0" step="0.1" aria-label="Filament ${i + 1} grams" placeholder="0" value="${escapeHtml(f.grams)}" data-i="${i}" data-k="grams">
      </div>
      <div class="field">
        ${i === 0 ? `<label><span class="cur">${getCurrencySymbol()}</span>/kg</label>` : ''}
        <input type="number" min="0" step="0.01" aria-label="Filament ${i + 1} cost per kg" placeholder="${escapeHtml(costHint())}" value="${escapeHtml(f.costPerKg)}" data-i="${i}" data-k="costPerKg">
      </div>
      <button class="icon-btn" data-remove="${i}" title="Remove" aria-label="${escapeHtml(removeLabel(f, i))}" ${filaments.length === 1 ? 'style="visibility:hidden"' : ''}><span aria-hidden="true">×</span></button>
    `;
    container.appendChild(row);
  });
  container.querySelectorAll('input').forEach(inp => {
    inp.addEventListener('input', e => {
      const i = +e.target.dataset.i;
      const k = e.target.dataset.k;
      if (k === 'name') applyName(e.target, container);
      else filaments[i][k] = e.target.value;
      if (k === 'grams') updateShortages(container);
      recalc();
    });
    if (inp.dataset && inp.dataset.k === 'name') {
      // Some browsers fire only change when a name is picked from the list.
      inp.addEventListener('change', e => {
        applyName(e.target, container);
        recalc();
      });
    }
  });
  container.querySelectorAll('[data-pick]').forEach(btn => {
    btn.addEventListener('click', () => openSpoolPicker(+btn.dataset.pick));
  });
  container.querySelectorAll('[data-remove]').forEach(btn => {
    // The button, not e.target: a mouse click lands on the × inside it.
    btn.addEventListener('click', () => removeFilamentWithUndo(+btn.dataset.remove));
  });
}

function removeFilamentWithUndo(i) {
  const removed = filaments[i];
  filaments.splice(i, 1);
  let auto = null;
  if (filaments.length === 0) { auto = newFilament(); filaments.push(auto); }
  renderFilaments();
  recalc();
  toastWithUndo(`Removed filament row${removed.name ? ': ' + removed.name : ''}`, () => {
    filaments.splice(Math.min(i, filaments.length), 0, removed);
    if (auto) {
      // remove the auto-added empty row, only if it is still there
      const at = filaments.indexOf(auto);
      if (at !== -1 && filaments.length > 1) filaments.splice(at, 1);
    }
    renderFilaments();
    recalc();
  });
}

function openSpoolPicker(filamentIndex) {
  const spools = loadSpools();
  const items = spools.map(s => {
    const isLow = s.remainingGrams < LOW_STOCK_THRESHOLD;
    return {
      swatchColor: safeColor(s.color, 'var(--paper-dim)'),
      name: s.name,
      meta: `${s.material || 'Other'} · ${num(s.remainingGrams)}g left${isLow ? ' · low' : ''}`,
      costLabel: `${fmt((+s.costPerKg))}/kg`,
      onPick: () => {
        const f = filaments[filamentIndex];
        f.spoolId = s.id;
        f.name = s.name;
        f.costPerKg = String(s.costPerKg);
        renderFilaments();
        recalc();
      },
    };
  });
  openPicker({
    title: 'Pick a Spool',
    items,
    emptyMessage: 'No spools yet. Add one in the Spools layer first.',
  });
}

export function initFilamentsUI() {
  document.getElementById('add-filament').addEventListener('click', () => {
    filaments.push(newFilament());
    renderFilaments();
    recalc();
  });
}
