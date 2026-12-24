import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, docHandlers } from './helpers/env.js';

// Elements main.js captures at import time must stay the same objects, so this
// file never calls resetEnv/resetApp (they would orphan those captures).
const { handleFile } = await import('../printpricer/js/main.js');
const { settings, defaultSettings, filaments, addons, SETTINGS_KEY, JOB_DETAILS_KEY } = await import('../printpricer/js/state.js');
const { loadJobDetails, buildBackup } = await import('../printpricer/js/storage.js');
const { loadSettingsToForm } = await import('../printpricer/js/calc.js');
const { readFileSync } = await import('node:fs');
const prusa = readFileSync(new URL('./fixtures/prusa.gcode', import.meta.url), 'utf8');

const photoRow = el('photo-row');
const toastEl = () => el('toast');

function reset() {
  localStorage.clear();
  for (const k of Object.keys(settings)) delete settings[k];
  Object.assign(settings, defaultSettings);
  filaments.length = 0;
  Object.assign(addons, { laborMinutes: '', packagingCost: '', shippingCost: '', bom: [], notes: '', sellPrice: '', photos: [] });
  toastEl().classList.remove('error');
  toastEl().textContent = '';
}
beforeEach(reset);

const tick = () => new Promise(r => setTimeout(r, 5));
const gcodeFile = (name, text) => ({ name, text: async () => text });
function target(map = {}, extra = {}) {
  return { closest: sel => { for (const k of Object.keys(map)) if (sel.includes(k)) return map[k]; return null; }, ...extra };
}
function cell(i, cls = []) {
  const classes = new Set(cls);
  return { dataset: { i: String(i) }, classList: { add: c => classes.add(c), remove: c => classes.delete(c), has: c => classes.has(c) } };
}

describe('file dropzone and input', () => {
  it('loads a .gcode: time fields, filaments, print name, toast', async () => {
    await handleFile(gcodeFile('Benchy.gcode', prusa));
    assert.ok(el('time-h').value > 0 || el('time-m').value > 0);
    assert.ok(filaments.length > 0);
    assert.equal(el('print-name').value, 'Benchy');
    assert.match(toastEl().textContent, /^Loaded/);
  });
  it('loads exact hours and minutes, including a sub-hour print', async () => {
    el('time-h').value = ''; el('time-m').value = '';
    await handleFile(gcodeFile('a.gcode', prusa));
    assert.equal(el('time-h').value, 1);
    assert.equal(el('time-m').value, 24);
    el('time-h').value = ''; el('time-m').value = '';
    const short = prusa.replace('= 1h 23m 45s', '= 30m 0s');
    await handleFile(gcodeFile('b.gcode', short));
    assert.equal(el('time-h').value, 0);
    assert.equal(el('time-m').value, 30);
  });
  it('rejects an unsupported extension with an error toast', async () => {
    await handleFile(gcodeFile('pic.png', ''));
    assert.equal(toastEl().textContent, 'Use a .gcode, .bgcode, .3mf or .stl file');
    assert.ok(toastEl().classList.contains('error'));
  });
  it('rejects a gcode with no time or filament data', async () => {
    await handleFile(gcodeFile('empty.gcode', '; nothing here\nG1 X1'));
    assert.equal(toastEl().textContent, 'No time or filament data found in this file');
  });
  it('ignores a missing file', async () => {
    await handleFile(null);
    assert.equal(toastEl().textContent, '');
  });
  it('file input change loads the first file and clears the input', async () => {
    const input = el('file-input');
    input.value = 'C:\\x.gcode';
    await fire('file-input', 'change', { target: { files: [gcodeFile('Cube.gcode', prusa)] } });
    await tick();
    assert.equal(el('print-name').value, 'Cube');
    assert.equal(input.value, '');
  });
  it('file input change with no file does nothing', async () => {
    el('print-name').value = '';
    await fire('file-input', 'change', { target: { files: [] } });
    assert.equal(el('print-name').value, '');
  });
  it('drop on the dropzone loads the file and clears the drag class', async () => {
    el('dropzone').classList.add('drag');
    const e = { dataTransfer: { files: [gcodeFile('Dropped.gcode', prusa)] } };
    await fire('dropzone', 'drop', e);
    await tick();
    assert.equal(el('print-name').value, 'Dropped');
    assert.equal(el('dropzone').classList.contains('drag'), false);
  });
  it('dragenter/dragover add the drag class, dragleave removes it', async () => {
    await fire('dropzone', 'dragenter');
    assert.equal(el('dropzone').classList.contains('drag'), true);
    await fire('dropzone', 'dragleave');
    assert.equal(el('dropzone').classList.contains('drag'), false);
    await fire('dropzone', 'dragover');
    assert.equal(el('dropzone').classList.contains('drag'), true);
  });
  it('a newer file supersedes one still parsing', async () => {
    let release;
    const slow = { name: 'slow.gcode', text: () => new Promise(r => { release = () => r(prusa); }) };
    const first = handleFile(slow);
    await handleFile(gcodeFile('fast.gcode', prusa));
    release();
    await first;
    assert.equal(el('print-name').value, 'fast');
  });
});

