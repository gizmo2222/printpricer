import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, resetElListeners } from './helpers/env.js';
import { resetApp, setPrinters, enterCloudMode } from './helpers/reset.js';
import {
  settings, filaments, addons, HISTORY_KEY, SPOOLS_KEY, PRINTERS_KEY, ACTIVE_PRINTER_KEY,
} from '../printpricer/js/state.js';
import { initArchive, renderHistory, printQuote, exportArchiveCsv, setEntryStatus, entryStatus } from '../printpricer/js/archive.js';
import { setEditingMode, getEditingProductId } from '../printpricer/js/products.js';
import { onboardingComplete } from '../printpricer/js/onboarding.js';
import { saveJobDetails } from '../printpricer/js/storage.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { setCurrencySymbol } from '../printpricer/js/utils.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const origCreate = document.createElement;
const origQuery = document.querySelector;
const origConfirm = globalThis.confirm;

let items;          // history items created by renderHistory
let buttons;        // fake row buttons by data key -> [{dataset, handlers}]
let buttonHandlers; // click handlers of buttons made by createElement('button') (the Undo button)
let paneClicks;     // data-pane values clicked via switchToPane
let events;         // document events dispatched
let savedFb;

function installDom() {
  items = []; buttons = {}; buttonHandlers = []; paneClicks = []; events = [];
  document.createElement = tag => {
    const e = origCreate(tag);
    if (tag === 'button') e.addEventListener = (t, fn) => { if (t === 'click') buttonHandlers.push(fn); };
    if (tag === 'div') {
      const kids = { '.history-name': { textContent: '' }, '.history-meta': { textContent: '' } };
      e.querySelector = sel => kids[sel] || null;
      e.kids = kids;
      items.push(e);
    }
    return e;
  };
  document.querySelector = sel => {
    const m = /^\.layer\[data-pane="(\w+)"\]$/.exec(sel);
    return m ? { click: () => paneClicks.push(m[1]) } : null;
  };
  const dispatched = events;
  document.dispatchEvent = ev => { dispatched.push(ev.type); return true; };
  // Row buttons ([data-load] etc.) inside the history list.
  el('history-list').querySelectorAll = sel => {
    const key = /\[data-(\w+)\]/.exec(sel)[1];
    return items.map(it => {
      const id = new RegExp(`data-${key}="(\\d+)"`).exec(it.innerHTML)[1];
      const b = { dataset: { [key]: id }, handlers: [] };
      b.addEventListener = (t, fn) => b.handlers.push(fn);
      (buttons[key] ||= []).push(b);
      return b;
    });
  };
}

const history = () => JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
const spools = () => JSON.parse(localStorage.getItem(SPOOLS_KEY));
const names = () => items.map(i => i.kids['.history-name'].textContent);
const toastEl = () => el('toast');
const clickBtn = (key, i) => { const b = buttons[key][i]; b.handlers[0]({ target: b }); };

function entry(id, name, date, total = 10, extra = {}) {
  return {
    id, name, date: new Date(date).toISOString(), hours: 1.5, grams: 12.34,
    filaments: [{ name: 'PLA', grams: 12.34, costPerKg: '20', spoolId: null }],
    addons: {}, breakdown: { total }, ...extra,
  };
}
const seed = rows => localStorage.setItem(HISTORY_KEY, JSON.stringify(rows));

function seedSheet({ grams = '100', spoolId = null } = {}) {
  setPrinters([{ id: 'p1', name: 'P1', watts: 100 }]);
  el('print-name').value = 'Widget';
  el('time-h').value = '1';
  filaments.length = 0;
  filaments.push({ name: 'PLA', grams, costPerKg: '25', spoolId });
}

function wire() { resetElListeners(); initArchive(); }

beforeEach(() => {
  resetApp();
  resetElListeners();
  mock.method(console, 'error', () => {});
  savedFb = { ...fb };
  installDom();
  globalThis.confirm = () => true;
  renderHistory(); // empty archive: resets the module-level filter state
  items.length = 0;
});

afterEach(() => {
  document.createElement = origCreate;
  document.querySelector = origQuery;
  document.dispatchEvent = () => true;
  globalThis.confirm = origConfirm;
  Object.assign(fb, savedFb);
  mock.restoreAll();
});

