import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp, setPrinters, enterCloudMode } from './helpers/reset.js';
import {
  settings, filaments, addons, HISTORY_KEY, SPOOLS_KEY, PRODUCTS_KEY,
} from '../printpricer/js/state.js';
import {
  initArchive, renderHistory, applyEntryToSheet, exportArchiveCsv, printQuote,
} from '../printpricer/js/archive.js';
import { getEditingProductId, setEditingMode } from '../printpricer/js/products.js';
import { renderPrinters } from '../printpricer/js/printers.js';

const origCreate = document.createElement;
const origSetItem = localStorage.setItem;

let clickHandlers;
let undoHandlers;

function setupStamp() {
  clickHandlers = {};
  el('save-quote').addEventListener = (t, fn) => { if (t === 'click') clickHandlers.save = fn; };
  undoHandlers = [];
  // Capture the Undo button's click handler created by toastWithUndo.
  document.createElement = tag => {
    const e = origCreate(tag);
    if (tag === 'button') e.addEventListener = (t, fn) => { if (t === 'click') undoHandlers.push(fn); };
    return e;
  };
  initArchive();
}

function seedSheet({ grams = '100', spoolId = null } = {}) {
  setPrinters([{ id: 'p1', name: 'P1', watts: 100 }]);
  el('print-name').value = 'Widget';
  el('time-h').value = '1';
  filaments.length = 0;
  filaments.push({ name: 'PLA', grams, costPerKg: '25', spoolId });
}

const spools = () => JSON.parse(localStorage.getItem(SPOOLS_KEY));
const history = () => JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
const lastToast = () => el('toast');

beforeEach(() => {
  resetApp();
  mock.method(console, 'error', () => {});
});

afterEach(() => {
  document.createElement = origCreate;
  localStorage.setItem = origSetItem;
  delete globalThis.window;
});

describe('applyEntryToSheet', () => {
  it('P1: leaves product edit mode', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 5, name: 'Prod' }]));
    setEditingMode(5, 'Prod');
    assert.equal(String(getEditingProductId()), '5');
    applyEntryToSheet({ hours: 1, filaments: [], addons: {} });
    assert.ok(!getEditingProductId());
  });

  it('A8: never yields 60 minutes', () => {
    applyEntryToSheet({ hours: 1.999, filaments: [], addons: {} });
    assert.equal(el('time-h').value, 2);
    assert.equal(el('time-m').value, '');
    applyEntryToSheet({ hours: 1.5, filaments: [], addons: {} });
    assert.equal(el('time-h').value, 1);
    assert.equal(el('time-m').value, 30);
  });
});

