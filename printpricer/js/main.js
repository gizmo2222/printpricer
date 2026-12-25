// Entry point: wire everything up after the DOM is ready.

import { settings, filaments, addons, isInCloudMode } from './state.js?v=84';
import { saveSettings, saveJobDetails, buildBackup, parseBackup, describeBackup, restoreBackup, loadProducts } from './storage.js?v=84';
import { initTabs, onPaneShow, initPickerOverlay, initCommaNote, initFieldHints, toast, toastWithUndo, closeUndo, friendlyError, activePane } from './ui.js?v=84';
import { recalc, loadSettingsToForm, initStickyTotal, displayedTotal } from './calc.js?v=84';
import { renderFilaments, resetFilaments, initFilamentsUI, applyDefaultCost, updateSpoolDatalist } from './filaments.js?v=84';
import { renderSpools, initSpoolsUI } from './spools.js?v=84';
import { renderPrinters, updateActivePrinterDisplay, migrateLegacySinglePrinter, initPrintersUI } from './printers.js?v=84';
import { renderHistory, initArchive } from './archive.js?v=84';
import { renderProducts, initProductsUI, saveEstimateAsProduct, printEstimate, clearEditingMode, getEditingProductId } from './products.js?v=84';
import { initAuthUI, updateAccountUI, renderGroupSection } from './auth-ui.js?v=84';
import { startAuthListener, logActivity } from './firebase.js?v=84';
import { parseGcode, parseBgcode, parse3mf, parseStl, parseWarnings, plateMassG, sumPlates } from './parser.js?v=84';
import { formatHours, escapeHtml, safeImageSrc, resizeImageToDataUrl, splitHours, downloadFile, cleanSymbol, num } from './utils.js?v=84';
import { initOnboarding } from './onboarding.js?v=84';
import { initHelp } from './help.js?v=84';
import { initSharedQuote } from './share.js?v=84';

// ---- title-block date ----
(function setDate() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  document.getElementById('title-date').textContent = `${y}.${m}.${day}`;
})();

// ---- tabs ----
initTabs();
const hideStickyTotal = () => document.getElementById('sticky-total')?.classList.remove('show');
onPaneShow('history',  () => { renderHistory();   hideStickyTotal(); });
onPaneShow('spools',   () => { renderSpools();    hideStickyTotal(); });
onPaneShow('printers', () => { renderPrinters();  hideStickyTotal(); });
onPaneShow('products', () => { renderProducts();  hideStickyTotal(); });
onPaneShow('settings', hideStickyTotal);
onPaneShow('calc',     recalc);

// ---- picker overlay (esc / backdrop click / × close) ----
initPickerOverlay();

// ---- note beside a number field when a typed comma does not work ----
initCommaNote();

// ---- hints on fields, with the keyboard ----
initFieldHints();

// ---- migration (legacy settings → first printer) before any printer UI ----
migrateLegacySinglePrinter();

// ---- file dropzone ----
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('file-input');

// A newer file supersedes one still parsing; only the latest may write.
let fileGen = 0;
const MAX_FILE_BYTES = 200 * 1024 * 1024;
const MAX_FILAMENTS = 256; // more than any printer feeds; thousands of rows would lock the page

// What the last file wrote on the sheet. A later file without a weight or a time
// clears it, so one print's numbers never pass for the next one's. Values typed
// since, or loaded from a product or an archived quote, stay.
const fileGrams = new WeakMap(); // filament row → the grams its file gave it
let fileTime = null;             // the two time fields as the file left them