describe('renderHistory', () => {
  it('shows the empty state and hides the actions row', () => {
    renderHistory();
    assert.match(el('history-list').innerHTML, /Empty archive/);
    assert.equal(el('history-actions').style.display, 'none');
    assert.equal(el('block-detail-archive').classList.contains('active-info'), false);
    assert.match(el('block-detail-archive').innerHTML, /Saved estimates/);
  });

  it('renders each entry with name, meta, price, and a revenue callout', () => {
    seed([
      entry(1, 'Old', '2026-01-10T10:00:00', 5, { printerName: 'Ender' }),
      entry(2, 'New', '2026-02-10T10:00:00', 7.5),
    ]);
    renderHistory();
    assert.deepEqual(names(), ['New', 'Old']); // newest first
    assert.equal(el('history-actions').style.display, 'flex');
    assert.equal(el('block-detail-archive').classList.contains('active-info'), true);
    assert.match(el('block-detail-archive').innerHTML, /^2 · \$12\.50 TOTAL/);
    assert.match(items[1].kids['.history-meta'].textContent, /12\.3 g · .* · Ender$/);
    assert.doesNotMatch(items[0].kids['.history-meta'].textContent, /Ender/);
    assert.match(items[1].innerHTML, /data-load="1"/);
    assert.match(items[1].innerHTML, /data-del="1"/);
    assert.match(items[0].innerHTML, /history-price">[^<]*7\.50/);
  });

  it('B36: an entry for several units shows the time and grams of the order', () => {
    seed([entry(1, 'Five', '2026-01-10T10:00:00', 25, { quantity: 5 })]);
    renderHistory();
    assert.match(items[0].kids['.history-meta'].textContent, / · 5 units · 61\.7 g · 7h 30m$/);
    items.length = 0;
    seed([entry(1, 'One', '2026-01-10T10:00:00', 5, { quantity: 1 })]);
    renderHistory();
    assert.match(items[0].kids['.history-meta'].textContent, /[^s] · 12\.3 g · 1h 30m$/);
    assert.doesNotMatch(items[0].kids['.history-meta'].textContent, /unit/);
  });

  it('puts the entry name in via textContent so markup is never parsed', () => {
    seed([entry(1, '<img src=x onerror=alert(1)>', '2026-01-10T10:00:00')]);
    renderHistory();
    assert.equal(items[0].kids['.history-name'].textContent, '<img src=x onerror=alert(1)>');
    assert.doesNotMatch(items[0].innerHTML, /onerror/);
  });

  it('hides the filter bar under 10 entries and shows it at 10', () => {
    seed(Array.from({ length: 9 }, (_, i) => entry(i + 1, 'E' + i, '2026-01-10T10:00:00')));
    renderHistory();
    assert.equal(el('archive-filter').style.display, 'none');
    seed(Array.from({ length: 10 }, (_, i) => entry(i + 1, 'E' + i, '2026-01-10T10:00:00')));
    renderHistory();
    assert.equal(el('archive-filter').style.display, '');
    assert.equal(el('filter-meta').textContent, '10 entries');
  });

  it('wires the row buttons to load, clone, and delete', () => {
    seed([entry(5, 'Row', '2026-01-10T10:00:00')]);
    renderHistory();
    assert.deepEqual(Object.keys(buttons).sort(), ['clone', 'del', 'load', 'print', 'share', 'status']);
    clickBtn('load', 0);
    assert.equal(el('print-name').value, 'Row');
    clickBtn('clone', 0);
    assert.equal(el('print-name').value, 'Row (copy)');
    clickBtn('del', 0);
    assert.deepEqual(history(), []);
  });
});

describe('filters', () => {
  const rows = () => Array.from({ length: 12 }, (_, i) => entry(
    i + 1, i % 2 ? 'Vase ' + i : 'Gear ' + i,
    new Date(2026, i < 6 ? 0 : 2, 5 + i, 12).toISOString(), (i + 1) * 10,
  ));

  it('rebuilds the month dropdown, newest month first, with all months', () => {
    seed(rows());
    renderHistory();
    const html = el('archive-month').innerHTML;
    assert.match(html, /^<option value="">All months<\/option>/);
    assert.ok(html.indexOf('value="2026-03"') < html.indexOf('value="2026-01"'));
    assert.equal((html.match(/<option/g) || []).length, 3);
  });

  it('text search is case-insensitive and updates the meta line', async () => {
    seed(rows());
    wire();
    renderHistory();
    items.length = 0;
    await fire('archive-search', 'input', { target: { value: '  VASE ' } });
    assert.equal(items.length, 6);
    assert.ok(names().every(n => n.startsWith('Vase')));
    // Vase entries are i = 1,3,5,7,9,11 -> totals 20+40+60+80+100+120
    assert.equal(el('filter-meta').textContent, '6 of 12 · $420.00');
  });

  it('month filter keeps only that month and marks it selected', async () => {
    seed(rows());
    wire();
    renderHistory();
    items.length = 0;
    await fire('archive-month', 'change', { target: { value: '2026-01' } });
    assert.equal(items.length, 6);
    assert.match(el('archive-month').innerHTML, /value="2026-01" selected/);
    assert.match(el('filter-meta').textContent, /^6 of 12/);
  });

  it('text search matches anywhere in the name, not just the start', async () => {
    seed(rows());
    wire();
    renderHistory();
    items.length = 0;
    await fire('archive-search', 'input', { target: { value: 'ASE' } });
    assert.equal(items.length, 6);
    assert.ok(names().every(n => n.startsWith('Vase')));
  });

  it('dropping below 10 entries resets a previously chosen sort to date-desc', async () => {
    seed(rows());
    wire();
    await fire('archive-sort', 'change', { target: { value: 'total-asc' } });
    // Older entry is cheaper: total-asc would put it first, date-desc puts the newer one first.
    seed([entry(1, 'Old cheap', '2026-01-01T10:00:00', 5), entry(2, 'New dear', '2026-02-01T10:00:00', 50)]);
    renderHistory();
    items.length = 0;
    renderHistory();
    assert.deepEqual(names(), ['New dear', 'Old cheap']);
    assert.equal(el('archive-sort').value, 'date-desc');
  });

  it('sort options order by date and total', async () => {
    seed(rows());
    wire();
    const sortBy = async v => { items.length = 0; await fire('archive-sort', 'change', { target: { value: v } }); return names(); };
    assert.equal((await sortBy('total-desc'))[0], 'Vase 11');
    assert.equal((await sortBy('total-asc'))[0], 'Gear 0');
    assert.equal((await sortBy('date-asc'))[0], 'Gear 0');
    assert.equal((await sortBy('date-desc'))[0], 'Vase 11');
  });

  it('shows "No matches" when nothing passes the filter', async () => {
    seed(rows());
    wire();
    await fire('archive-search', 'input', { target: { value: 'zzz' } });
    assert.match(el('history-list').innerHTML, /No matches/);
    assert.equal(el('filter-meta').textContent, '0 of 12 · $0.00');
  });

  it('CSV export button honours the active filter', async () => {
    seed(rows());
    wire();
    await fire('archive-search', 'input', { target: { value: 'gear' } });
    let blob;
    const origUrl = URL.createObjectURL;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    try { await fire('export-csv', 'click'); } finally { URL.createObjectURL = origUrl; }
    const lines = (await blob.text()).trim().split('\n');
    assert.equal(lines.length, 1 + 6);
    assert.match(toastEl().textContent, /^Exported 6 of 12 rows/);
  });

  it('CSV export without a filter reports the plain row count', async () => {
    seed(rows());
    wire();
    const origUrl = URL.createObjectURL;
    URL.createObjectURL = () => 'blob:x';
    try { await fire('export-csv', 'click'); } finally { URL.createObjectURL = origUrl; }
    assert.match(toastEl().textContent, /^Exported 12 rows to printpricer-archive-\d{4}-\d{2}-\d{2}\.csv$/);
  });

  it('CSV export reports when the filter matches nothing', async () => {
    seed(rows());
    wire();
    await fire('archive-search', 'input', { target: { value: 'zzz' } });
    exportArchiveCsv();
    assert.match(toastEl().textContent, /No entries match/);
    assert.ok(toastEl().classList.contains('error'));
  });

  it('CSV export reports an empty archive', () => {
    exportArchiveCsv();
    assert.match(toastEl().textContent, /Archive is empty/);
  });
});

describe('load, clone, delete', () => {
  const full = entry(7, 'Bracket', '2026-01-10T10:00:00', 20, {
    hours: 2.5,
    filaments: [{ name: 'PETG', grams: 40, costPerKg: '30', spoolId: null }],
    addons: {
      laborMinutes: 15, packagingCost: 1.5, shippingCost: 4, notes: 'n', sellPrice: '25',
      photo: 'data:image/png;base64,legacy', bom: [{ name: 'Bolt', qty: 4, unitCost: 0.25 }],
    },
  });

  it('load fills the sheet, switches to the calc pane, and toasts', () => {
    seed([full]);
    renderHistory();
    setEditingMode('prod1', 'Prod');
    clickBtn('load', 0);
    assert.equal(el('print-name').value, 'Bracket');
    assert.equal(el('time-h').value, 2);
    assert.equal(el('time-m').value, 30);
    assert.equal(el('addon-labor').value, '15');
    assert.equal(el('addon-shipping').value, '4');
    assert.equal(el('print-notes').value, 'n');
    assert.equal(el('print-target-price').value, '25');
    assert.deepEqual(addons.photos, ['data:image/png;base64,legacy']);
    assert.deepEqual(addons.bom, [{ name: 'Bolt', qty: '4', unitCost: '0.25' }]);
    assert.equal(filaments[0].name, 'PETG');
    assert.equal(getEditingProductId(), null);
    assert.deepEqual(paneClicks, ['calc']);
    assert.ok(events.includes('bom:render') && events.includes('photo:render'));
    assert.equal(toastEl().textContent, 'Loaded "Bracket"');
  });

  it('clone appends "(copy)" and toasts the clone message', () => {
    seed([full]);
    renderHistory();
    clickBtn('clone', 0);
    assert.equal(el('print-name').value, 'Bracket (copy)');
    assert.deepEqual(paneClicks, ['calc']);
    assert.match(toastEl().textContent, /^Cloned/);
  });

  it('load and clone of a missing id change nothing', () => {
    seed([full]);
    renderHistory();
    el('print-name').value = 'keep';
    seed([]); // entry vanished (e.g. synced delete) before the click
    clickBtn('load', 0);
    clickBtn('clone', 0);
    assert.equal(el('print-name').value, 'keep');
    assert.deepEqual(paneClicks, []);
  });

  it('delete removes only that entry and re-renders', () => {
    seed([entry(1, 'A', '2026-01-10T10:00:00'), entry(2, 'B', '2026-01-11T10:00:00')]);
    renderHistory();
    items.length = 0;
    clickBtn('del', 0); // first rendered is B (newest)
    assert.deepEqual(history().map(h => h.id), [1]);
    assert.deepEqual(names(), ['A']);
  });

  it('declining the delete confirm keeps the entry', () => {
    seed([entry(1, 'A', '2026-01-10T10:00:00')]);
    renderHistory();
    globalThis.confirm = () => false;
    clickBtn('del', 0);
    assert.equal(history().length, 1);
  });
});

describe('B41: deleting an entry offers its grams back', () => {
  let spans;
  let made;
  const row = (spoolId, grams, taken) => ({ name: 'PLA', grams, costPerKg: '25', spoolId, ...(taken == null ? {} : { taken }) });
  const job = (rows, extra = {}) => entry(1, 'Job', '2026-01-10T10:00:00', 10, { filaments: rows, ...extra });
  const seedSpools = (...rows) => localStorage.setItem(SPOOLS_KEY, JSON.stringify(rows));
  // The line that stamping the job left in the log of each spool (B50).
  const stamp = { date: new Date('2026-01-10T10:00:00').getTime(), grams: -10, afterGrams: 700, op: 'print', entry: 1 };
  const seedStamped = (...rows) => seedSpools(...rows.map(s => ({ ...s, refillHistory: [stamp, ...(s.refillHistory || [])] })));
  const left = () => spools().map(s => s.remainingGrams);
  const del = e => { seed([e]); renderHistory(); clickBtn('del', 0); };
  const said = () => spans.at(-1)?.textContent;
  const putBack = () => buttonHandlers.at(-1)({ stopPropagation() {} });

  beforeEach(() => {
    spans = []; made = [];
    const prev = document.createElement;
    document.createElement = tag => {
      const e = prev(tag);
      if (tag === 'span') spans.push(e);
      if (tag === 'button') made.push(e);
      return e;
    };
  });

  it('says what was taken, and gives it back only on the click', () => {
    seedStamped({ id: 's1', name: 'Black PLA', spoolGrams: 1000, remainingGrams: 700 });
    del(job([row('s1', '100', 200)], { quantity: 2, status: 'printed' }));
    assert.deepEqual(history(), []);
    assert.equal(said(), 'Deleted. 200 g was taken from Black PLA');
    assert.equal(made.at(-1).textContent, 'Put it back');
    assert.deepEqual(left(), [700]);
    putBack();
    assert.deepEqual(left(), [900]);
    assert.equal(toastEl().textContent, '200 g back on Black PLA');
    assert.ok(toastEl().classList.contains('show'));
  });

  it('names each spool once, and more than three as one sum', () => {
    const four = ['A', 'B', 'C', 'D'].map(id => ({ id, name: id, remainingGrams: 100 }));
    seedStamped(...four);
    del(job([row('A', '10', 10), row('B', '5.25', 5.25), row('A', '2', 2)]));
    assert.equal(said(), 'Deleted. 12 g was taken from A, 5.3 g from B');
    putBack();
    assert.deepEqual(left(), [112, 105.25, 100, 100]);
    assert.equal(toastEl().textContent, '12 g back on A, 5.3 g on B');

    buttons = {}; items.length = 0;
    seedStamped(...four);
    del(job(['A', 'B', 'C', 'D'].map(id => row(id, '10', 10))));
    assert.equal(said(), 'Deleted. 40 g was taken from 4 spools');
    putBack();
    assert.equal(toastEl().textContent, '40 g back on 4 spools');
  });

  it('an older entry gives back grams × quantity, up to a full spool', () => {
    seedSpools(
      { id: 's1', name: 'Plenty', spoolGrams: 1000, remainingGrams: 700 },
      { id: 's2', name: 'Nearly full', spoolGrams: 1000, remainingGrams: 950 },
      { id: 's3', name: 'No size', remainingGrams: 10 },
    );
    del(job([row('s1', '100'), row('s2', '40'), row('s2', '40'), row('s3', '5')], { quantity: 2 }));
    assert.equal(said(), 'Deleted. 200 g was taken from Plenty, 50 g from Nearly full, 10 g from No size');
    putBack();
    assert.deepEqual(left(), [900, 1000, 20]);
  });

  it('leaves out a spool that was counted by hand after the stamp', () => {
    const refill = date => [{ date: new Date(date).getTime(), grams: 300, afterGrams: 1000, op: 'refill' }];
    seedStamped(
      { id: 's1', name: 'Refilled since', remainingGrams: 1000, refillHistory: refill('2026-01-11T09:00:00') },
      { id: 's2', name: 'Refilled before', remainingGrams: 500, refillHistory: refill('2026-01-09T09:00:00') },
    );
    del(job([row('s1', '100', 100), row('s2', '30', 30)]));
    assert.equal(said(), 'Deleted. 30 g was taken from Refilled before');
    putBack();
    assert.deepEqual(left(), [1000, 530]);
  });

  it('B50: a weighing or a typed count stops the offer, a later print or put-back does not', () => {
    const line = (op, more = {}) => ({ date: new Date('2026-01-11T09:00:00').getTime(), grams: -5, afterGrams: 700, op, ...more });
    seedStamped(
      { id: 's1', name: 'Printed since', remainingGrams: 700, refillHistory: [line('print', { entry: 9 }), line('return')] },
      { id: 's2', name: 'Weighed since', remainingGrams: 700, refillHistory: [line('weigh', { tare: 190 })] },
      { id: 's3', name: 'Typed since', remainingGrams: 700, refillHistory: [line('print'), line('edit')] },
      { id: 's4', name: 'Line without a kind', remainingGrams: 700, refillHistory: [line(undefined)] },
    );
    del(job(['s1', 's2', 's3', 's4'].map(id => row(id, '10', 10))));
    assert.equal(said(), 'Deleted. 10 g was taken from Printed since');
    putBack();
    assert.deepEqual(left(), [710, 700, 700, 700]);
  });

  it('B50: what goes back is logged on the spool', () => {
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 }, { id: 's2', name: 'Red', remainingGrams: 50 });
    del(job([row('s1', '100', 200)], { name: 'V'.repeat(100) }));
    putBack();
    const [black, red] = spools();
    const { date, ...line } = black.refillHistory[1];
    assert.equal(typeof date, 'number');
    assert.deepEqual(line, { op: 'return', entry: 1, grams: 200, afterGrams: 900, note: 'V'.repeat(80) });
    assert.equal(black.refillHistory.length, 2);
    assert.deepEqual(red.refillHistory, [stamp]);
  });

  it('gives the grams of one entry back only once', () => {
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 });
    const e = job([row('s1', '100', 200)]);
    del(e);
    putBack();
    assert.deepEqual(left(), [900]);
    const offers = buttonHandlers.length;
    buttons = {}; items.length = 0;
    del(e); // the same entry, back from a backup or a second device
    assert.equal(buttonHandlers.length, offers);
    // An entry from before the figure was kept gives back once too.
    buttons = {}; items.length = 0;
    del(job([row('s1', '100')]));
    assert.equal(buttonHandlers.length, offers);
    assert.deepEqual(left(), [900]);
  });

  it('offers nothing for a stamp that is no longer in the log of the spool', () => {
    seedSpools({ id: 's1', name: 'Undone, or never saved', remainingGrams: 700, refillHistory: [{ ...stamp, entry: 2 }] });
    del(job([row('s1', '100', 200)]));
    assert.equal(buttonHandlers.length, 0);

    // An older entry has no figure to check. A full log that starts after its
    // stamp may have lost a refill, one that reaches back to it has not.
    const full = first => Array.from({ length: 200 }, (_, i) => ({ ...stamp, entry: 2, date: new Date(first).getTime() + i }));
    seedSpools({ id: 's1', name: 'Short memory', remainingGrams: 700, refillHistory: full('2026-01-10T10:00:01') });
    buttons = {}; items.length = 0;
    del(job([row('s1', '100')]));
    assert.equal(buttonHandlers.length, 0);
    seedSpools({ id: 's1', name: 'Long memory', remainingGrams: 700, refillHistory: full('2026-01-10T09:59:59') });
    buttons = {}; items.length = 0;
    del(job([row('s1', '100')]));
    assert.equal(said(), 'Deleted. 100 g was taken from Long memory');
  });

  it('shows the new count at once when the Spools pane is open', () => {
    seedStamped({ id: 's1', name: 'Black', spoolGrams: 1000, remainingGrams: 700 });
    del(job([row('s1', '100', 100)]));
    const { querySelector, createElement } = document;
    document.querySelector = () => ({ dataset: { pane: 'spools' } });
    document.createElement = tag => { const e = createElement(tag); e.querySelector = () => el('spool-part'); return e; };
    try { putBack(); } finally { Object.assign(document, { querySelector, createElement }); }
    assert.match(el('block-detail-spools').innerHTML, /0\.80 KG/);
  });

  it('says so when the spool was counted while the offer stood', () => {
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 });
    del(job([row('s1', '100', 100)]));
    const weighed = { ...stamp, op: 'weigh', date: new Date('2026-01-12T09:00:00').getTime() };
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 820, refillHistory: [weighed] });
    putBack();
    assert.deepEqual(left(), [820]);
    assert.equal(toastEl().textContent, 'Nothing put back: that spool was changed in the meantime');
  });

  it('a full browser puts nothing back, and says what to add by hand', () => {
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 }, { id: 's2', name: 'Red', remainingGrams: 50 });
    del(job([row('s1', '100', 200), row('s2', '5', 10)]));
    const { setItem } = localStorage;
    localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
    try { putBack(); } finally { localStorage.setItem = setItem; }
    assert.deepEqual(left(), [700, 50]);
    assert.equal(toastEl().textContent, 'Browser storage is full, so nothing was put back. Remove photos or old archive entries, then correct the count by hand: 200 g more on Black, 10 g more on Red');
    assert.ok(toastEl().classList.contains('error'));
  });

  it('offers nothing when no grams can go back', () => {
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 });
    for (const rows of [[row(null, '100')], [row('gone', '100', 0)], [row('s1', '100', 0)], [row('s1', '0')], []]) {
      buttons = {}; items.length = 0;
      del(job(rows));
    }
    assert.equal(buttonHandlers.length, 0);
    assert.deepEqual(left(), [700]);
  });

  it('works from the stock as it is at the click', () => {
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 }, { id: 's2', name: 'Red', remainingGrams: 100 });
    del(job([row('s1', '100', 100), row('s2', '10', 10)]));
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 650 }); // used 50 g more, Red deleted
    putBack();
    assert.deepEqual(left(), [750]);
    assert.equal(toastEl().textContent, '100 g back on Black');
  });

  it('Clear archive never offers it', async () => {
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 });
    wire();
    seed([job([row('s1', '100', 100)])]);
    await fire('clear-history', 'click');
    assert.deepEqual(history(), []);
    assert.equal(buttonHandlers.length, 0);
    assert.deepEqual(left(), [700]);
  });

  it('in cloud mode the group log says what went back', () => {
    enterCloudMode();
    const logged = [];
    fb.collection = (_db, ...p) => p.join('/');
    fb.doc = (_db, ...p) => p.join('/');
    fb.addDoc = async (_c, data) => { logged.push(data.action); };
    fb.setDoc = async () => {};
    fb.deleteDoc = async () => {};
    seedStamped({ id: 's1', name: 'Black', remainingGrams: 700 });
    del(job([row('s1', '100', 100)]));
    putBack();
    assert.deepEqual(logged, ['put 100 g back on Black']);
  });
});