describe('stamp and archive', () => {
  it('A1: undo restores only the stamped spools and keeps later edits', () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'PLA', remainingGrams: 500 },
      { id: 's2', name: 'PETG', remainingGrams: 300 },
    ]));
    seedSheet({ spoolId: 's1' });
    setupStamp();
    return clickHandlers.save().then(() => {
      assert.equal(spools().find(s => s.id === 's1').remainingGrams, 400);
      // user edits s2 and adds s3 after stamping
      const cur = spools();
      cur.find(s => s.id === 's2').remainingGrams = 111;
      cur.push({ id: 's3', name: 'ABS', remainingGrams: 1000 });
      localStorage.setItem(SPOOLS_KEY, JSON.stringify(cur));
      undoHandlers[0]({ stopPropagation() {} });
      const after = spools();
      assert.equal(after.find(s => s.id === 's1').remainingGrams, 500);
      assert.equal(after.find(s => s.id === 's2').remainingGrams, 111);
      assert.ok(after.find(s => s.id === 's3'));
      assert.equal(history().length, 0);
    });
  });

  it('undo with the Printers tab open takes the hours out of the service line', async () => {
    seedSheet();
    setPrinters([{ id: 'p1', name: 'P1', watts: 100, maintIntervalHours: 10, maintLastHours: 0 }]);
    el('time-h').value = '4';
    setupStamp();
    await clickHandlers.save();
    const { querySelector, createElement } = document;
    const cards = [];
    document.querySelector = () => ({ dataset: { pane: 'printers' } });
    document.createElement = tag => {
      const e = createElement(tag);
      e.querySelector = () => el('card-part');
      cards.push(e);
      return e;
    };
    const serviceLine = () => cards.at(-1).innerHTML.match(/Service in [^<]*/)?.[0];
    try {
      renderPrinters();
      assert.equal(serviceLine(), 'Service in 6h 0m');
      undoHandlers[0]({ stopPropagation() {} });
      assert.equal(serviceLine(), 'Service in 10h 0m');
    } finally { document.querySelector = querySelector; }
  });

  it('undo gives back what this stamp took and keeps a change made in between', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'Shared', remainingGrams: 500 },
      { id: 's2', name: 'Short', remainingGrams: 30 },
    ]));
    seedSheet({ spoolId: 's1' });
    filaments.push({ name: 'PETG', grams: '80', costPerKg: '25', spoolId: 's2' });
    setupStamp();
    await clickHandlers.save();
    assert.deepEqual(spools().map(s => s.remainingGrams), [400, 0]);
    // Another print, stamped on a second device, takes 50 g of the same spool.
    const cur = spools();
    cur[0].remainingGrams = 350;
    cur[0].refillHistory.push({ date: Date.now(), op: 'print', grams: -50, afterGrams: 350, entry: 9 });
    localStorage.setItem(SPOOLS_KEY, JSON.stringify(cur));
    const { id } = history()[0];
    undoHandlers[0]({ stopPropagation() {} });
    assert.deepEqual(history(), []);
    assert.deepEqual(spools().map(s => s.remainingGrams), [450, 30]);
    // Its log goes on from the other print; the log of the untouched spool is as before.
    assert.deepEqual(spools()[0].refillHistory.map(l => [l.op, l.grams, l.afterGrams, l.entry]),
      [['print', -100, 400, id], ['print', -50, 350, 9], ['return', 100, 450, id]]);
    assert.deepEqual(spools()[1].refillHistory, []);
    assert.equal(lastToast().textContent, 'Stamp undone');
  });

  it('undo leaves a spool alone that was counted by hand since, and says so', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'Weighed', remainingGrams: 500 },
      { id: 's2', name: 'Empty', remainingGrams: 0 },
    ]));
    seedSheet({ spoolId: 's1' });
    filaments.push({ name: 'PETG', grams: '80', costPerKg: '25', spoolId: 's2' });
    setupStamp();
    await clickHandlers.save();
    const cur = spools();
    cur[0].remainingGrams = 512;
    cur[0].refillHistory.push({ date: Date.now() + 5, op: 'weigh', grams: 112, afterGrams: 512, tare: 200 });
    localStorage.setItem(SPOOLS_KEY, JSON.stringify(cur));
    undoHandlers[0]({ stopPropagation() {} });
    assert.deepEqual(history(), []);
    assert.deepEqual(spools(), cur);
    assert.equal(lastToast().textContent, 'Stamp undone. Counted by hand since, so left as is: Weighed');
  });

  it('undo shows the old count at once when the Spools pane is open', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', spoolGrams: 1000, remainingGrams: 500 }]));
    seedSheet({ spoolId: 's1' });
    setupStamp();
    await clickHandlers.save();
    const { querySelector, createElement } = document;
    document.querySelector = () => ({ dataset: { pane: 'spools' } });
    document.createElement = tag => { const e = createElement(tag); e.querySelector = () => el('spool-part'); return e; };
    try { undoHandlers[0]({ stopPropagation() {} }); } finally { document.querySelector = querySelector; }
    assert.match(el('block-detail-spools').innerHTML, /0\.50 KG/);
  });

  it('A2: a full localStorage shows a toast and does not deduct spools', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    seedSheet({ spoolId: 's1' });
    setupStamp();
    localStorage.setItem = (k, v) => {
      if (k === HISTORY_KEY) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
      return origSetItem(k, v);
    };
    await clickHandlers.save();
    localStorage.setItem = origSetItem;
    assert.match(lastToast().textContent, /storage is full/i);
    assert.ok(lastToast().classList.contains('error'));
    assert.equal(spools()[0].remainingGrams, 500);
  });

  // A browser with room for one of the two lists and not for the other.
  const fullFor = key => (k, v) => { if (k === key) throw new Error('QuotaExceededError'); return origSetItem(k, v); };

  it('a stamp whose spools do not fit is not archived either', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ id: 1, name: 'Earlier' }]));
    seedSheet({ spoolId: 's1' });
    setupStamp();
    localStorage.setItem = fullFor(SPOOLS_KEY);
    await clickHandlers.save();
    assert.deepEqual(history(), [{ id: 1, name: 'Earlier' }]);
    assert.deepEqual(spools(), [{ id: 's1', name: 'PLA', remainingGrams: 500 }]);
    assert.match(lastToast().textContent, /^Storage is full, so the quote was not saved\./);
    assert.ok(lastToast().classList.contains('error'));
    assert.deepEqual(undoHandlers, []);
  });

  it('an undo that does not fit leaves the stamp whole', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    seedSheet({ spoolId: 's1' });
    setupStamp();
    await clickHandlers.save();
    const before = [history(), spools()];
    localStorage.setItem = fullFor(SPOOLS_KEY);
    undoHandlers[0]({ stopPropagation() {} });
    assert.deepEqual([history(), spools()], before);
    assert.match(lastToast().textContent, /^Browser storage is full, so the stamp was not undone\./);
    assert.ok(lastToast().classList.contains('error'));
  });

  it('A3: refuses an oversized quote in cloud mode', async () => {
    enterCloudMode();
    seedSheet();
    addons.photos = ['x'.repeat(960 * 1024)];
    setupStamp();
    await clickHandlers.save();
    assert.equal(history().length, 0);
    assert.match(lastToast().textContent, /too large/i);
  });

  it('A3: refuses more than 24 photos in cloud mode', async () => {
    enterCloudMode();
    seedSheet();
    addons.photos = Array.from({ length: 25 }, () => 'p');
    setupStamp();
    await clickHandlers.save();
    assert.equal(history().length, 0);
  });

  it('A3: allows a large quote when not in cloud mode', async () => {
    seedSheet();
    addons.photos = ['x'.repeat(960 * 1024)];
    setupStamp();
    await clickHandlers.save();
    assert.equal(history().length, 1);
  });

  it('A7: negative grams do not refill a spool or reduce entry grams', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    seedSheet({ grams: '-50', spoolId: 's1' });
    filaments.push({ name: 'PLA', grams: '100', costPerKg: '25', spoolId: null });
    setupStamp();
    await clickHandlers.save();
    assert.equal(spools()[0].remainingGrams, 500);
    assert.equal(history()[0].grams, 100);
  });
});