export async function handleFile(file) {
  if (!file) return;
  const gen = ++fileGen;
  const name = file.name.toLowerCase();
  try {
    let parsed;
    if (file.size > MAX_FILE_BYTES) {
      throw new Error(`File is too large (${Math.round(file.size / 1048576)} MB); the limit is 200 MB.`);
    }
    if (/\.(gcode|gco|g)$/.test(name)) {
      parsed = parseGcode(await file.text());
    } else if (/\.bgc(ode)?$/.test(name)) {
      parsed = parseBgcode(await file.arrayBuffer());
    } else if (name.endsWith('.3mf')) {
      parsed = await parse3mf(file);
    } else if (name.endsWith('.stl')) {
      parsed = parseStl(await file.arrayBuffer());
    } else {
      throw new Error('Use a .gcode, .bgcode, .3mf or .stl file');
    }
    if (gen !== fileGen) return;
    if (!parsed.hours && parsed.filaments.length === 0) {
      throw new Error('No time or filament data found in this file');
    }
    if (parsed.filaments.length > MAX_FILAMENTS) {
      throw new Error(`This file lists more than ${MAX_FILAMENTS} filaments, so it was not read.`);
    }
    // A new file is a new estimate, not an edit of the loaded product.
    clearEditingMode();
    const missing = [];
    const timeH = document.getElementById('time-h');
    const timeM = document.getElementById('time-m');
    if (parsed.hours > 0) {
      const { hrs, mins } = splitHours(parsed.hours);
      timeH.value = hrs;
      timeM.value = mins;
      fileTime = [timeH.value, timeM.value];
    } else {
      if (fileTime && timeH.value === fileTime[0] && timeM.value === fileTime[1]) {
        timeH.value = '';
        timeM.value = '';
      }
      fileTime = null;
      const kept = num(timeH.value) > 0 || num(timeM.value) > 0;
      missing.push(`No print time in this file. ${kept ? 'The time on the sheet is unchanged.' : 'Type the time.'}`);
    }
    if (parsed.filaments.length > 0) {
      filaments.length = 0;
      parsed.filaments.forEach(f => {
        const row = { ...f };
        fileGrams.set(row, row.grams);
        filaments.push(row);
      });
    } else {
      const typed = filaments.filter(f => !fileGrams.has(f) || fileGrams.get(f) !== f.grams);
      filaments.length = 0;
      filaments.push(...typed);
      if (filaments.length === 0) resetFilaments();
      const kept = filaments.some(f => num(f.grams) > 0);
      missing.push(`No filament weight in this file. ${kept ? 'The grams on the sheet are unchanged.' : 'Type the grams.'}`);
    }
    renderFilaments();
    showPlates(parsed.plates);
    document.getElementById('print-name').value = file.name.replace(/\.[^.]+$/, '');
    recalc();
    if (parsed.estimated) {
      const vol = parsed.meshVolumeCm3 ? ` · ${parsed.meshVolumeCm3.toFixed(1)} cm³` : '';
      toast([`Estimated from geometry${vol} — review values`, ...missing].join('. '), missing.length > 0);
    } else {
      const parts = [];
      if (parsed.plates) parts.push(`${parsed.plates.length} plates`);
      if (parsed.hours) parts.push(formatHours(parsed.hours));
      if (parsed.filaments.length) parts.push(`${parsed.filaments.length} filament${parsed.filaments.length > 1 ? 's' : ''}`);
      // B33: flag values that look wrong, and a filament cost far from the slicer's.
      const appFilamentCost = filaments.reduce((t, f) => t + num(f.grams) / 1000 * num(f.costPerKg), 0);
      const warn = parseWarnings(parsed, { appFilamentCost });
      const notes = warn.length ? [...missing, `Check: ${warn.join('; ')}`] : missing;
      toast(`Loaded · ${parts.join(' · ')}${notes.length ? `. ${notes.join(' ')}` : ''}`, notes.length > 0);
    }
  } catch (err) {
    if (gen !== fileGen) return;
    toast(err.message || 'Could not parse file', true);
  }
}

// ---- plates of a sliced 3MF ----
// All plates of a file are added up at first; a tick per plate under the drop zone
// leaves one out. A tick recounts only what the file put on the sheet: values typed
// over it, rows added by hand and rows deleted stay as they are. The ticks are not
// saved, so the line goes away as soon as another sheet is loaded.
const platesList = document.getElementById('plates-list');
let plateSet = null; // { plates, ticked, rows: label → its row, off: rows a tick took off, blank }

function showPlates(plates) {
  plateSet = plates ? {
    plates,
    ticked: new Set(plates),
    rows: new Map(filaments.map(f => [f.name, f])),
    off: new Set(),
    blank: null,
  } : null;
  platesList.innerHTML = (plates || []).map((p, i) => {
    const grams = plateMassG(p);
    const text = [`Plate ${p.name}`, grams > 0 ? `${grams.toFixed(1)} g` : 'no weight', p.hours > 0 ? formatHours(p.hours) : 'no time'];
    return `<label class="check"><input type="checkbox" data-plate="${i}" checked><span>${escapeHtml(text.join(' · '))}</span></label>`;
  }).join('');
  document.getElementById('plates').hidden = !plates;
  countPlates();
}