describe('initArchive wiring', () => {
  it('reset-quote clears the sheet, add-ons and edit mode', async () => {
    wire();
    seedSheet();
    el('addon-labor').value = '5'; el('print-notes').value = 'x'; el('print-target-price').value = '9';
    Object.assign(addons, { laborMinutes: '5', packagingCost: '2', shippingCost: '3', notes: 'x', sellPrice: '9', photos: ['p'], bom: [{ name: 'b' }] });
    setEditingMode('p1', 'Prod');
    await fire('reset-quote', 'click');
    assert.equal(el('print-name').value, '');
    assert.equal(el('time-h').value, '');
    assert.equal(el('addon-labor').value, '');
    assert.equal(el('print-notes').value, '');
    assert.equal(el('print-target-price').value, '');
    assert.deepEqual([addons.laborMinutes, addons.packagingCost, addons.shippingCost, addons.notes, addons.sellPrice], ['', '', '', '', '']);
    assert.deepEqual(addons.photos, []);
    assert.deepEqual(addons.bom, []);
    assert.equal(filaments.length, 1);
    assert.equal(filaments[0].name, '');
    assert.equal(getEditingProductId(), null);
    assert.ok(events.includes('bom:render') && events.includes('photo:render'));
  });

  it('clear-history asks first, then empties the archive', async () => {
    seed([entry(1, 'A', '2026-01-10T10:00:00')]);
    wire();
    globalThis.confirm = () => false;
    await fire('clear-history', 'click');
    assert.equal(history().length, 1);
    globalThis.confirm = () => true;
    await fire('clear-history', 'click');
    assert.deepEqual(history(), []);
    assert.equal(toastEl().textContent, 'Archive cleared');
    assert.match(el('history-list').innerHTML, /Empty archive/);
  });
});