describe('B41: the stamp notes what it took', () => {
  const stamp = async rows => {
    seedSheet();
    filaments.length = 0;
    rows.forEach(([spoolId, grams]) => filaments.push({ name: 'PLA', grams, costPerKg: '25', spoolId }));
    setupStamp();
    await clickHandlers.save();
    return history()[0].filaments;
  };

  it('for the whole order, and never more than the spool had', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'Black', remainingGrams: 500 },
      { id: 's2', name: 'Red', remainingGrams: 60 },
    ]));
    addons.quantity = '2';
    const rows = await stamp([['s1', '100'], ['s2', '50'], [null, '5'], ['gone', '5']]);
    assert.deepEqual(rows.map(r => r.taken), [200, 60, undefined, 0]);
    assert.equal('taken' in rows[2], false);
    assert.deepEqual(rows.map(r => r.grams), ['100', '50', '5', '5']); // still per unit, as typed
    assert.deepEqual(spools().map(s => s.remainingGrams), [300, 0]);
  });

  it('two rows on one spool share what it had', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'Black', remainingGrams: 150 }]));
    const rows = await stamp([['s1', '100'], ['s1', '100']]);
    assert.deepEqual(rows.map(r => r.taken), [100, 50]);
    assert.equal(spools()[0].remainingGrams, 0);
  });

  it('a loaded entry does not pass its figure on to the next stamp', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'Black', remainingGrams: 500 }]));
    await stamp([['s1', '100']]);
    applyEntryToSheet(history()[0]);
    filaments[0].spoolId = null;
    setupStamp(); // a second stamp right after the first would be taken for a double tap
    await clickHandlers.save();
    assert.equal(history().length, 2);
    assert.equal('taken' in history()[0].filaments[0], false);
    assert.equal(history()[1].filaments[0].taken, 100);
    assert.equal(spools()[0].remainingGrams, 400);
  });
});

describe('stamp shortage warning', () => {
  const capture = () => {
    const spans = [];
    const prev = document.createElement;
    document.createElement = tag => {
      const e = prev(tag);
      if (tag === 'span') spans.push(e);
      return e;
    };
    return spans;
  };

  it('B9: names the spool and shortfall, still archives and clamps to 0', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([
      { id: 's1', name: 'Red <PLA>', remainingGrams: 60 },
    ]));
    seedSheet({ grams: '100', spoolId: 's1' });
    setupStamp();
    const spans = capture();
    await clickHandlers.save();
    assert.equal(history().length, 1);
    assert.equal(spools()[0].remainingGrams, 0);
    assert.ok(spans.some(e => e.textContent.includes('Short on stock: Red <PLA> by 40 g')));
  });

  it('B9: no shortage text when stock covers the print', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    seedSheet({ grams: '100', spoolId: 's1' });
    setupStamp();
    const spans = capture();
    await clickHandlers.save();
    assert.ok(!spans.some(e => (e.textContent || '').includes('Short on stock')));
  });
});