function countPlates() {
  const all = plateSet ? plateSet.plates.length : 0;
  const n = plateSet ? plateSet.ticked.size : 0;
  document.getElementById('plates-count').textContent = !all ? '' : n === all ? `${all} plates added` : `${n} of ${all} plates added`;
}

platesList.addEventListener('change', e => {
  const plate = plateSet?.plates[e.target.dataset.plate];
  if (!plate) return;
  closeUndo(); // a row put back now would bring the grams of the old ticks
  const { plates, ticked, rows, off, blank } = plateSet;
  if (e.target.checked) ticked.add(plate); else ticked.delete(plate);
  const sum = sumPlates(plates.filter(p => ticked.has(p)));
  const typed = new Set();

  const timeH = document.getElementById('time-h');
  const timeM = document.getElementById('time-m');
  if (timeH.value === fileTime[0] && timeM.value === fileTime[1]) {
    const { hrs, mins } = sum.hours > 0 ? splitHours(sum.hours) : { hrs: '', mins: '' };
    timeH.value = hrs;
    timeM.value = mins;
    fileTime = [timeH.value, timeM.value];
  } else {
    typed.add('time');
  }

  const grams = new Map(sum.filaments.map(f => [f.name, f.grams]));
  const fromFile = [];
  for (const [label, row] of rows) {
    const onSheet = filaments.includes(row);
    if (!onSheet && !off.has(row)) continue; // deleted by hand
    if (onSheet && row.grams !== fileGrams.get(row)) {
      typed.add('grams');
      fromFile.push(row);
    } else if (grams.has(label)) {
      row.grams = grams.get(label);
      fileGrams.set(row, row.grams);
      off.delete(row);
      fromFile.push(row);
    } else {
      off.add(row); // keeps its spool and cost for the next tick
    }
  }
  const files = new Set(rows.values());
  const byHand = filaments.filter(f => !files.has(f) && !(f === blank && !f.name && !f.spoolId && f.grams === ''));
  filaments.length = 0;
  filaments.push(...fromFile, ...byHand);
  plateSet.blank = null;
  if (filaments.length === 0) {
    resetFilaments();
    plateSet.blank = filaments[0];
  }
  countPlates();
  renderFilaments();
  recalc();
  if (typed.size) toast(`The ${[...typed].join(' and ')} you typed ${typed.has('grams') ? 'stay' : 'stays'}.`, true);
});

fileInput.addEventListener('change', e => {
  const f = e.target.files[0];
  if (f) handleFile(f);
  fileInput.value = '';
});
['dragenter', 'dragover'].forEach(ev => {
  dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('drag'); });
});
['dragleave', 'drop'].forEach(ev => {
  dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('drag'); });
});
dropzone.addEventListener('drop', e => {
  const f = e.dataTransfer.files[0];
  if (f) handleFile(f);
});
// A file dropped anywhere else would navigate the tab to it and lose the
// unsaved estimate; swallow those (dropzone and photo row handle their own).
['dragover', 'drop'].forEach(ev => {
  document.addEventListener(ev, e => {
    if (e.target?.closest?.('#dropzone, #photo-row')) return;
    e.preventDefault();
  });
});

