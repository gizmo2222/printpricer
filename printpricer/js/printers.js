// Printers layer + active-printer picker on the Estimate sheet.
//
// Each printer has its own wattage, hourly rate, throughput (g/hr), and
// multi-color overhead percent. Active selection is per-device (not synced).
// On delete, if the deleted printer was active, the next remaining printer
// becomes active automatically.

import { settings, PRINTER_PRESETS } from './state.js?v=83';
import { loadPrinters, savePrinters, loadActivePrinterId, saveActivePrinterId, getActivePrinter, saveSettings, loadHistory } from './storage.js?v=83';
import { escapeHtml, num, fmt, getCurrencySymbol, formatHours } from './utils.js?v=83';
import { toast, openPicker } from './ui.js?v=83';
import { recalc, clampQuantity } from './calc.js?v=83';
import { logActivity } from './firebase.js?v=83';

let editingPrinterId = null;
let isAddingPrinter = false;
let formKey = null;

export function getEditingPrinterId() { return editingPrinterId; }

export function migrateLegacySinglePrinter() {
  if (loadPrinters().length > 0) return;
  const hasLegacy = settings.watts || settings.hourlyRate
    || settings.estGramsPerHour || settings.estSwapPct
    || settings.printerPreset;
  if (!hasLegacy) return;
  const newPrinter = {
    id: Date.now(),
    name: 'My Printer',
    preset: settings.printerPreset || '',
    watts: settings.watts || '',
    hourlyRate: settings.hourlyRate || '',
    gramsPerHour: settings.estGramsPerHour || '',
    swapPct: settings.estSwapPct || '',
  };
  savePrinters([newPrinter]);
  saveActivePrinterId(newPrinter.id);
  // The legacy keys are consumed; drop them so deleting the last printer
  // does not resurrect "My Printer".
  for (const k of ['watts', 'hourlyRate', 'estGramsPerHour', 'estSwapPct', 'printerPreset']) delete settings[k];
  saveSettings();
}

const nonNeg = v => Math.max(0, num(v));
const optNonNeg = v => (v === '' || v == null ? '' : String(nonNeg(v)));

/** Clamp raw printer form strings to non-negative values ('' stays blank). */
export function normalizePrinterInput(f) {
  return {
    ...f,
    watts: optNonNeg(f.watts),
    hourlyRate: optNonNeg(f.hourlyRate),
    gramsPerHour: optNonNeg(f.gramsPerHour),
    swapPct: optNonNeg(f.swapPct),
    ...(f.maintIntervalHours !== undefined && { maintIntervalHours: optNonNeg(f.maintIntervalHours) }),
    ...(f.maintLastHours !== undefined && { maintLastHours: optNonNeg(f.maintLastHours) }),
  };
}

// ---- B21 maintenance reminders ----
// A printer's print hours are summed from the archive (hours are per unit, so
// times quantity). `maintLastHours` is that total when it was last serviced;
// `maintIntervalHours` is how often it needs a service. Both optional.

/** Total archived print hours for one printer id. */
export function printerPrintHours(printerId, history = loadHistory()) {
  if (printerId == null || printerId === '') return 0;
  let total = 0;
  for (const e of history || []) {
    if (e && e.printerId != null && String(e.printerId) === String(printerId)) {
      total += Math.max(0, num(e.hours)) * clampQuantity(e.quantity);
    }
  }
  return total;
}

/**
 * Service state for a printer: null when it has no interval set, otherwise
 * hours since the last service, hours left (negative when overdue) and `due`.
 */
export function maintStatus(p, totalHours = printerPrintHours(p?.id)) {
  const interval = num(p?.maintIntervalHours);
  if (!(interval > 0)) return null;
  const since = Math.max(0, num(totalHours) - Math.max(0, num(p.maintLastHours)));
  const left = interval - since;
  return { interval, since, left, due: left <= 0 };
}

/** One-line service text for cards and the Estimate sheet. */
export function maintText(m) {
  if (!m) return '';
  return m.due
    ? `Service due · ${formatHours(m.since)} since last`
    : `Service in ${formatHours(m.left)}`;
}

/** Record a service now: the printer's current archive hours become `maintLastHours`. */
export function markPrinterServiced(id) {
  const all = loadPrinters();
  const p = all.find(x => String(x.id) === String(id));
  if (!p) return false;
  p.maintLastHours = String(Math.round(printerPrintHours(p.id) * 100) / 100);
  savePrinters(all);
  logActivity(`serviced printer "${p.name || ''}"`);
  return true;
}