describe('stampAndArchive', () => {
  it('refuses an empty estimate with an error toast and re-enables the button', async () => {
    wire();
    await fire('save-quote', 'click');
    assert.equal(toastEl().textContent, 'Nothing to stamp yet: the price is $0.00. Add print time, filament grams and $/kg, or set rates in 05 Defaults.');
    assert.ok(toastEl().classList.contains('error'));
    assert.deepEqual(history(), []);
    assert.equal(el('save-quote').disabled, false);
    assert.equal(el('save-quote').classList.contains('busy'), false);
  });

  it('names the chosen currency when there is nothing to stamp', async t => {
    settings.currencySymbol = '€';
    t.after(() => setCurrencySymbol(''));
    wire();
    await fire('save-quote', 'click');
    assert.equal(toastEl().textContent, 'Nothing to stamp yet: the price is €0.00. Add print time, filament grams and €/kg, or set rates in 05 Defaults.');
  });

  it('names the chosen currency when no printer is selected', async t => {
    settings.currencySymbol = '€';
    t.after(() => setCurrencySymbol(''));
    wire();
    seedSheet();
    localStorage.removeItem(PRINTERS_KEY);
    localStorage.removeItem(ACTIVE_PRINTER_KEY);
    let msg = '';
    globalThis.confirm = m => { msg = m; return false; };
    await fire('save-quote', 'click');
    assert.match(msg, /electricity and machine time are €0\.00 in this quote/);
  });

  it('with no printer, a declined confirm archives nothing', async () => {
    wire();
    seedSheet();
    localStorage.removeItem(PRINTERS_KEY);
    localStorage.removeItem(ACTIVE_PRINTER_KEY);
    let msg = '';
    globalThis.confirm = m => { msg = m; return false; };
    await fire('save-quote', 'click');
    assert.match(msg, /No printer selected/);
    assert.deepEqual(history(), []);
  });

  it('with no printer, an accepted confirm archives with a null printer', async () => {
    wire();
    seedSheet();
    localStorage.removeItem(PRINTERS_KEY);
    localStorage.removeItem(ACTIVE_PRINTER_KEY);
    await fire('save-quote', 'click');
    const [h] = history();
    assert.equal(h.printerId, null);
    assert.equal(h.printerName, null);
    assert.equal(h.name, 'Widget');
  });

  it('defaults the name, records breakdown and settings snapshot, completes onboarding', async () => {
    wire();
    seedSheet();
    el('print-name').value = '   ';
    settings.businessName = 'Acme';
    await fire('save-quote', 'click');
    const [h] = history();
    assert.equal(h.name, 'Untitled print');
    assert.equal(h.grams, 100);
    assert.equal(h.hours, 1);
    assert.equal(h.printerId, 'p1');
    assert.equal(h.breakdown.filament, 2.5);
    assert.ok(h.breakdown.total > 0);
    assert.equal(h.settingsSnapshot.businessName, 'Acme');
    assert.equal(onboardingComplete(), true);
    assert.ok(toastEl().classList.contains('undo'));
    assert.equal(buttonHandlers.length, 1); // the Undo button of the stamped toast
  });

  it('deducts grams from linked spools once per spool and ignores unknown spools', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'PLA', remainingGrams: 500 },
    ]));
    wire();
    seedSheet({ grams: '100', spoolId: 's1' });
    filaments.push({ name: 'PLA', grams: '50', costPerKg: '25', spoolId: 's1' });
    filaments.push({ name: 'Ghost', grams: '70', costPerKg: '25', spoolId: 'missing' });
    await fire('save-quote', 'click');
    assert.equal(spools()[0].remainingGrams, 350);
  });

  it('keeps the undo toast and adds the low-stock note', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'Red PLA', remainingGrams: 120 },
      { id: 's2', name: 'Blue PLA', remainingGrams: 500 },
    ]));
    wire();
    seedSheet({ grams: '100', spoolId: 's1' });
    filaments.push({ name: 'PLA', grams: '10', costPerKg: '25', spoolId: 's2' });
    await fire('save-quote', 'click');
    assert.equal(buttonHandlers.length, 1); // Undo button present alongside the low-stock note
    assert.ok(toastEl().classList.contains('undo'));
    assert.equal(history().length, 1);
    assert.equal(spools()[0].remainingGrams, 20);
  });

  it('warns when a spool at exactly the low-stock threshold drops below it', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'Edge PLA', remainingGrams: 50 }]));
    wire();
    seedSheet({ grams: '10', spoolId: 's1' });
    await fire('save-quote', 'click');
    assert.ok(toastEl().classList.contains('undo'));
    assert.equal(spools()[0].remainingGrams, 40);
  });

  it('stores the notes and target price from the sheet on the entry', async () => {
    wire();
    seedSheet();
    addons.notes = 'for Sam';
    addons.sellPrice = '30';
    await fire('save-quote', 'click');
    const [h] = history();
    assert.equal(h.addons.notes, 'for Sam');
    assert.equal(h.addons.sellPrice, '30');
  });

  it('B14: stores rush in addons and rush and rounding in the breakdown; load and reset restore it', async () => {
    wire();
    seedSheet();
    Object.assign(settings, { rushPct: '50', roundTo: 'whole' });
    addons.rush = true;
    await fire('save-quote', 'click');
    const [h] = history();
    assert.equal(h.addons.rush, true);
    assert.ok(h.breakdown.rush > 0);
    assert.ok(h.breakdown.rounding >= 0);
    assert.equal(h.breakdown.total % 1, 0);
    addons.rush = false;
    buttons.load = undefined;
    items.length = 0;
    renderHistory();
    clickBtn('load', 0);
    assert.equal(addons.rush, true);
    assert.equal(el('rush-job').value, 'rush');
    await fire('reset-quote', 'click');
    assert.equal(addons.rush, false);
    assert.equal(el('rush-job').value, '');
  });

  it('B14: a standard job stores no rush flag', async () => {
    wire();
    seedSheet();
    await fire('save-quote', 'click');
    const [h] = history();
    assert.equal('rush' in h.addons, false);
    assert.equal(h.breakdown.rush, 0);
  });

  it('B15: stores the overhead line in the breakdown', async () => {
    wire();
    seedSheet();
    Object.assign(settings, { monthlyOverhead: '100', monthlyPrintHours: '50' });
    await fire('save-quote', 'click');
    const [h] = history();
    assert.equal(h.breakdown.overhead, 2); // 1 h × $2/h
  });

  it('does not re-warn for a spool that was already low', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'Red', remainingGrams: 40 }]));
    wire();
    seedSheet({ grams: '10', spoolId: 's1' });
    await fire('save-quote', 'click');
    assert.ok(toastEl().classList.contains('undo'));
    assert.ok(!toastEl().classList.contains('error'));
    assert.equal(spools()[0].remainingGrams, 30);
  });

  it('floors remaining grams at 0', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'Red', remainingGrams: 30 }]));
    wire();
    seedSheet({ grams: '100', spoolId: 's1' });
    await fire('save-quote', 'click');
    assert.equal(spools()[0].remainingGrams, 0);
  });

  it('undo removes the entry, restores spools, and toasts', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    wire();
    seedSheet({ grams: '100', spoolId: 's1' });
    seed([entry(1, 'Earlier', '2026-01-10T10:00:00')]);
    await fire('save-quote', 'click');
    assert.equal(history().length, 2);
    assert.equal(spools()[0].remainingGrams, 400);
    buttonHandlers[0]({ stopPropagation() {} });
    assert.deepEqual(history().map(h => h.id), [1]);
    assert.equal(spools()[0].remainingGrams, 500);
    assert.equal(toastEl().textContent, 'Stamp undone');
  });

  it('undo takes the entry off the screen at once when the Archive pane is open', async () => {
    wire();
    seedSheet();
    seed([entry(1, 'Earlier', '2026-01-10T10:00:00')]);
    await fire('save-quote', 'click');
    items.length = 0;
    renderHistory();
    assert.deepEqual(names(), ['Widget', 'Earlier']);
    items.length = 0;
    filaments.length = 0; // the undo draws the filament rows too; without any, `items` holds archive rows only
    document.querySelector = () => ({ dataset: { pane: 'history' } });
    buttonHandlers[0]({ stopPropagation() {} });
    assert.deepEqual(names(), ['Earlier']);
    assert.match(el('block-detail-archive').innerHTML, /^1 · /);
  });

  it('B50: a stamp logs on each spool what it really took', async () => {
    const refill = { date: 5, grams: 100, afterGrams: 500, op: 'refill' };
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'Red', remainingGrams: 500, refillHistory: [refill] },
      { id: 's2', name: 'Blue', remainingGrams: 30 },
      { id: 's3', name: 'Empty', remainingGrams: 0 },
      { id: 's4', name: 'Not used', remainingGrams: 10, refillHistory: [] },
    ]));
    wire();
    seedSheet({ grams: '100', spoolId: 's1' });
    for (const [grams, spoolId] of [['20.5', 's1'], ['80', 's2'], ['5', 's3']]) filaments.push({ name: 'PLA', grams, costPerKg: '25', spoolId });
    await fire('save-quote', 'click');
    const [h] = history();
    const [red, blue, empty, unused] = spools();
    const bare = ({ date, ...line }) => line;
    assert.deepEqual(red.refillHistory[0], refill);
    assert.deepEqual(red.refillHistory.slice(1).map(bare), [{ op: 'print', grams: -120.5, afterGrams: 379.5, note: 'Widget', entry: h.id }]);
    assert.deepEqual(blue.refillHistory.map(bare), [{ op: 'print', grams: -30, afterGrams: 0, note: 'Widget', entry: h.id }]);
    assert.equal(empty.refillHistory, undefined);
    assert.deepEqual(unused.refillHistory, []);
  });

  it('B50: undo takes only its own line off the log', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    wire();
    seedSheet({ grams: '100', spoolId: 's1' });
    await fire('save-quote', 'click');
    const first = history()[0].id;
    wire(); // a second stamp right after the first is taken for a double tap
    seedSheet({ grams: '50', spoolId: 's1' });
    await fire('save-quote', 'click');
    assert.deepEqual(spools()[0].refillHistory.map(l => l.grams), [-100, -50]);
    buttonHandlers.at(-1)({ stopPropagation() {} });
    assert.equal(spools()[0].remainingGrams, 400);
    assert.deepEqual(spools()[0].refillHistory.map(l => [l.op, l.grams, l.entry]), [['print', -100, first]]);
  });

  it('archive-double-tap: ignores a second tap while a stamp is in flight', async () => {
    wire();
    seedSheet();
    const p1 = fire('save-quote', 'click');
    const p2 = fire('save-quote', 'click');
    await Promise.all([p1, p2]);
    assert.equal(history().length, 1);
  });

  it('archive-double-tap: ids stay unique when entries share a millisecond', async () => {
    const realNow = Date.now;
    Date.now = () => 1700000000000;
    try {
      wire();
      seedSheet();
      await fire('save-quote', 'click');
      wire();
      seedSheet();
      await fire('save-quote', 'click');
    } finally { Date.now = realNow; }
    const ids = history().map(h => h.id);
    assert.equal(ids.length, 2);
    assert.notEqual(ids[0], ids[1]);
  });

  it('leaves product edit mode after stamping', async () => {
    wire();
    seedSheet();
    setEditingMode('prod1', 'Prod');
    await fire('save-quote', 'click');
    assert.equal(getEditingProductId(), null);
  });

  it('in cloud mode logs the archive and the undo as activity', async () => {
    enterCloudMode();
    const logged = [];
    fb.collection = (_db, ...p) => p.join('/');
    fb.doc = (_db, ...p) => p.join('/');
    fb.addDoc = async (_c, data) => { logged.push(data.action); };
    fb.setDoc = async () => {};
    fb.deleteDoc = async () => {};
    wire();
    seedSheet();
    await fire('save-quote', 'click');
    assert.match(logged[0], /^archived "Widget" — /);
    buttonHandlers[0]({ stopPropagation() {} });
    assert.deepEqual(logged.slice(1), ['undid archive of "Widget"']);
  });
});