// ---- defaults form ----
// A blank currency field stores '' (reads as $); anything else is cleaned.
const currencyInput = v => (String(v).trim() ? cleanSymbol(v) : '');
document.getElementById('save-settings').addEventListener('click', () => {
  Object.assign(settings, {
    filamentCost: document.getElementById('s-filament-cost').value,
    kwh:          document.getElementById('s-kwh').value,
    laborRate:    document.getElementById('s-labor-rate').value,
    failurePct:   document.getElementById('s-failure').value,
    marginPct:    document.getElementById('s-margin').value,
    estDensity:   document.getElementById('s-est-density').value,
    estFillPct:   document.getElementById('s-est-fill').value,
    marketplacePreset:             document.getElementById('s-marketplace').value,
    marketplaceCustomListing:      document.getElementById('s-mp-listing').value,
    marketplaceCustomTxnPct:       document.getElementById('s-mp-txn').value,
    marketplaceCustomPaymentPct:   document.getElementById('s-mp-pay-pct').value,
    marketplaceCustomPaymentFlat:  document.getElementById('s-mp-pay-flat').value,
    businessName:  document.getElementById('s-biz-name').value,
    businessEmail: document.getElementById('s-biz-email').value,
    businessNotes: document.getElementById('s-biz-notes').value,
    vatPct:        document.getElementById('s-vat').value,
    currencySymbol: currencyInput(document.getElementById('s-currency').value),
    quoteValidDays: document.getElementById('s-quote-valid').value,
    paymentTerms:   document.getElementById('s-pay-terms').value.slice(0, 1000),
    rushPct:        document.getElementById('s-rush').value,
    monthlyOverhead:   document.getElementById('s-overhead').value,
    monthlyPrintHours: document.getElementById('s-overhead-hours').value,
    roundTo:        document.getElementById('s-round').value,
  });
  saveJobDetails(document.getElementById('s-job-details').checked);
  showSettings();
  applyDefaultCost();
  saveSettings();
  recalc();
  toast('Settings committed');
});
/** Fill the form, and redraw the two texts elsewhere that hold a price in the currency from Defaults. */
function showSettings() {
  loadSettingsToForm();
  updateActivePrinterDisplay();
  updateSpoolDatalist();
}
document.getElementById('reset-settings').addEventListener('click', () => {
  if (!confirm('Reset all defaults to blank?')) return;
  Object.keys(settings).forEach(k => settings[k] = '');
  saveJobDetails(false);
  saveSettings();
  showSettings();
  applyDefaultCost();
  recalc();
  toast('Settings reset');
});

// ---- backup and restore ----
const MAX_BACKUP_BYTES = 50 * 1024 * 1024;