/** Make a newly added printer active unless a valid active printer exists. */
export function activateIfNoneActive(printer) {
  if (!getActivePrinter()) saveActivePrinterId(printer.id);
}

/** Watts, hourly rate and throughput labels for a printer, skipping blanks. */
function printerRateBits(p) {
  const bits = [];
  if (p.watts) bits.push(`${p.watts} W`);
  if (p.hourlyRate) bits.push(`${fmt((+p.hourlyRate))}/hr`);
  if (p.gramsPerHour) bits.push(`${p.gramsPerHour} g/hr`);
  return bits;
}

export function updateActivePrinterDisplay() {
  const display = document.getElementById('active-printer-display');
  const meta = document.getElementById('active-printer-meta');
  if (!display) return;
  const p = getActivePrinter();
  if (p) {
    display.textContent = p.name;
    display.classList.remove('empty');
    const bits = printerRateBits(p);
    if (p.swapPct) bits.push(`${p.swapPct}%/color`);
    const m = maintStatus(p);
    if (m?.due) bits.push('service due');
    meta.textContent = bits.join(' · ');
    meta.classList.toggle('is-due', !!m?.due);
  } else {
    display.textContent = '— none selected —';
    display.classList.add('empty');
    meta.classList.remove('is-due');
    meta.textContent = loadPrinters().length === 0
      ? 'Add a printer in layer 03 first.'
      : 'Pick a printer to use its rates.';
  }
}

export function renderPrinters() {
  const container = document.getElementById('printers-grid');
  const count = document.getElementById('printer-count');
  const formContainer = document.getElementById('printer-form-container');
  if (!container) return;
  const printers = loadPrinters();
  const activeId = loadActivePrinterId();

  count.innerHTML = printers.length === 0
    ? 'No printers configured yet'
    : `<strong>${printers.length}</strong> printer${printers.length !== 1 ? 's' : ''} in workshop`;

  const callout = document.getElementById('block-detail-printers');
  if (callout) {
    if (printers.length > 0) {
      const active = printers.find(p => String(p.id) === String(activeId));
      callout.classList.add('active-info');
      callout.innerHTML = active
        ? `${escapeHtml(String(active.name || "").toUpperCase())} ACTIVE<span class="id">A</span>`
        : `${printers.length} · NONE ACTIVE<span class="id">A</span>`;
    } else {
      callout.classList.remove('active-info');
      callout.innerHTML = `Workshop fleet<span class="id">A</span>`;
    }
  }

  // A record deleted (here or remotely) while being edited leaves no form to show.
  if (editingPrinterId !== null && !printers.some(p => String(p.id) === String(editingPrinterId))) editingPrinterId = null;
  // Keep the open form (and what the user typed) across re-renders.
  const key = isAddingPrinter ? 'add' : (editingPrinterId === null ? null : String(editingPrinterId));
  if (key === null || key !== formKey || !formContainer.firstChild) {
    formContainer.innerHTML = '';
    formKey = null;
    if (key !== null) {
      const editing = editingPrinterId !== null
        ? printers.find(p => String(p.id) === String(editingPrinterId)) : null;
      formContainer.appendChild(buildPrinterForm(editing));
      formKey = key;
    }
  }

  container.innerHTML = '';
  if (printers.length === 0 && !isAddingPrinter && editingPrinterId === null) {
    container.innerHTML = '<div class="empty"><strong>No printers yet</strong>Add a printer to start estimating prints. Each printer has its own wattage, hourly rate, throughput, and multi-color overhead.</div>';
    return;
  }

  const history = loadHistory();
  printers.forEach(p => {
    const isActive = String(p.id) === String(activeId);
    const maint = maintStatus(p, printerPrintHours(p.id, history));
    const isEditing = String(p.id) === String(editingPrinterId);
    const item = document.createElement('div');
    item.className = 'spool-item' + (isEditing ? ' editing' : '');
    item.innerHTML = `
      <div class="spool-swatch" style="background: ${isActive ? 'var(--blueprint)' : 'var(--paper-dim)'}"></div>
      <div class="spool-info">
        <div class="spool-name"></div>
        <div class="spool-meta">
          ${p.preset ? '<span class="material-badge"></span>' : ''}
          ${p.watts ? `<span>${escapeHtml(p.watts)} W</span>` : ''}
          ${p.hourlyRate ? `<span>· ${fmt((+p.hourlyRate))}/hr</span>` : ''}
          ${p.gramsPerHour ? `<span>· ${escapeHtml(p.gramsPerHour)} g/hr</span>` : ''}
          ${p.swapPct ? `<span>· ${escapeHtml(p.swapPct)}%/color</span>` : ''}
        </div>
        ${maint ? `<div class="printer-maint${maint.due ? ' is-due' : ''}">${escapeHtml(maintText(maint))}</div>` : ''}
      </div>
      <div class="spool-actions">
        <div class="actions-row">
          ${isActive ? '' : `<button class="link-btn" data-set-active="${escapeHtml(String(p.id))}">Set active</button>`}
          ${maint ? `<button class="link-btn" data-serviced="${escapeHtml(String(p.id))}">Mark serviced</button>` : ''}
          <button class="link-btn" data-edit-printer="${escapeHtml(String(p.id))}">Edit</button>
          <button class="link-btn danger" data-del-printer="${escapeHtml(String(p.id))}">Delete</button>
        </div>
      </div>
    `;
    item.querySelector('.spool-name').innerHTML = escapeHtml(p.name) + (isActive
      ? '<span style="font-family:var(--condensed);font-size:var(--text-xs);letter-spacing:1.4px;color:var(--blueprint);margin-left:8px;font-weight:700;">· ACTIVE</span>'
      : '');
    if (p.preset) item.querySelector('.material-badge').textContent = p.preset.replace('|', ' ');
    container.appendChild(item);
  });

  container.querySelectorAll('[data-set-active]').forEach(btn => {
    btn.addEventListener('click', e => {
      saveActivePrinterId(e.target.dataset.setActive);
      renderPrinters();
      updateActivePrinterDisplay();
      recalc();
      toast('Active printer set');
    });
  });
  container.querySelectorAll('[data-serviced]').forEach(btn => {
    btn.addEventListener('click', e => {
      if (!markPrinterServiced(e.target.dataset.serviced)) return;
      renderPrinters();
      updateActivePrinterDisplay();
      toast('Service recorded');
    });
  });
  container.querySelectorAll('[data-edit-printer]').forEach(btn => {
    btn.addEventListener('click', e => {
      editingPrinterId = e.target.dataset.editPrinter;
      isAddingPrinter = false;
      renderPrinters();
    });
  });
  container.querySelectorAll('[data-del-printer]').forEach(btn => {
    btn.addEventListener('click', e => {
      const id = e.target.dataset.delPrinter;
      const p = loadPrinters().find(x => String(x.id) === String(id));
      if (!confirm(`Delete printer "${p?.name || ''}"?`)) return;
      if (String(editingPrinterId) === String(id)) editingPrinterId = null;
      const remaining = loadPrinters().filter(x => String(x.id) !== String(id));
      const wasActive = String(loadActivePrinterId()) === String(id);
      savePrinters(remaining);
      if (wasActive) {
        // Auto-select the next printer if any.
        if (remaining.length > 0) {
          saveActivePrinterId(remaining[0].id);
          toast(`Active printer changed to ${remaining[0].name}`);
        } else {
          saveActivePrinterId(null);
        }
      }
      renderPrinters();
      updateActivePrinterDisplay();
      recalc();
      logActivity(`deleted printer "${p?.name || ''}"`);
    });
  });
}