describe('history rendering and export', () => {
  beforeEach(() => {
    // The fake DOM's createElement has no working querySelector; give list items one.
    document.createElement = tag => {
      const e = origCreate(tag);
      e.querySelector = () => origCreate('child');
      return e;
    };
  });
  const bad = { id: 1, name: 'Bad', date: new Date().toISOString(), hours: '2', grams: '5', breakdown: {} };
  const good = { id: 2, name: 'Good', date: new Date().toISOString(), hours: 1, grams: 10, breakdown: { total: 5 } };

  it('A6: malformed entries do not break renderHistory', () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([bad, good]));
    assert.doesNotThrow(() => renderHistory());
  });

  it('A5: hiding the filter clears search and sort controls', () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([good]));
    el('archive-search').value = 'abc';
    el('archive-sort').value = 'price-desc';
    renderHistory();
    assert.equal(el('archive-search').value, '');
    assert.equal(el('archive-sort').value, 'date-desc');
  });

  async function captureCsv() {
    let blob;
    let name;
    const origUrl = URL.createObjectURL;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    document.createElement = tag => {
      const e = origCreate(tag);
      Object.defineProperty(e, 'download', { set: v => { name = v; }, get: () => name });
      return e;
    };
    try { exportArchiveCsv(); } finally { URL.createObjectURL = origUrl; }
    return { text: await blob.text(), name };
  }

  it('A6: CSV export survives malformed entries', async () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([bad, good]));
    const { text } = await captureCsv();
    assert.match(text, /Good/);
  });

  it('A4: CSV date uses local time, not UTC', async () => {
    const prevTz = process.env.TZ;
    process.env.TZ = 'Pacific/Auckland'; // UTC+12/13
    try {
      const d = new Date(2026, 0, 15, 1, 30); // local 01:30, previous day in UTC
      localStorage.setItem(HISTORY_KEY, JSON.stringify([{ ...good, date: d.toISOString() }]));
      const { text } = await captureCsv();
      assert.match(text, /\n2026-01-15,/);
    } finally {
      if (prevTz === undefined) delete process.env.TZ; else process.env.TZ = prevTz;
    }
  });

  it('A6: printQuote survives a malformed entry', () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([bad]));
    let html = '';
    globalThis.window = { open: () => ({ document: { write: s => { html += s; }, close() {} } }) };
    assert.doesNotThrow(() => printQuote(1));
    assert.ok(html.length > 0);
  });
});

describe('quantity on the archive (B7)', () => {
  it('stores quantity top-level, unit price and breaks, and deducts grams per unit', async () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1', name: 'PLA', remainingGrams: 500 }]));
    seedSheet({ spoolId: 's1' });
    addons.quantity = '3';
    setupStamp();
    await clickHandlers.save();
    const e = history()[0];
    assert.equal(e.quantity, 3);
    assert.equal('quantity' in e.addons, false);
    assert.ok(Math.abs(e.breakdown.unitGross - e.breakdown.gross / 3) < 1e-9);
    assert.deepEqual(e.breakdown.breaks.map(b => b.qty), [1, 5, 10, 25]);
    assert.equal(spools()[0].remainingGrams, 200);
  });

  it('leaves quantity off at 1 and restores it (default 1) on load', async () => {
    seedSheet();
    setupStamp();
    await clickHandlers.save();
    const e = history()[0];
    assert.equal('quantity' in e, false);
    assert.equal(e.breakdown.breaks.length, 4);
    applyEntryToSheet({ ...e, quantity: 4 });
    assert.equal(addons.quantity, 4);
    assert.equal(el('quantity').value, 4);
    applyEntryToSheet(e);
    assert.equal(addons.quantity, 1);
    assert.equal(el('quantity').value, 1);
  });

  it('reset-quote puts quantity back to 1', () => {
    const handlers = {};
    el('reset-quote').addEventListener = (t, fn) => { handlers[t] = fn; };
    initArchive();
    addons.quantity = '6';
    handlers.click();
    assert.equal(addons.quantity, 1);
    assert.equal(el('quantity').value, 1);
  });

  it('appends the quantity to the CSV, and hours and grams for the whole order (B53)', async () => {
    const date = new Date().toISOString(); // one for both: the export sorts by date
    localStorage.setItem(HISTORY_KEY, JSON.stringify([
      { id: 2, name: 'Many', date, hours: 1.25, grams: 10.5, quantity: 5, breakdown: { total: 5 } },
      { id: 1, name: 'One', date, hours: 1.25, grams: 10.5, breakdown: { total: 5 } },
    ]));
    let blob;
    const origUrl = URL.createObjectURL;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    try { exportArchiveCsv(); } finally { URL.createObjectURL = origUrl; }
    const [head, many, one] = (await blob.text()).split(/\r?\n/);
    assert.match(head, /^date,name,notes,printer,hours,grams,.*,customer,customer_contact,quantity,status,rush,rounding,overhead,order_hours,order_grams$/);
    assert.match(many, /,Many,,,1\.250,10\.50,.*,5,draft,0\.00,0\.00,0\.00,6\.250,52\.50$/);
    assert.match(one, /,One,,,1\.250,10\.50,.*,1,draft,0\.00,0\.00,0\.00,1\.250,10\.50$/);
  });
});