/** The day in this browser's time zone, blank for a date that cannot be read. */
function localYmd(d) {
  const p = n => String(n).padStart(2, '0');
  return isNaN(d) ? '' : `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function refreshAfterRestore() {
  const editing = getEditingProductId();
  if (editing != null && !loadProducts().some(p => String(p.id) === String(editing))) clearEditingMode();
  loadSettingsToForm();
  applyDefaultCost();
  renderSpools();
  renderPrinters();
  renderProducts();
  renderHistory();
  renderFilaments();
  updateActivePrinterDisplay();
  recalc();
}

/** Read a backup file, confirm, replace the data, offer undo. Exported for tests. */
export async function restoreFromFile(file) {
  try {
    if (file.size > MAX_BACKUP_BYTES) throw new Error('This file is too large to be a Print Pricer backup.');
    const backup = parseBackup(await file.text());
    const day = localYmd(new Date(backup.exportedAt));
    const when = day ? ` from ${day}` : '';
    const where = isInCloudMode() ? 'in this browser and in your group, for every member' : 'in this browser';
    if (!confirm(`Restore the backup${when}? It holds ${describeBackup(backup) || 'nothing'}.

`
      + `These replace what is ${where} now.`)) return;
    const before = buildBackup();
    restoreBackup(backup);
    refreshAfterRestore();
    if (isInCloudMode()) logActivity('restored a backup');
    toastWithUndo('Backup restored', () => {
      try {
        restoreBackup(before);
      } catch {
        toast('Browser storage is full: the restore was not undone, nothing was changed.', true);
        return;
      }
      refreshAfterRestore();
      toast('Restore undone');
    });
  } catch (err) {
    toast(friendlyError(err, 'Could not restore this backup.'), true);
  }
}

document.getElementById('backup-download').addEventListener('click', () => {
  downloadFile(`printpricer-backup-${localYmd(new Date())}.json`, JSON.stringify(buildBackup()), 'application/json');
  toast('Backup downloaded');
});
const backupFile = document.getElementById('backup-file');
document.getElementById('backup-restore').addEventListener('click', () => backupFile.click());
backupFile.addEventListener('change', async () => {
  const file = backupFile.files && backupFile.files[0];
  backupFile.value = '';
  if (file) await restoreFromFile(file);
});

// ---- estimate sheet (time fields → recalc) ----
document.getElementById('time-h').addEventListener('input', recalc);
document.getElementById('time-m').addEventListener('input', recalc);
// B7: units in this order (clamped to a whole number >= 1 by computeCost)
document.getElementById('quantity')?.addEventListener('input', e => {
  addons.quantity = e.target.value;
  renderFilaments(); // B7: spool shortages count every unit
  recalc();
});

// B14: rush job toggles the surcharge from Defaults
document.getElementById('rush-job')?.addEventListener('change', e => {
  addons.rush = e.target.value === 'rush';
  recalc();
});

// ---- estimate sheet notes + target sell price ----
document.getElementById('print-notes')?.addEventListener('input', e => {
  addons.notes = e.target.value;
});
document.getElementById('print-target-price')?.addEventListener('input', e => {
  addons.sellPrice = e.target.value; recalc();
});
document.getElementById('customer-name').addEventListener('input', e => {
  addons.customerName = e.target.value;
});
document.getElementById('customer-contact').addEventListener('input', e => {
  addons.customerContact = e.target.value;
});

// ---- estimate sheet photos (multiple) ----
//
// addons.photos is the source of truth (array of JPEG data URLs).
// renderPhotos rebuilds the row of thumbnails + a trailing "+ ADD PHOTO"
// cell. Click on the add cell opens the (multi-select) file picker; click
// on a thumbnail's × removes that single photo.
const photoRow   = document.getElementById('photo-row');
const photoInput = document.getElementById('photo-input');

function renderPhotos() {
  if (!photoRow) return;
  const photos = Array.isArray(addons.photos) ? addons.photos : [];
  const total = photos.length;
  const cells = photos.map((src, i) => {
    const ariaLabel = i === 0
      ? `Primary photo (catalog thumbnail) — photo 1 of ${total}`
      : `Photo ${i + 1} of ${total}`;
    return `
    <div class="photo-cell${i === 0 ? ' is-primary' : ''}" data-i="${i}" draggable="true"
         role="listitem"
         aria-label="${ariaLabel}"
         ${i === 0 ? 'aria-current="true"' : ''}
         title="Drag to reorder, or use ←/→ buttons${i === 0 ? ' · this is the primary photo (catalog thumbnail)' : ''}">
      ${safeImageSrc(src) ? `<img src="${escapeHtml(safeImageSrc(src))}" alt="">` : ''}
      ${i === 0 ? '<span class="photo-primary-badge" aria-hidden="true">primary</span>' : ''}
      <span class="photo-remove-btn" data-photo-remove="${i}" role="button" tabindex="0" aria-label="Remove photo">×</span>
      <span class="photo-move-btn photo-move-left"  data-photo-move-left="${i}"  role="button" tabindex="0" aria-label="Move photo left"  ${i === 0         ? 'aria-disabled="true"' : ''}>←</span>
      <span class="photo-move-btn photo-move-right" data-photo-move-right="${i}" role="button" tabindex="0" aria-label="Move photo right" ${i === total - 1 ? 'aria-disabled="true"' : ''}>→</span>
    </div>
  `;
  }).join('');
  photoRow.innerHTML = cells + `
    <button type="button" class="photo-add" id="photo-add-btn" aria-label="Add photo">+ ADD<br>PHOTO</button>
  `;
  // Set role="list" on the container so the photo-cell listitems are announced as a group
  photoRow.setAttribute('role', 'list');
}
// Other modules (archive load, product load, reset) replace addons.photos
// and dispatch this event to refresh the preview. We also use it as the
// auto-expand trigger for the "Add details" disclosure: any state change
// that touches photos/notes/sellPrice flows through here.
document.addEventListener('photo:render', renderPhotos);
document.addEventListener('photo:render', maybeExpandDetails);

// ---- "Add details" disclosure (Photos / Notes / Target sell price) ----
//
// Most one-off estimates don't need these three fields, so they're
// hidden by default behind a single "+ Add details" CTA. Auto-expands
// when an existing product/archive load populates any of them.
const detailsToggle = document.getElementById('print-details-toggle');
const detailsWrap   = document.getElementById('print-details');

function expandDetails() {
  detailsWrap?.classList.remove('collapsed');
  detailsToggle?.classList.add('hidden');
}
function collapseDetails() {
  detailsWrap?.classList.add('collapsed');
  detailsToggle?.classList.remove('hidden');
}
function maybeExpandDetails() {
  const hasPhotos = Array.isArray(addons.photos) && addons.photos.length > 0;
  const hasNotes  = (addons.notes || '').trim().length > 0;
  const hasTarget = (+addons.sellPrice || 0) > 0;
  const hasCustomer = !!(String(addons.customerName || '').trim() || String(addons.customerContact || '').trim());
  if (hasPhotos || hasNotes || hasTarget || hasCustomer) expandDetails();
  else                                    collapseDetails();
}
detailsToggle?.addEventListener('click', expandDetails);

function movePhoto(fromIdx, toIdx) {
  if (!Array.isArray(addons.photos)) return;
  if (toIdx < 0 || toIdx >= addons.photos.length) return;
  const [moved] = addons.photos.splice(fromIdx, 1);
  addons.photos.splice(toIdx, 0, moved);
  renderPhotos();
}
// Delegated click handler — covers the +Add button, per-photo × remove,
// and the ←/→ reorder buttons. Stays valid across re-renders.
photoRow?.addEventListener('click', e => {
  const removeBtn = e.target.closest('[data-photo-remove]');
  if (removeBtn) {
    e.stopPropagation();
    const i = +removeBtn.dataset.photoRemove;
    if (Array.isArray(addons.photos)) {
      addons.photos.splice(i, 1);
      renderPhotos();
    }
    return;
  }
  const moveLeft = e.target.closest('[data-photo-move-left]');
  if (moveLeft && moveLeft.getAttribute('aria-disabled') !== 'true') {
    e.stopPropagation();
    const i = +moveLeft.dataset.photoMoveLeft;
    movePhoto(i, i - 1);
    return;
  }
  const moveRight = e.target.closest('[data-photo-move-right]');
  if (moveRight && moveRight.getAttribute('aria-disabled') !== 'true') {
    e.stopPropagation();
    const i = +moveRight.dataset.photoMoveRight;
    movePhoto(i, i + 1);
    return;
  }
  if (e.target.closest('#photo-add-btn')) {
    photoInput?.click();
  }
});
// Keyboard activation for the role="button" spans (×, ←, →) — Enter/Space
// triggers the same flow as click since these aren't real <button>s.
photoRow?.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  if (!e.target.closest('[data-photo-remove], [data-photo-move-left], [data-photo-move-right]')) return;
  e.preventDefault();
  e.target.click();
});

photoInput?.addEventListener('change', async e => {
  const files = Array.from(e.target.files || []);
  e.target.value = ''; // allow re-selecting the same file(s)
  if (!files.length) return;
  if (!Array.isArray(addons.photos)) addons.photos = [];
  for (const file of files) {
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      addons.photos.push(dataUrl);
    } catch (err) {
      toast(err.message || `Could not load ${file.name}`, true);
    }
  }
  renderPhotos();
});

// Drag-and-drop reorder. The first photo in the array is the "primary"
// (used as the catalog thumbnail). Reordering = changing which photo
// is first. Delegated handlers stay valid across re-renders.
let dragFromIdx = null;
photoRow?.addEventListener('dragstart', e => {
  // Don't initiate a drag when the user is grabbing one of the small
  // overlay buttons (×, ←, →). They're inside .photo-cell but should
  // behave as buttons, not as drag handles.
  if (e.target.closest('[data-photo-remove], [data-photo-move-left], [data-photo-move-right]')) {
    e.preventDefault();
    return;
  }
  const cell = e.target.closest('.photo-cell');
  if (!cell) return;
  dragFromIdx = +cell.dataset.i;
  cell.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  // Setting any data is required for drag to actually start in some browsers
  try { e.dataTransfer.setData('text/plain', String(dragFromIdx)); } catch {}
});
photoRow?.addEventListener('dragend', e => {
  const cell = e.target.closest('.photo-cell');
  if (cell) cell.classList.remove('dragging');
  // Clear lingering drag-over highlight on every cell
  photoRow.querySelectorAll('.photo-cell.drag-over').forEach(c => c.classList.remove('drag-over'));
  dragFromIdx = null;
});
photoRow?.addEventListener('dragover', e => {
  const cell = e.target.closest('.photo-cell');
  if (!cell || dragFromIdx === null) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  // Highlight only the hovered drop target
  photoRow.querySelectorAll('.photo-cell.drag-over').forEach(c => {
    if (c !== cell) c.classList.remove('drag-over');
  });
  if (+cell.dataset.i !== dragFromIdx) cell.classList.add('drag-over');
});
photoRow?.addEventListener('dragleave', e => {
  const cell = e.target.closest('.photo-cell');
  if (cell) cell.classList.remove('drag-over');
});
photoRow?.addEventListener('drop', e => {
  e.preventDefault();
  const cell = e.target.closest('.photo-cell');
  if (!cell || dragFromIdx === null) return;
  const toIdx = +cell.dataset.i;
  if (toIdx === dragFromIdx) return;
  const fromIdx = dragFromIdx;
  dragFromIdx = null;
  movePhoto(fromIdx, toIdx);
});

// Initial render so the "+ ADD PHOTO" cell is visible on first paint.
renderPhotos();

// ---- estimate sheet add-ons (labor, packaging, shipping) ----
document.getElementById('addon-labor').addEventListener('input', e => {
  addons.laborMinutes = e.target.value; recalc();
});
document.getElementById('addon-packaging').addEventListener('input', e => {
  addons.packagingCost = e.target.value; recalc();
});
document.getElementById('addon-shipping').addEventListener('input', e => {
  addons.shippingCost = e.target.value; recalc();
});

// ---- BOM rows (estimate sheet) ----
//
// addons.bom is the source of truth. Render builds the DOM from it; input
// events update specific entries; +/× buttons add/remove. Keep DOM and
// state in lockstep so cloud syncs and product loads can fully replace
// addons.bom and dispatch a 'bom:render' event to refresh the UI.

// Collapse the BOM block when there are no items. Once the user adds even
// one item the full block reveals; if they later remove every row the block
// re-collapses (a clean default for the common one-off-quote case).
function updateBomCollapseState() {
  const block = document.querySelector('.bom-block');
  if (!block) return;
  const isEmpty = !addons.bom || addons.bom.length === 0;
  block.classList.toggle('collapsed', isEmpty);
}

function renderBomRows() {
  const wrap = document.getElementById('bom-rows');
  if (!wrap) return;
  updateBomCollapseState();
  if (!addons.bom || addons.bom.length === 0) {
    wrap.innerHTML = '';
    return;
  }
  wrap.innerHTML = addons.bom.map((b, i) => `
    <div class="bom-row" data-i="${i}">
      <input type="text"   aria-label="Item ${i + 1} name" placeholder="M3 screw"  value="${escapeHtml(b.name || '')}" data-bom-k="name">
      <input type="number" aria-label="Item ${i + 1} quantity" placeholder="qty"       min="0" step="1"    value="${escapeHtml(b.qty || '')}"      data-bom-k="qty">
      <input type="number" aria-label="Item ${i + 1} unit cost" placeholder="unit cost" min="0" step="0.01" value="${escapeHtml(b.unitCost || '')}" data-bom-k="unitCost">
      <button type="button" class="icon-btn" data-bom-remove="${i}" aria-label="Remove item ${i + 1}"><span aria-hidden="true">×</span></button>
    </div>
  `).join('');
}

function wireBomEvents() {
  const wrap = document.getElementById('bom-rows');
  if (!wrap) return;
  // Delegated input — pick up changes to any field on any row.
  wrap.addEventListener('input', e => {
    const row = e.target.closest('.bom-row');
    if (!row) return;
    const i = +row.dataset.i;
    const k = e.target.dataset.bomK;
    if (!k || !addons.bom[i]) return;
    addons.bom[i][k] = e.target.value;
    recalc();
  });
  // Delegated remove button.
  wrap.addEventListener('click', e => {
    const btn = e.target.closest('[data-bom-remove]');
    if (!btn) return;
    const i = +btn.dataset.bomRemove;
    addons.bom.splice(i, 1);
    renderBomRows();
    recalc();
  });
}

function addBomRowAndFocus() {
  if (!Array.isArray(addons.bom)) addons.bom = [];
  addons.bom.push({ name: '', qty: '', unitCost: '' });
  renderBomRows();
  // Focus the new row's first input
  const wrap = document.getElementById('bom-rows');
  const last = wrap?.querySelector('.bom-row:last-child input[data-bom-k="name"]');
  last?.focus();
  recalc();
}
// "+ Add item" inside the expanded block
document.getElementById('add-bom-row')?.addEventListener('click', addBomRowAndFocus);
// "+ Add hardware" CTA shown when block is collapsed (empty BOM)
document.getElementById('bom-expand-btn')?.addEventListener('click', addBomRowAndFocus);

// Other modules (products.js loadProductIntoEstimate, archive.js applyEntryToSheet)
// fully replace addons.bom and dispatch this event to trigger a re-render.
document.addEventListener('bom:render', renderBomRows);
// Another sheet was loaded, so the last file's plates and time no longer describe it.
document.addEventListener('bom:render', () => { fileTime = null; showPlates(null); });

wireBomEvents();
renderBomRows();

// ---- save-as-product / update-product buttons ----
document.getElementById('save-as-product')?.addEventListener('click', () => {
  saveEstimateAsProduct({ asNew: true });
});
document.getElementById('update-product')?.addEventListener('click', () => {
  saveEstimateAsProduct({ asNew: false });
});
document.getElementById('print-estimate')?.addEventListener('click', () => {
  printEstimate();
});

// ---- marketplace dropdown: toggle custom panel ----
document.getElementById('s-marketplace').addEventListener('change', e => {
  const custom = document.getElementById('marketplace-custom');
  if (custom) custom.style.display = e.target.value === 'custom' ? '' : 'none';
});

// ---- auth + group UI ----
initAuthUI();
updateAccountUI();
renderGroupSection();

// ---- spools / printers / filaments / archive / products ----
initSpoolsUI();
initPrintersUI();
initFilamentsUI();
initArchive();
initProductsUI();

// ---- onboarding + help ----
initOnboarding();
initHelp();
initSharedQuote();

// ---- keyboard shortcuts ----
document.addEventListener('keydown', e => {
  // Don't intercept when typing in inputs. A file field and a tick box take no
  // typing and keep the focus once used, so they don't count.
  const tag = (e.target.tagName || '').toUpperCase();
  const inField = (tag === 'INPUT' && !['file', 'checkbox'].includes(e.target.type)) || tag === 'TEXTAREA' || tag === 'SELECT' || !!e.target.isContentEditable;
  const overlayOpen = ['account-modal', 'help-modal', 'picker-overlay'].some(id => document.getElementById(id)?.classList.contains('show'));
  // Ctrl+P / Cmd+P on the Estimate pane → custom spec-sheet print.
  // Browsers' default Ctrl+P would print the entire app page (layer
  // tabs, dropzone, all). We intercept only when there's actually
  // something to print; otherwise let the browser default proceed
  // (so Ctrl+P on Archive still works the way the user expects).
  if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 'P')) {
    const onEstimate = activePane() === 'calc';
    if (onEstimate) {
      if (displayedTotal() > 0) {
        e.preventDefault();
        printEstimate();
        return;
      }
    }
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    const onEstimate = activePane() === 'calc';
    const modalOpen = document.getElementById('account-modal')?.classList.contains('show');
    if (!onEstimate || modalOpen || overlayOpen) return;
    e.preventDefault();
    document.getElementById('save-quote').click();
  } else if (!inField && !overlayOpen && !e.ctrlKey && !e.altKey && !e.metaKey && /^[1-6]$/.test(e.key)) {
    const idx = +e.key - 1;
    const tabs = document.querySelectorAll('.layer');
    if (tabs[idx]) tabs[idx].click();
  }
});

// ---- initial render ----
// First-load class enables block-stagger-reveal animation; removed after the
// initial paint so subsequent tab switches don't restart it.
document.body.classList.add('first-load');
resetFilaments();
renderFilaments();
loadSettingsToForm();
updateActivePrinterDisplay();
recalc();
initStickyTotal();
requestAnimationFrame(() => {
  setTimeout(() => document.body.classList.remove('first-load'), 800);
});

// ---- cloud: load the SDK and start the auth listener after first paint ----
// rAF runs before the paint, the timeout after it, so local-only users never wait.
requestAnimationFrame(() => setTimeout(startAuthListener, 0));