// Depreciation helper (B12): the machine's share of each print hour is its
// price spread over its lifetime hours, plus yearly repairs spread over the
// hours it prints in a year. Returns $/hr to 2 dp, or null when neither part
// can be worked out. Only fills the hourly-rate input; nothing new is stored.
export function depreciationRate({ price, lifetimeHours, repairsPerYear, hoursPerYear } = {}) {
  const life = num(lifetimeHours);
  const yearly = num(hoursPerYear);
  const base = life > 0 ? Math.max(0, num(price)) / life : 0;
  const repairs = yearly > 0 ? Math.max(0, num(repairsPerYear)) / yearly : 0;
  if (!(life > 0 && num(price) > 0) && !(yearly > 0 && num(repairsPerYear) > 0)) return null;
  return Math.round((base + repairs) * 100) / 100;
}

function buildPrinterForm(editing) {
  const wrap = document.createElement('div');
  wrap.className = 'spool-form' + (editing ? '' : ' adding');
  const p = editing || { name: '', preset: '', watts: '', hourlyRate: '', gramsPerHour: '', swapPct: '' };
  const printed = editing ? printerPrintHours(editing.id) : 0;
  let presetOptions = '<option value="">— Custom (no preset) —</option>';
  PRINTER_PRESETS.forEach(g => {
    presetOptions += `<optgroup label="${escapeHtml(g.group)}">`;
    g.items.forEach(item => {
      const v = `${g.group}|${item.name}`;
      presetOptions += `<option value="${escapeHtml(v)}" data-watts="${item.watts}" ${v === p.preset ? 'selected' : ''}>${escapeHtml(item.name)}${item.watts ? ` — ${item.watts}W` : ''}</option>`;
    });
    presetOptions += '</optgroup>';
  });
  wrap.innerHTML = `
    <div class="spool-form-row" style="grid-template-columns: 1fr 1.2fr;">
      <div class="field">
        <label for="pf-name">Name</label>
        <input type="text" id="pf-name" placeholder="e.g. X1 Carbon (workshop)" value="${escapeHtml(p.name)}">
      </div>
      <div class="field">
        <label for="pf-preset">Preset (auto-fills wattage)</label>
        <select class="input" id="pf-preset">${presetOptions}</select>
      </div>
    </div>
    <div class="spool-form-row three">
      <div class="field">
        <label for="pf-watts">Wattage</label>
        <div class="suffix-wrap">
          <input type="number" id="pf-watts" min="0" step="1" value="${escapeHtml(p.watts)}">
          <span class="suffix">W</span>
        </div>
      </div>
      <div class="field">
        <label for="pf-rate">Hourly rate</label>
        <div class="suffix-wrap">
          <input type="number" id="pf-rate" min="0" step="0.01" value="${escapeHtml(p.hourlyRate)}">
          <span class="suffix"><span class="cur">${getCurrencySymbol()}</span> / hr</span>
        </div>
      </div>
      <div class="field">
        <label for="pf-gph">Throughput</label>
        <div class="suffix-wrap">
          <input type="number" id="pf-gph" min="1" step="1" value="${escapeHtml(p.gramsPerHour)}" placeholder="18">
          <span class="suffix">g / hr</span>
        </div>
      </div>
    </div>
    <details class="rate-helper" id="pf-dep">
      <summary>Work out the hourly rate from the printer's cost</summary>
      <div class="rate-helper-grid">
        <div class="field">
          <label for="pf-dep-price">Printer price</label>
          <div class="suffix-wrap"><input type="number" id="pf-dep-price" min="0" step="1" placeholder="1200"><span class="suffix cur">${getCurrencySymbol()}</span></div>
        </div>
        <div class="field">
          <label for="pf-dep-life">Lifetime</label>
          <div class="suffix-wrap"><input type="number" id="pf-dep-life" min="0" step="100" placeholder="5000"><span class="suffix">hr</span></div>
        </div>
        <div class="field">
          <label for="pf-dep-repairs">Repairs</label>
          <div class="suffix-wrap"><input type="number" id="pf-dep-repairs" min="0" step="1" placeholder="100"><span class="suffix"><span class="cur">${getCurrencySymbol()}</span> / yr</span></div>
        </div>
        <div class="field">
          <label for="pf-dep-yearly">Printing</label>
          <div class="suffix-wrap"><input type="number" id="pf-dep-yearly" min="0" step="50" placeholder="1000"><span class="suffix">hr / yr</span></div>
        </div>
      </div>
      <div class="rate-helper-out">
        <span id="pf-dep-result" aria-live="polite">Enter the price and lifetime hours</span>
        <button type="button" class="btn btn-ghost btn-quiet" id="pf-dep-use" disabled>Use this rate</button>
      </div>
    </details>
    <div class="field">
      <label for="pf-swap">Multi-color overhead — added per extra filament beyond the first</label>
      <div class="suffix-wrap">
        <input type="number" id="pf-swap" min="0" max="200" step="1" value="${escapeHtml(p.swapPct)}" placeholder="25">
        <span class="suffix">% / color</span>
      </div>
    </div>
    <div class="spool-form-row two">
      <div class="field">
        <label for="pf-maint">Service every (blank: no reminder)</label>
        <div class="suffix-wrap">
          <input type="number" id="pf-maint" min="0" step="10" value="${escapeHtml(p.maintIntervalHours ?? '')}" placeholder="200">
          <span class="suffix">print hr</span>
        </div>
      </div>
      <div class="field">
        <label for="pf-maint-last">Last serviced at (archive total ${escapeHtml(formatHours(printed))})</label>
        <div class="suffix-wrap">
          <input type="number" id="pf-maint-last" min="0" step="1" value="${escapeHtml(p.maintLastHours ?? '')}" placeholder="${escapeHtml(String(Math.round(printed * 10) / 10))}">
          <span class="suffix">print hr</span>
        </div>
      </div>
    </div>
    <div class="btn-row" style="margin-top: 12px;">
      <button class="btn" id="pf-save">${editing ? 'Save changes' : 'Add printer'}</button>
      <button class="btn btn-ghost" id="pf-cancel">Cancel</button>
    </div>
  `;
  wrap.querySelector('#pf-preset').addEventListener('change', e => {
    const opt = e.target.selectedOptions[0];
    const w = +opt.dataset.watts;
    if (w > 0) wrap.querySelector('#pf-watts').value = w;
  });
  let depRate = null;
  const depUpdate = () => {
    depRate = depreciationRate({
      price: wrap.querySelector('#pf-dep-price').value,
      lifetimeHours: wrap.querySelector('#pf-dep-life').value,
      repairsPerYear: wrap.querySelector('#pf-dep-repairs').value,
      hoursPerYear: wrap.querySelector('#pf-dep-yearly').value,
    });
    wrap.querySelector('#pf-dep-result').textContent = depRate === null
      ? 'Enter the price and lifetime hours'
      : `= ${fmt(depRate)} / hr`;
    wrap.querySelector('#pf-dep-use').disabled = depRate === null;
  };
  for (const id of ['#pf-dep-price', '#pf-dep-life', '#pf-dep-repairs', '#pf-dep-yearly']) {
    wrap.querySelector(id).addEventListener('input', depUpdate);
  }
  wrap.querySelector('#pf-dep-use').addEventListener('click', () => {
    if (depRate === null) return;
    const rate = wrap.querySelector('#pf-rate');
    rate.value = depRate.toFixed(2);
    rate.focus?.();
  });
  wrap.querySelector('#pf-cancel').addEventListener('click', () => {
    editingPrinterId = null;
    isAddingPrinter = false;
    renderPrinters();
  });
  wrap.querySelector('#pf-save').addEventListener('click', () => {
    const name = wrap.querySelector('#pf-name').value.trim();
    if (!name) { toast('Printer name required', true); return; }
    const data = normalizePrinterInput({
      name,
      preset: wrap.querySelector('#pf-preset').value,
      watts: wrap.querySelector('#pf-watts').value,
      hourlyRate: wrap.querySelector('#pf-rate').value,
      gramsPerHour: wrap.querySelector('#pf-gph').value,
      swapPct: wrap.querySelector('#pf-swap').value,
      maintIntervalHours: wrap.querySelector('#pf-maint').value,
      maintLastHours: wrap.querySelector('#pf-maint-last').value,
    });
    // A new reminder with no last-service figure counts from the hours printed so far.
    if (data.maintIntervalHours !== '' && data.maintLastHours === '') {
      data.maintLastHours = String(Math.round(printed * 100) / 100);
    }
    // Printers without a reminder keep their old shape; a cleared field overwrites.
    for (const k of ['maintIntervalHours', 'maintLastHours']) {
      if (data[k] === '' && !(editing && k in editing)) delete data[k];
    }
    const all = loadPrinters();
    if (editing) {
      const idx = all.findIndex(x => String(x.id) === String(editing.id));
      if (idx !== -1) all[idx] = { ...all[idx], ...data };
      toast('Printer updated');
    } else {
      const newP = { id: Date.now(), ...data };
      all.push(newP);
      activateIfNoneActive(newP);
      toast('Printer added');
    }
    savePrinters(all);
    editingPrinterId = null;
    isAddingPrinter = false;
    renderPrinters();
    updateActivePrinterDisplay();
    recalc();
    logActivity(editing ? `updated printer "${name}"` : `added printer "${name}"`);
  });
  return wrap;
}

export function initPrintersUI() {
  document.getElementById('printer-add-btn').addEventListener('click', () => {
    if (isAddingPrinter) return;
    isAddingPrinter = true;
    editingPrinterId = null;
    renderPrinters();
  });
  document.getElementById('pick-printer-btn').addEventListener('click', () => {
    const printers = loadPrinters();
    const activeId = loadActivePrinterId();
    const items = printers.map(p => {
      const isActive = String(p.id) === String(activeId);
      const meta = printerRateBits(p).join(' · ');
      return {
        swatchColor: isActive ? 'var(--blueprint)' : 'var(--paper-dim)',
        name: p.name,
        meta: meta || 'no rates set',
        accent: isActive,
        onPick: () => {
          saveActivePrinterId(p.id);
          updateActivePrinterDisplay();
          recalc();
          toast(`Active: ${p.name}`);
        },
      };
    });
    openPicker({
      title: 'Pick a Printer',
      items,
      emptyMessage: 'Add a printer in layer 03 first.',
    });
  });
}