describe('printQuote', () => {
  function withPopup(w, fn) {
    const prev = window.open;
    window.open = () => w;
    try { fn(); } finally { window.open = prev; }
  }

  it('shows an error toast when the popup is blocked', () => {
    seed([entry(1, 'Q', '2026-01-10T10:00:00')]);
    withPopup(null, () => printQuote(1));
    assert.match(toastEl().textContent, /Popup blocked/);
    assert.ok(toastEl().classList.contains('error'));
  });

  it('does nothing for an unknown id', () => {
    let opened = false;
    const prev = window.open;
    window.open = () => { opened = true; return null; };
    try { printQuote(99); } finally { window.open = prev; }
    assert.equal(opened, false);
  });

  it('B43: leaves printer, grams and print time off the printed quote until the box is ticked', () => {
    seed([entry(5, 'Q', '2026-01-10T10:00:00', 30, {
      printerName: 'Prusa', hours: 2, grams: 12.34, filaments: [{ name: 'PLA', grams: 12.34 }],
      breakdown: { total: 30, shipping: 0 },
    })]);
    const print = () => {
      let html = '';
      withPopup({ document: { write: s => { html += s; }, close() {} } }, () => printQuote(5));
      return html;
    };
    const plain = print();
    assert.match(plain, /<td>PLA<\/td>/);
    assert.match(plain, /Total<\/td><td>\$30\.00/);
    assert.doesNotMatch(plain, /Prusa|12\.3|Print time|Used/);
    saveJobDetails(true);
    assert.match(print(), /Prusa[\s\S]*12\.3&nbsp;g[\s\S]*Print time: 2h 0m · Total filament: 12\.3 g/);
  });

  it('writes filament rows, escaped business info, shipping line, and total', () => {
    saveJobDetails(true);
    seed([entry(123456789, 'A <b>', '2026-01-10T10:00:00', 30, {
      printerName: 'Prusa',
      filaments: [{ name: 'PLA & co', grams: 12.34 }, { grams: 1 }],
      breakdown: { total: 30, shipping: 5 },
      settingsSnapshot: { businessName: 'Acme <X>', businessEmail: 'a@b.c', businessNotes: 'Thanks' },
    })]);
    let html = '', closed = false;
    withPopup({ document: { write: s => { html += s; }, close() { closed = true; } } }, () => printQuote(123456789));
    assert.ok(closed);
    assert.match(html, /Acme &lt;X&gt;/);
    assert.match(html, /biz-notes">Thanks/);
    assert.match(html, /biz-email">a@b\.c/);
    assert.match(html, /PLA &amp; co/);
    assert.match(html, /<td>Filament<\/td>/);
    assert.match(html, /<td>Filament<\/td>/);
    assert.match(html, /Quote · A &lt;b&gt;/);
    assert.match(html, /Quote #456789/);
    assert.match(html, /<td>3D printed item<\/td><td>\$25\.00/);
    assert.match(html, /<td>Shipping<\/td><td>\$5\.00/);
    assert.match(html, /Total<\/td><td>\$30\.00/);
    assert.doesNotMatch(html, /Quoted via Print Pricer/);
    assert.ok(html.includes('</script>'));
  });

  it('omits the shipping row and business header when absent', () => {
    seed([entry(1, 'Plain', '2026-01-10T10:00:00', 12)]);
    let html = '';
    withPopup({ document: { write: s => { html += s; }, close() {} } }, () => printQuote(1));
    assert.doesNotMatch(html, /<td>Shipping/);
    assert.doesNotMatch(html, /class="biz"/);
    assert.match(html, /Quoted via Print Pricer/);
  });
});

describe('B8 quote status and customer', () => {
  const rows = () => Array.from({ length: 12 }, (_, i) => entry(
    i + 1, 'Job ' + i, new Date(2026, 0, 5 + i, 12).toISOString(), 10,
    {
      ...(i < 3 ? { status: 'paid' } : i < 5 ? { status: 'sent' } : {}),
      ...(i % 4 === 0 ? { customerName: 'Ada <b>' } : i % 4 === 1 ? { customerName: 'Bo' } : {}),
    },
  ));

  it('entryStatus reads absent or unknown values as draft', () => {
    assert.equal(entryStatus({}), 'draft');
    assert.equal(entryStatus({ status: 'bogus' }), 'draft');
    assert.equal(entryStatus({ status: 'paid' }), 'paid');
    assert.equal(entryStatus(null), 'draft');
  });

  it('each row has a status select with the current status selected', () => {
    seed([entry(1, 'A', '2026-01-01T12:00:00Z'), entry(2, 'B', '2026-01-02T12:00:00Z', 10, { status: 'accepted' })]);
    renderHistory();
    const byName = n => items.find(i => i.kids['.history-name'].textContent === n);
    assert.match(byName('A').innerHTML, /<option value="draft" selected>Draft/);
    assert.match(byName('B').innerHTML, /<option value="accepted" selected>Accepted/);
    assert.match(byName('B').innerHTML, /class="history-status is-accepted"/);
  });

  it('changing the select saves only the status and re-renders', () => {
    seed([entry(1, 'A', '2026-01-01T12:00:00Z', 10, { customerName: 'Cy' })]);
    renderHistory();
    const before = history()[0];
    buttons.status[0].handlers[0]({ target: { dataset: { status: '1' }, value: 'sent' } });
    const after = history()[0];
    assert.equal(after.status, 'sent');
    const { status: _, ...rest } = after;
    assert.deepEqual(rest, before);
  });

  it('setEntryStatus refuses unknown values, missing ids and no-op changes', () => {
    seed([entry(1, 'A', '2026-01-01T12:00:00Z')]);
    assert.equal(setEntryStatus(1, 'shipped'), false);
    assert.equal(setEntryStatus(9, 'paid'), false);
    assert.equal(setEntryStatus(1, 'draft'), false);
    assert.equal(history()[0].status, undefined);
    assert.equal(setEntryStatus(1, 'paid'), true);
  });

  it('in cloud mode pushes one doc whose only change is status, and logs it', async () => {
    enterCloudMode();
    const sets = [], logged = [];
    fb.collection = (_db, ...p) => p.join('/');
    fb.doc = (_db, ...p) => p.join('/');
    fb.setDoc = async (path, data) => { sets.push({ path, data }); };
    fb.addDoc = async (_c, data) => { logged.push(data.action); };
    fb.deleteDoc = async () => {};
    seed([entry(1, 'A', '2026-01-01T12:00:00Z'), entry(2, 'B', '2026-01-02T12:00:00Z')]);
    setEntryStatus(2, 'printed');
    await new Promise(r => setTimeout(r, 0));
    assert.equal(sets.length, 1);
    assert.equal(sets[0].path, 'groups/g1/archive/2');
    assert.equal(sets[0].data.status, 'printed');
    assert.deepEqual(logged, ['marked "B" printed']);
  });

  it('status filter keeps only that status; absent counts as draft', async () => {
    seed(rows());
    wire();
    renderHistory();
    items.length = 0;
    await fire('archive-status', 'change', { target: { value: 'paid' } });
    assert.equal(items.length, 3);
    items.length = 0;
    await fire('archive-status', 'change', { target: { value: 'draft' } });
    assert.equal(items.length, 7);
    assert.match(el('filter-meta').textContent, /^7 of 12/);
  });

  it('customer dropdown lists distinct names, escaped, and filters', async () => {
    seed(rows());
    wire();
    renderHistory();
    const html = el('archive-customer').innerHTML;
    assert.match(html, /^<option value="">All customers<\/option>/);
    assert.equal((html.match(/<option/g) || []).length, 3);
    assert.match(html, /Ada &lt;b&gt;/);
    assert.doesNotMatch(html, /<b>/);
    items.length = 0;
    await fire('archive-customer', 'change', { target: { value: 'Bo' } });
    assert.equal(items.length, 3);
    assert.ok(items.every(i => i.kids['.history-meta'].textContent.endsWith(' · Bo')));
  });

  it('a customer filter for a name no longer in the archive is dropped', async () => {
    seed(rows());
    wire();
    renderHistory();
    await fire('archive-customer', 'change', { target: { value: 'Bo' } });
    seed(rows().map(e => ({ ...e, customerName: e.customerName === 'Bo' ? '' : e.customerName })));
    items.length = 0;
    renderHistory();
    assert.equal(items.length, 12);
  });

  it('CSV export adds a status column', async () => {
    seed(rows());
    wire();
    let blob;
    const origUrl = URL.createObjectURL;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    try { await fire('export-csv', 'click'); } finally { URL.createObjectURL = origUrl; }
    const lines = (await blob.text()).trim().split('\n');
    assert.match(lines[0], /,status,rush,rounding,overhead,order_hours,order_grams\r?$/);
    assert.equal(lines.filter(l => /,paid,0\.00,0\.00,0\.00,[\d.]+,[\d.]+\r?$/.test(l)).length, 3);
    assert.equal(lines.filter(l => /,draft,0\.00,0\.00,0\.00,[\d.]+,[\d.]+\r?$/.test(l)).length, 7);
  });
});
