// Filament rows on the Estimate sheet — type/color, grams, $/kg per row.
// Supports linking to a saved Spool (auto-fills $/kg, shows color swatch),
// undoable row delete, and is the input source for cost calculation.

import { settings, filaments, addons, LOW_STOCK_THRESHOLD } from './state.js?v=63';
import { loadSpools } from './storage.js?v=63';
import { escapeHtml, num, safeColor, fmt } from './utils.js?v=63';
import { recalc, clampQuantity } from './calc.js?v=63';
import { toastWithUndo, openPicker } from './ui.js?v=63';

export function newFilament() {
  return {
    name: '',
    grams: '',
    costPerKg: settings.filamentCost || '',
    spoolId: null,
  };
}

export function resetFilaments() {
  filaments.length = 0;
  filaments.push(newFilament());
}

export function setFilaments(arr) {
  filaments.length = 0;
  arr.forEach(f => filaments.push({ ...f }));
}

function findSpoolByName(name) {
  if (!name) return null;
  const target = name.trim().toLowerCase();
  if (!target) return null;
  return loadSpools().find(s => s.name.toLowerCase() === target) || null;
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
    const swatchColor = linkedSpool ? safeColor(linkedSpool.color) : '';
    const swatch = swatchColor
      ? `<span class="filament-swatch" style="background:${swatchColor}"></span>`
      : '';
    const linkTag = linkedSpool
      ? `<span class="spool-link-tag">linked: ${escapeHtml(linkedSpool.name)}</span>`
      : '';
    const hit = linkedSpool ? shortById.get(linkedSpool.id) : null;
    const shortTag = linkedSpool
      ? `<span class="spool-short-tag" data-short-i="${i}">${hit ? escapeHtml(shortText(hit.have)) : ''}</span>`
      : '';
    const row = document.createElement('div');
    row.className = 'filament-row';
    if (hit) row.classList.add('is-short');
    row.innerHTML = `
      <div class="field field-with-pick">
        ${i === 0 ? '<label>Type / color</label>' : ''}
        <div class="filament-name-line">
          ${swatch}
          <input type="text" list="spool-list" aria-label="Filament ${i + 1} type or color" placeholder="PLA black" value="${escapeHtml(f.name)}" data-i="${i}" data-k="name">
          <button type="button" class="pick-spool-btn" data-pick="${i}" data-hint="Pick a saved spool to auto-fill cost, link inventory, and show the swatch.">▾ PICK</button>
        </div>
        ${linkTag}
        ${shortTag}
      </div>
      <div class="field">
        ${i === 0 ? '<label>Grams</label>' : ''}
        <input type="number" min="0" step="0.1" aria-label="Filament ${i + 1} grams" placeholder="0" value="${escapeHtml(f.grams)}" data-i="${i}" data-k="grams">
      </div>
      <div class="field">
        ${i === 0 ? '<label>$/kg</label>' : ''}
        <input type="number" min="0" step="0.01" aria-label="Filament ${i + 1} dollars per kg" placeholder="${settings.filamentCost ? escapeHtml(settings.filamentCost) : 'e.g. 25'}" value="${escapeHtml(f.costPerKg)}" data-i="${i}" data-k="costPerKg">
      </div>
      <button class="icon-btn" data-remove="${i}" title="Remove" aria-label="Remove filament ${i + 1}${f.name ? ' (' + escapeHtml(f.name) + ')' : ''}" ${filaments.length === 1 ? 'style="visibility:hidden"' : ''}><span aria-hidden="true">×</span></button>
    `;
    container.appendChild(row);
  });
  container.querySelectorAll('input').forEach(inp => {
    inp.addEventListener('input', e => {
      const i = +e.target.dataset.i;
      const k = e.target.dataset.k;
      filaments[i][k] = e.target.value;
      if (k === 'name') {
        // Update the model in place; never rebuild the rows mid-keystroke.
        const match = findSpoolByName(e.target.value);
        if (match) {
          filaments[i].spoolId = match.id;
          filaments[i].costPerKg = String(match.costPerKg);
          const row = e.target.closest ? e.target.closest('.filament-row') : null;
          const cost = row && row.querySelector ? row.querySelector('[data-k="costPerKg"]') : null;
          if (cost) cost.value = filaments[i].costPerKg;
        } else {
          filaments[i].spoolId = null;
        }
      }
      if (k === 'grams') updateShortages(container);
      recalc();
    });
    if (inp.dataset && inp.dataset.k === 'name') {
      // Datalist picks and blur fire change: re-render once the name is final.
      inp.addEventListener('change', e => {
        const i = +e.target.dataset.i;
        const match = findSpoolByName(e.target.value);
        if (match && filaments[i]) {
          filaments[i].name = e.target.value;
          filaments[i].spoolId = match.id;
          filaments[i].costPerKg = String(match.costPerKg);
        }
        renderFilaments();
        recalc();
      });
    }
  });
  container.querySelectorAll('[data-pick]').forEach(btn => {
    btn.addEventListener('click', e => openSpoolPicker(+e.target.dataset.pick));
  });
  container.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', e => {
      const i = +e.target.dataset.remove;
      removeFilamentWithUndo(i);
    });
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