describe('settings buttons', () => {
  it('save-settings copies the form into settings and localStorage', async () => {
    el('s-filament-cost').value = '33';
    el('s-kwh').value = '0.2';
    el('s-marketplace').value = 'custom';
    el('s-mp-txn').value = '7';
    el('s-biz-name').value = 'Acme';
    await fire('save-settings', 'click');
    assert.equal(settings.filamentCost, '33');
    assert.equal(settings.kwh, '0.2');
    assert.equal(settings.marketplacePreset, 'custom');
    assert.equal(settings.marketplaceCustomTxnPct, '7');
    assert.equal(settings.businessName, 'Acme');
    const stored = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    assert.equal(stored.filamentCost, '33');
    assert.equal(stored.businessName, 'Acme');
    assert.equal(toastEl().textContent, 'Settings committed');
  });
  it('B14: save-settings stores the rush rate and rounding, and the rush select toggles addons.rush', async () => {
    el('s-rush').value = '15';
    el('s-round').value = 'whole';
    await fire('save-settings', 'click');
    assert.equal(settings.rushPct, '15');
    assert.equal(settings.roundTo, 'whole');
    el('s-overhead').value = '100';
    el('s-overhead-hours').value = '50';
    await fire('save-settings', 'click');
    assert.equal(settings.monthlyOverhead, '100');
    assert.equal(settings.monthlyPrintHours, '50');
    assert.equal(el('overhead-rate').textContent, '= $2.00 per print hour');
    await fire('rush-job', 'change', { target: { value: 'rush' } });
    assert.equal(addons.rush, true);
    await fire('rush-job', 'change', { target: { value: '' } });
    assert.equal(addons.rush, false);
  });
  it('B43: keeps the customer details box on this device, off by default, never in the settings', async () => {
    loadSettingsToForm();
    assert.equal(el('s-job-details').checked, false);
    el('s-job-details').checked = true;
    assert.equal(loadJobDetails(), false); // nothing changes before Save
    await fire('save-settings', 'click');
    assert.equal(loadJobDetails(), true);
    assert.equal(el('s-job-details').checked, true);
    // a new settings field would be refused by the group's rules
    assert.doesNotMatch(localStorage.getItem(SETTINGS_KEY), /detail/i);
    assert.doesNotMatch(JSON.stringify(buildBackup()), /customerJobDetails/i);
    el('s-job-details').checked = false;
    await fire('save-settings', 'click');
    assert.equal(loadJobDetails(), false);
    assert.equal(localStorage.getItem(JOB_DETAILS_KEY), null);
    el('s-job-details').checked = true;
    await fire('save-settings', 'click');
    const realConfirm = globalThis.confirm;
    globalThis.confirm = () => true;
    try { await fire('reset-settings', 'click'); } finally { globalThis.confirm = realConfirm; }
    assert.equal(loadJobDetails(), false);
    assert.equal(el('s-job-details').checked, false);
  });
  it('reset-settings blanks everything and reloads the form when confirmed', async () => {
    const realConfirm = globalThis.confirm;
    globalThis.confirm = () => true;
    try {
      settings.filamentCost = '25';
      el('s-filament-cost').value = '25';
      await fire('reset-settings', 'click');
    } finally { globalThis.confirm = realConfirm; }
    assert.equal(settings.filamentCost, '');
    assert.equal(el('s-filament-cost').value, '');
    assert.equal(JSON.parse(localStorage.getItem(SETTINGS_KEY)).filamentCost, '');
    assert.equal(toastEl().textContent, 'Settings reset');
  });
  it('reset-settings does nothing when declined', async () => {
    const realConfirm = globalThis.confirm;
    globalThis.confirm = () => false;
    try {
      settings.filamentCost = '25';
      await fire('reset-settings', 'click');
    } finally { globalThis.confirm = realConfirm; }
    assert.equal(settings.filamentCost, '25');
    assert.equal(localStorage.getItem(SETTINGS_KEY), null);
  });
  it('marketplace dropdown shows the custom panel only for custom', async () => {
    await fire('s-marketplace', 'change', { target: { value: 'custom' } });
    assert.equal(el('marketplace-custom').style.display, '');
    await fire('s-marketplace', 'change', { target: { value: 'etsy' } });
    assert.equal(el('marketplace-custom').style.display, 'none');
  });
});

describe('notes, target price and add-ons', () => {
  it('print-notes writes addons.notes', async () => {
    await fire('print-notes', 'input', { target: { value: 'sand edges' } });
    assert.equal(addons.notes, 'sand edges');
  });
  it('target price writes addons.sellPrice', async () => {
    await fire('print-target-price', 'input', { target: { value: '19.5' } });
    assert.equal(addons.sellPrice, '19.5');
  });
  it('labour, packaging and shipping inputs write addons', async () => {
    await fire('addon-labor', 'input', { target: { value: '15' } });
    await fire('addon-packaging', 'input', { target: { value: '1.25' } });
    await fire('addon-shipping', 'input', { target: { value: '4' } });
    assert.equal(addons.laborMinutes, '15');
    assert.equal(addons.packagingCost, '1.25');
    assert.equal(addons.shippingCost, '4');
  });
  it('shipping input triggers a recalc that updates the breakdown', async () => {
    el('bd-shipping').textContent = 'stale';
    await fire('addon-shipping', 'input', { target: { value: '4' } });
    assert.match(el('bd-shipping').textContent, /4\.00/);
  });
  it('time fields trigger a recalc', async () => {
    el('bd-total').textContent = 'stale';
    el('time-h').value = '2';
    await fire('time-h', 'input');
    assert.notEqual(el('bd-total').textContent, 'stale');
    el('bd-total').textContent = 'stale';
    await fire('time-m', 'input');
    assert.notEqual(el('bd-total').textContent, 'stale');
  });
});

describe('photos', () => {
  const photos3 = () => { addons.photos = ['data:image/png;base64,a', 'data:image/png;base64,b', 'data:image/png;base64,c']; };
  async function render() { await Promise.all(docHandlers('photo:render').map(h => h())); }

  it('renders thumbnails, primary badge, aria labels and add cell', async () => {
    photos3();
    await render();
    const h = photoRow.innerHTML;
    assert.equal((h.match(/class="photo-cell/g) || []).length, 3);
    assert.equal((h.match(/photo-primary-badge/g) || []).length, 1);
    assert.match(h, /Primary photo \(catalog thumbnail\) .{1,3} photo 1 of 3/);
    assert.match(h, /Photo 3 of 3/);
    assert.match(h, /id="photo-add-btn"/);
    assert.match(h, /src="data:image\/png;base64,b"/);
    assert.equal(photoRow.getAttribute('role'), 'list');
  });
  it('first cell has move-left disabled, last has move-right disabled', async () => {
    photos3();
    await render();
    const left0 = photoRow.innerHTML.match(/data-photo-move-left="0"[^>]*>/)[0];
    const right2 = photoRow.innerHTML.match(/data-photo-move-right="2"[^>]*>/)[0];
    const left1 = photoRow.innerHTML.match(/data-photo-move-left="1"[^>]*>/)[0];
    assert.match(left0, /aria-disabled="true"/);
    assert.match(right2, /aria-disabled="true"/);
    assert.doesNotMatch(left1, /aria-disabled/);
  });
  it('photo:render auto-expands the details block when photos, notes or target exist', async () => {
    const wrap = el('print-details'), toggle = el('print-details-toggle');
    addons.photos = [];
    await render();
    assert.ok(wrap.classList.contains('collapsed'));
    assert.equal(toggle.classList.contains('hidden'), false);
    addons.notes = 'n';
    await render();
    assert.equal(wrap.classList.contains('collapsed'), false);
    assert.ok(toggle.classList.contains('hidden'));
    addons.notes = '';
    addons.sellPrice = '12';
    await render();
    assert.equal(wrap.classList.contains('collapsed'), false);
    addons.sellPrice = '';
    await render();
    assert.ok(wrap.classList.contains('collapsed'));
  });
  it('the Add details button expands the disclosure', async () => {
    const wrap = el('print-details'), toggle = el('print-details-toggle');
    wrap.classList.add('collapsed');
    await fire('print-details-toggle', 'click');
    assert.equal(wrap.classList.contains('collapsed'), false);
    assert.ok(toggle.classList.contains('hidden'));
  });
  it('remove button deletes that photo and re-renders', async () => {
    photos3();
    await fire('photo-row', 'click', { target: target({ '[data-photo-remove]': { dataset: { photoRemove: '1' } } }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,a', 'data:image/png;base64,c']);
    assert.equal((photoRow.innerHTML.match(/class="photo-cell/g) || []).length, 2);
  });
  it('move-right and move-left buttons reorder', async () => {
    photos3();
    await fire('photo-row', 'click', { target: target({ '[data-photo-move-right]': { dataset: { photoMoveRight: '0' }, getAttribute: () => null } }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,b', 'data:image/png;base64,a', 'data:image/png;base64,c']);
    await fire('photo-row', 'click', { target: target({ '[data-photo-move-left]': { dataset: { photoMoveLeft: '2' }, getAttribute: () => null } }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,b', 'data:image/png;base64,c', 'data:image/png;base64,a']);
  });
  it('disabled move buttons and out-of-range moves leave order alone', async () => {
    photos3();
    await fire('photo-row', 'click', { target: target({ '[data-photo-move-left]': { dataset: { photoMoveLeft: '0' }, getAttribute: () => 'true' } }) });
    await fire('photo-row', 'click', { target: target({ '[data-photo-move-right]': { dataset: { photoMoveRight: '2' }, getAttribute: () => null } }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,a', 'data:image/png;base64,b', 'data:image/png;base64,c']);
  });
  it('the add cell opens the file picker', async () => {
    let clicked = 0;
    el('photo-input').click = () => { clicked++; };
    await fire('photo-row', 'click', { target: target({ '#photo-add-btn': {} }) });
    assert.equal(clicked, 1);
  });
  it('Enter/Space on a role=button span clicks it; other keys and targets are ignored', async () => {
    let clicks = 0, prevented = 0;
    const btn = { click: () => { clicks++; }, closest: () => ({}) };
    const mk = key => ({ key, target: btn, preventDefault: () => { prevented++; } });
    for (const key of ['Enter', ' ']) await fire('photo-row', 'keydown', mk(key));
    assert.equal(clicks, 2);
    assert.equal(prevented, 2);
    await fire('photo-row', 'keydown', mk('a'));
    await fire('photo-row', 'keydown', { key: 'Enter', target: { click: () => { clicks++; }, closest: () => null } });
    assert.equal(clicks, 2);
  });
  it('photo input with no files does nothing; failed image load toasts an error', async () => {
    await fire('photo-input', 'change', { target: { files: [], value: 'x' } });
    assert.deepEqual(addons.photos, []);
    await fire('photo-input', 'change', { target: { files: [{ name: 'bad.jpg' }], value: 'x' } });
    assert.deepEqual(addons.photos, []);
    assert.ok(toastEl().classList.contains('error'));
    assert.ok(toastEl().textContent.length > 0);
  });
  it('drag and drop reorders: dragstart, dragover highlight, drop moves the photo', async () => {
    photos3();
    const c0 = cell(0), c2 = cell(2);
    const dt = { setData() {}, effectAllowed: '', dropEffect: '' };
    await fire('photo-row', 'dragstart', { target: target({ '.photo-cell': c0 }), dataTransfer: dt });
    assert.ok(c0.classList.has('dragging'));
    assert.equal(dt.effectAllowed, 'move');
    await fire('photo-row', 'dragover', { target: target({ '.photo-cell': c2 }), dataTransfer: dt });
    assert.ok(c2.classList.has('drag-over'));
    assert.equal(dt.dropEffect, 'move');
    await fire('photo-row', 'dragleave', { target: target({ '.photo-cell': c2 }) });
    assert.equal(c2.classList.has('drag-over'), false);
    await fire('photo-row', 'drop', { target: target({ '.photo-cell': c2 }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,b', 'data:image/png;base64,c', 'data:image/png;base64,a']);
  });
  it('dragover on the dragged cell itself adds no highlight', async () => {
    photos3();
    const c1 = cell(1);
    const dt = { setData() {}, effectAllowed: '', dropEffect: '' };
    await fire('photo-row', 'dragstart', { target: target({ '.photo-cell': c1 }), dataTransfer: dt });
    await fire('photo-row', 'dragover', { target: target({ '.photo-cell': c1 }), dataTransfer: dt });
    assert.equal(c1.classList.has('drag-over'), false);
    await fire('photo-row', 'dragend', { target: target({}) });
  });
  it('a completed drop clears the drag so a second drop is a no-op', async () => {
    photos3();
    await fire('photo-row', 'dragstart', { target: target({ '.photo-cell': cell(0) }), dataTransfer: { setData() {} } });
    await fire('photo-row', 'drop', { target: target({ '.photo-cell': cell(2) }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,b', 'data:image/png;base64,c', 'data:image/png;base64,a']);
    await fire('photo-row', 'drop', { target: target({ '.photo-cell': cell(2) }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,b', 'data:image/png;base64,c', 'data:image/png;base64,a']);
  });
  it('dragend clears the dragging class and a later drop is a no-op', async () => {
    photos3();
    const c0 = cell(0, ['dragging']);
    const dt = { setData() {}, effectAllowed: '' };
    await fire('photo-row', 'dragstart', { target: target({ '.photo-cell': c0 }), dataTransfer: dt });
    await fire('photo-row', 'dragend', { target: target({ '.photo-cell': c0 }) });
    assert.equal(c0.classList.has('dragging'), false);
    await fire('photo-row', 'drop', { target: target({ '.photo-cell': cell(2) }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,a', 'data:image/png;base64,b', 'data:image/png;base64,c']);
  });
  it('dragstart on an overlay button is cancelled', async () => {
    let prevented = false;
    await fire('photo-row', 'dragstart', {
      target: target({ '[data-photo-remove]': {} }), preventDefault: () => { prevented = true; },
    });
    assert.equal(prevented, true);
  });
  it('dropping a photo on its own cell does not reorder', async () => {
    photos3();
    await fire('photo-row', 'dragstart', { target: target({ '.photo-cell': cell(1) }), dataTransfer: { setData() {} } });
    await fire('photo-row', 'drop', { target: target({ '.photo-cell': cell(1) }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,a', 'data:image/png;base64,b', 'data:image/png;base64,c']);
    // the drag is still live after a same-cell drop, so a drop elsewhere moves it
    await fire('photo-row', 'drop', { target: target({ '.photo-cell': cell(2) }) });
    assert.deepEqual(addons.photos, ['data:image/png;base64,a', 'data:image/png;base64,c', 'data:image/png;base64,b']);
    await fire('photo-row', 'dragend', { target: target({}) });
  });
});

describe('plates of a sliced 3MF (B49)', () => {
  const realZip = globalThis.JSZip;
  afterEach(() => { globalThis.JSZip = realZip; });
  const twoPlates = () => Object.assign(
    readFileSync(new URL('./fixtures/sliced-multiplate.3mf', import.meta.url)), { name: 'Set.3mf' });
  // Two plates that share one filament: 10 g and 1 h, 20 g and 2 h.
  const sharedPlates = () => {
    const xml = [1, 2].map(n => `<plate><metadata key="index" value="${n}"/><metadata key="prediction" value="${n * 3600}"/>` +
      `<filament id="1" type="PLA" color="#FF0000FF" used_g="${n * 10}"/></plate>`).join('');
    const files = { 'Metadata/slice_info.config': { dir: false, async: async () => `<config>${xml}</config>` } };
    globalThis.JSZip = { loadAsync: async () => ({ files, file: p => files[p] || null }) };
    return { name: 'Shared.3mf' };
  };
  const tickPlate = (i, checked) => fire('plates-list', 'change', { target: { dataset: { plate: String(i) }, checked } });
  const sheet = () => filaments.map(f => [f.name, f.grams]);
  const time = () => [String(el('time-h').value), String(el('time-m').value)];
  const line = () => el('plates-count').textContent;
  const shown = () => !el('plates').hidden;
  const ALL = [['PLA #FF0000FF', '10.00'], ['Filament 2', '2.50'], ['PETG', '20.00'], ['PLA #00FF00FF', '5.00']];

  it('adds up both plates and says so, with a tick for each', async () => {
    await handleFile(twoPlates());
    assert.deepEqual(time(), ['3', '0']);
    assert.deepEqual(sheet(), ALL);
    assert.equal(toastEl().textContent, 'Loaded · 2 plates · 3h 0m · 4 filaments');
    assert.ok(shown());
    assert.equal(line(), '2 plates added');
    const html = el('plates-list').innerHTML;
    assert.match(html, /data-plate="0" checked><span>Plate 1 · 12\.5 g · 1h 0m<\/span>/);
    assert.match(html, /data-plate="1" checked><span>Plate 2 · 25\.0 g · 2h 0m<\/span>/);
  });

  it('takes an unticked plate off the sheet and brings it back with its spool and cost', async () => {
    await handleFile(twoPlates());
    Object.assign(filaments[0], { spoolId: 7, costPerKg: '31' });
    await tickPlate(0, false);
    assert.deepEqual(time(), ['2', '0']);
    assert.deepEqual(sheet(), ALL.slice(2));
    assert.equal(line(), '1 of 2 plates added');
    await tickPlate(0, true);
    assert.deepEqual(time(), ['3', '0']);
    assert.deepEqual(sheet(), ALL);
    assert.equal(line(), '2 plates added');
    assert.deepEqual([filaments[0].spoolId, filaments[0].costPerKg], [7, '31']);
    assert.ok(!toastEl().classList.contains('error'));
  });

  it('recounts a filament that both plates use', async () => {
    await handleFile(sharedPlates());
    assert.deepEqual(sheet(), [['PLA #FF0000FF', '30.00']]);
    const row = filaments[0];
    await tickPlate(1, false);
    assert.deepEqual([time(), sheet()], [['1', '0'], [['PLA #FF0000FF', '10.00']]]);
    await tickPlate(0, false);
    await tickPlate(1, true);
    assert.deepEqual([time(), sheet()], [['2', '0'], [['PLA #FF0000FF', '20.00']]]);
    assert.equal(filaments[0], row);
  });

  it('leaves a typed time or typed grams alone and says so', async () => {
    await handleFile(sharedPlates());
    el('time-h').value = '9';
    await tickPlate(1, false);
    assert.deepEqual([time(), sheet()], [['9', '0'], [['PLA #FF0000FF', '10.00']]]);
    assert.equal(toastEl().textContent, 'The time you typed stays.');
    assert.ok(toastEl().classList.contains('error'));

    filaments[0].grams = '12';
    await tickPlate(1, true);
    assert.deepEqual([time(), sheet()], [['9', '0'], [['PLA #FF0000FF', '12']]]);
    assert.equal(toastEl().textContent, 'The time and grams you typed stay.');

    await handleFile(sharedPlates());
    filaments[0].grams = '12';
    await tickPlate(1, false);
    assert.deepEqual([time(), sheet()], [['1', '0'], [['PLA #FF0000FF', '12']]]);
    assert.equal(toastEl().textContent, 'The grams you typed stay.');
  });

  it('keeps rows added by hand, and does not bring back a row that was deleted', async () => {
    await handleFile(twoPlates());
    filaments.splice(1, 1); // Filament 2
    filaments.push({ name: 'Support', grams: '3', costPerKg: '', spoolId: null });
    await tickPlate(0, false);
    assert.deepEqual(sheet(), [ALL[2], ALL[3], ['Support', '3']]);
    await tickPlate(0, true);
    assert.deepEqual(sheet(), [ALL[0], ALL[2], ALL[3], ['Support', '3']]);
  });

  it('leaves one blank row when no plate is ticked, gone again with the next tick', async () => {
    await handleFile(twoPlates());
    await tickPlate(0, false);
    await tickPlate(1, false);
    assert.deepEqual([time(), sheet()], [['', ''], [['', '']]]);
    assert.equal(line(), '0 of 2 plates added');
    await tickPlate(1, true);
    assert.deepEqual([time(), sheet()], [['2', '0'], ALL.slice(2)]);
    // Something typed into the blank row makes it a row like any other.
    await tickPlate(1, false);
    filaments[0].grams = '8';
    await tickPlate(1, true);
    assert.deepEqual(sheet(), [...ALL.slice(2), ['', '8']]);
  });

  it('shows the line until another file or another sheet is loaded', async () => {
    await handleFile(twoPlates());
    await handleFile(gcodeFile('broken.gcode', '; nothing here'));
    assert.ok(toastEl().classList.contains('error'));
    assert.ok(shown() && line() === '2 plates added');
    await handleFile(gcodeFile('Benchy.gcode', prusa));
    assert.deepEqual([shown(), line(), el('plates-list').innerHTML], [false, '', '']);

    await handleFile(twoPlates());
    assert.ok(shown());
    await Promise.all(docHandlers('bom:render').map(h => h()));
    assert.deepEqual([shown(), line()], [false, '']);
    // A late event from a line that is gone changes nothing.
    const before = [time(), sheet()];
    await tickPlate(0, false);
    assert.deepEqual([time(), sheet()], before);
  });
});

describe('BOM rows', () => {
  const realQS = document.querySelector;
  let block;
  beforeEach(() => {
    const classes = new Set();
    block = { classList: { toggle: (c, on) => { if (on) classes.add(c); else classes.delete(c); }, has: c => classes.has(c) } };
    document.querySelector = sel => (sel === '.bom-block' ? block : null);
  });
  afterEach(() => { document.querySelector = realQS; });
  const bomRender = () => Promise.all(docHandlers('bom:render').map(h => h()));
  const rowTarget = (i, k, value) => ({ value, dataset: { bomK: k }, closest: sel => (sel === '.bom-row' ? { dataset: { i: String(i) } } : null) });

  it('empty BOM clears the rows and collapses the block', async () => {
    el('bom-rows').innerHTML = 'stale';
    addons.bom = [];
    await bomRender();
    assert.equal(el('bom-rows').innerHTML, '');
    assert.ok(block.classList.has('collapsed'));
  });
  it('renders one row per item, escaping names, and expands the block', async () => {
    addons.bom = [{ name: 'M3 "screw" <b>', qty: 4, unitCost: 0.1 }, { name: 'Magnet', qty: '', unitCost: '' }];
    await bomRender();
    const h = el('bom-rows').innerHTML;
    assert.equal((h.match(/class="bom-row"/g) || []).length, 2);
    assert.match(h, /M3 &quot;screw&quot; &lt;b&gt;/);
    assert.match(h, /data-bom-remove="1"/);
    assert.match(h, /value="4"\s+data-bom-k="qty"/);
    assert.equal(block.classList.has('collapsed'), false);
  });
  it('input events edit the matching item and field', async () => {
    addons.bom = [{ name: '', qty: '', unitCost: '' }, { name: '', qty: '', unitCost: '' }];
    await fire('bom-rows', 'input', { target: rowTarget(1, 'qty', '6') });
    await fire('bom-rows', 'input', { target: rowTarget(1, 'unitCost', '0.5') });
    assert.equal(addons.bom[1].qty, '6');
    assert.equal(addons.bom[1].unitCost, '0.5');
    assert.equal(addons.bom[0].qty, '');
  });
  it('input events outside a row, without a field, or for a missing item are ignored', async () => {
    addons.bom = [{ name: 'a', qty: '1', unitCost: '1' }];
    await fire('bom-rows', 'input', { target: { value: 'x', dataset: {}, closest: () => null } });
    await fire('bom-rows', 'input', { target: rowTarget(0, undefined, 'x') });
    await fire('bom-rows', 'input', { target: rowTarget(5, 'qty', '9') });
    assert.deepEqual(addons.bom, [{ name: 'a', qty: '1', unitCost: '1' }]);
  });
  it('remove button deletes the item and re-renders; last removal collapses', async () => {
    addons.bom = [{ name: 'a' }, { name: 'b' }];
    const rm = i => ({ closest: sel => (sel === '[data-bom-remove]' ? { dataset: { bomRemove: String(i) } } : null) });
    await fire('bom-rows', 'click', { target: rm(0) });
    assert.deepEqual(addons.bom.map(b => b.name), ['b']);
    assert.match(el('bom-rows').innerHTML, /value="b"/);
    await fire('bom-rows', 'click', { target: rm(0) });
    assert.equal(addons.bom.length, 0);
    assert.ok(block.classList.has('collapsed'));
    await fire('bom-rows', 'click', { target: { closest: () => null } });
    assert.equal(addons.bom.length, 0);
  });
  it('add-bom-row and bom-expand-btn append a blank row and focus its name input', async () => {
    for (const id of ['add-bom-row', 'bom-expand-btn']) {
      addons.bom = [];
      let focused = 0;
      el('bom-rows').querySelector = sel => (sel.includes('data-bom-k="name"') ? { focus: () => { focused++; } } : null);
      await fire(id, 'click');
      assert.deepEqual(addons.bom, [{ name: '', qty: '', unitCost: '' }], id);
      assert.equal(focused, 1, id);
      assert.match(el('bom-rows').innerHTML, /class="bom-row"/);
      el('bom-rows').querySelector = () => null;
    }
  });
  it('add row recovers when addons.bom is not an array', async () => {
    addons.bom = undefined;
    await fire('add-bom-row', 'click');
    assert.equal(addons.bom.length, 1);
  });
});

describe('keyboard shortcuts', () => {
  const realQS = document.querySelector, realQSA = document.querySelectorAll, realOpen = globalThis.open;
  afterEach(() => {
    document.querySelector = realQS; document.querySelectorAll = realQSA; globalThis.open = realOpen;
    el('account-modal').classList.remove('show');
  });
  const key = e => {
    let p = false;
    const ev = { target: { tagName: 'DIV' }, preventDefault() { p = true; }, ...e };
    docHandlers('keydown').forEach(h => h(ev));
    return () => p;
  };
  const pane = name => { document.querySelector = () => ({ dataset: { pane: name } }); };

  it('digits 1-6 click the matching tab', () => {
    const clicks = [];
    document.querySelectorAll = () => [1, 2, 3, 4, 5, 6].map(n => ({ click: () => clicks.push(n) }));
    for (const k of ['1', '4', '6']) key({ key: k });
    assert.deepEqual(clicks, [1, 4, 6]);
  });
  it('digits are ignored while typing in a field, and 0/7 do nothing', () => {
    const clicks = [];
    document.querySelectorAll = () => [1, 2, 3, 4, 5, 6].map(n => ({ click: () => clicks.push(n) }));
    for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) key({ key: '2', target: { tagName } });
    key({ key: '0' }); key({ key: '7' });
    assert.deepEqual(clicks, []);
  });
  it('digits still switch tabs while the drop zone\'s file field has the focus (B47)', () => {
    const clicks = [];
    document.querySelectorAll = () => [1, 2, 3, 4, 5, 6].map(n => ({ click: () => clicks.push(n) }));
    key({ key: '2', target: { tagName: 'INPUT', type: 'file' } });
    key({ key: '3', target: { tagName: 'INPUT', type: 'number' } });
    assert.deepEqual(clicks, [2]);
  });
  it('a digit with no matching tab does not throw', () => {
    document.querySelectorAll = () => [];
    assert.doesNotThrow(() => key({ key: '3' }));
  });
  it('Ctrl+Enter works from inside an input', () => {
    pane('calc');
    let saved = 0;
    el('save-quote').click = () => { saved++; };
    const p = key({ key: 'Enter', ctrlKey: true, target: { tagName: 'INPUT' } });
    assert.equal(saved, 1);
    assert.equal(p(), true);
  });
  it('Cmd+Enter (metaKey) also saves', () => {
    pane('calc');
    let saved = 0;
    el('save-quote').click = () => { saved++; };
    key({ key: 'Enter', metaKey: true });
    assert.equal(saved, 1);
  });
  it('Ctrl+P on the Estimate pane with a zero total leaves the browser default', () => {
    pane('calc');
    el('bd-total').textContent = '$0.00';
    let opened = 0;
    globalThis.open = () => { opened++; return null; };
    const p = key({ key: 'p', ctrlKey: true });
    assert.equal(p(), false);
    assert.equal(opened, 0);
  });
  it('Ctrl+P with a positive total on the Estimate pane is intercepted and prints', () => {
    pane('calc');
    el('bd-total').textContent = '$12.34';
    let opened = 0;
    globalThis.open = () => { opened++; return null; };
    const p = key({ key: 'P', ctrlKey: true });
    assert.equal(p(), true);
    assert.equal(opened, 1);
  });
  it('Ctrl+P off the Estimate pane is not intercepted', () => {
    pane('history');
    el('bd-total').textContent = '$12.34';
    const p = key({ key: 'p', ctrlKey: true });
    assert.equal(p(), false);
  });
});

describe('backup and restore (Defaults pane)', async () => {
  const { restoreFromFile } = await import('../printpricer/js/main.js');
  const { loadSpools, saveSpools, BACKUP_FORMAT } = await import('../printpricer/js/storage.js');
  const SPOOL = { id: 1, name: 'Backup PLA', material: 'PLA', color: '#222222', costPerKg: 25, spoolGrams: 1000, remainingGrams: 800 };
  const backupFile = obj => {
    const text = JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: '2026-11-30T10:00:00.000Z', ...obj });
    return { size: text.length, text: async () => text };
  };
  let realConfirm, asked, realCreate;
  beforeEach(() => {
    realConfirm = globalThis.confirm; asked = []; globalThis.confirm = m => { asked.push(m); return true; };
    // The spool cards fill child nodes the fake DOM does not build; give them a sink.
    realCreate = document.createElement;
    document.createElement = tag => { const e = realCreate(tag); const q = e.querySelector; e.querySelector = s => (q && q.call(e, s)) || {}; return e; };
  });
  afterEach(() => { globalThis.confirm = realConfirm; document.createElement = realCreate; });

  it('download writes a dated JSON backup of the data', async () => {
    saveSpools([SPOOL]);
    let blob, name;
    const origUrl = URL.createObjectURL, origCreate = document.createElement;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    document.createElement = tag => { const e = origCreate(tag); if (tag === 'a') e.click = () => { name = e.download; }; return e; };
    try { await fire('backup-download', 'click'); } finally { URL.createObjectURL = origUrl; document.createElement = origCreate; }
    assert.match(name, /^printpricer-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const b = JSON.parse(await blob.text());
    assert.equal(b.format, BACKUP_FORMAT);
    assert.deepEqual(b.spools, [SPOOL]);
    assert.match(toastEl().textContent, /Backup downloaded/);
  });

  it('restores after confirming, names the date and contents, and undo puts the old data back', async () => {
    saveSpools([{ ...SPOOL, id: 2, name: 'Old' }]);
    await restoreFromFile(backupFile({ spools: [SPOOL], settings: { kwh: '0.33' } }));
    assert.match(asked[0], /from 2026-11-30\? It holds defaults, 1 spools\./);
    assert.match(asked[0], /in this browser now/);
    assert.deepEqual(loadSpools(), [SPOOL]);
    assert.equal(settings.kwh, '0.33');
    assert.equal(el('s-kwh').value, '0.33', 'form reloads');
    assert.ok(toastEl().classList.contains('undo'), 'undo toast shown');
    const keys = docHandlers('keydown');
    keys[keys.length - 1]({ altKey: true, key: 'z', preventDefault() {} });
    assert.equal(loadSpools()[0].name, 'Old');
    assert.equal(settings.kwh, defaultSettings.kwh);
    assert.match(toastEl().textContent, /Restore undone/);
  });

  it('changes nothing when the confirm is declined', async () => {
    saveSpools([{ ...SPOOL, name: 'Keep' }]);
    globalThis.confirm = () => false;
    await restoreFromFile(backupFile({ spools: [] }));
    assert.equal(loadSpools()[0].name, 'Keep');
  });

  it('shows the parse error for a file that is not a backup, and a size error', async () => {
    await restoreFromFile({ size: 10, text: async () => '{"a":1}' });
    assert.match(toastEl().textContent, /not a Print Pricer backup/);
    assert.ok(toastEl().classList.contains('error'));
    await restoreFromFile({ size: 60 * 1024 * 1024, text: async () => '{}' });
    assert.match(toastEl().textContent, /too large/);
    assert.equal(asked.length, 0);
  });

  it('the restore button opens the file picker and a chosen file is restored', async () => {
    let clicked = false;
    el('backup-file').click = () => { clicked = true; };
    await fire('backup-restore', 'click');
    assert.ok(clicked);
    el('backup-file').files = [backupFile({ spools: [SPOOL] })];
    el('backup-file').value = 'C:\fakepath\b.json';
    await fire('backup-file', 'change');
    assert.equal(el('backup-file').value, '');
    assert.deepEqual(loadSpools(), [SPOOL]);
  });
});
