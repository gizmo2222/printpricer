// B5: fuller printed quote - quote number, valid-until date, payment terms,
// customer name and contact (printed quote only, never in a share link).
import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp, setPrinters } from './helpers/reset.js';
import { settings, filaments, addons, HISTORY_KEY } from '../printpricer/js/state.js';
import {
  initArchive, applyEntryToSheet, exportArchiveCsv, printQuote,
} from '../printpricer/js/archive.js';
import {
  validDays, quotePayload, encodeQuote, decodeQuote, quoteBodyHtml,
} from '../printpricer/js/share.js';
import { loadSettingsToForm } from '../printpricer/js/calc.js';

const origCreate = document.createElement;
const history = () => JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');

function entry(extra = {}) {
  return {
    id: 1765000123456, name: 'Vase', date: new Date(2026, 0, 10, 12).toISOString(), hours: 2, grams: 50,
    filaments: [{ name: 'PLA', grams: 50 }], addons: { notes: 'internal' },
    breakdown: { total: 40, shipping: 0 },
    customerName: 'Sam <Rivera>', customerContact: 'sam@x.test\n12 Main St',
    settingsSnapshot: { businessName: 'Acme', quoteValidDays: '30', paymentTerms: '50% deposit\nrest on delivery' },
    ...extra,
  };
}

let saveHandler;
function setupStamp() {
  saveHandler = null;
  el('save-quote').addEventListener = (t, fn) => { if (t === 'click') saveHandler = fn; };
  initArchive();
}

beforeEach(() => {
  resetApp();
  mock.method(console, 'error', () => {});
});
afterEach(() => {
  document.createElement = origCreate;
  delete globalThis.window;
  mock.restoreAll();
});

describe('validDays', () => {
  it('reads blank and missing as 14, keeps 0, floors and caps', () => {
    assert.equal(validDays(''), 14);
    assert.equal(validDays(undefined), 14);
    assert.equal(validDays(null), 14);
    assert.equal(validDays('0'), 0);
    assert.equal(validDays('30'), 30);
    assert.equal(validDays(7.9), 7);
    assert.equal(validDays('abc'), 14);
    assert.equal(validDays(-3), 14);
    assert.equal(validDays(99999), 3650);
  });
});

describe('quotePayload customer and terms', () => {
  it('takes valid days and terms from the snapshot', () => {
    const p = quotePayload(entry());
    assert.equal(p.valid, 30);
    assert.equal(p.terms, '50% deposit\nrest on delivery');
  });

  it('falls back to current settings, blank days read as 14', () => {
    settings.paymentTerms = 'Net 7';
    const p = quotePayload(entry({ settingsSnapshot: {} }));
    assert.equal(p.valid, 14);
    assert.equal(p.terms, 'Net 7');
  });

  it('leaves the customer out unless asked for, and out of share links always', () => {
    const share = quotePayload(entry());
    assert.equal('customer' in share, false);
    assert.ok(!JSON.stringify(share).includes('Sam'));
    const printed = quotePayload(entry(), { customer: true });
    assert.deepEqual(printed.customer, { name: 'Sam <Rivera>', contact: 'sam@x.test\n12 Main St' });
    const decoded = decodeQuote(encodeQuote(printed));
    assert.equal('customer' in decoded, false);
  });

  it('adds no customer block when the entry has none', () => {
    const p = quotePayload(entry({ customerName: undefined, customerContact: '  ' }), { customer: true });
    assert.equal('customer' in p, false);
  });

  it('decodes old links without valid as 14 days and clips terms', () => {
    const p = decodeQuote(encodeQuote({ ...quotePayload(entry()), valid: undefined, terms: 'x'.repeat(2000) }));
    assert.equal(p.valid, 14);
    assert.equal(p.terms.length, 1000);
  });
});

describe('quoteBodyHtml B5 lines', () => {
  it('shows quote number, valid-until date, terms and the escaped customer', () => {
    const html = quoteBodyHtml(quotePayload(entry(), { customer: true }));
    assert.match(html, /Quote #123456/);
    const until = new Date(2026, 0, 10, 12);
    until.setDate(until.getDate() + 30);
    assert.ok(html.includes('Valid until ' + until.toLocaleDateString()));
    assert.match(html, /Quote valid 30 days from issue/);
    assert.match(html, /Prepared for/);
    assert.match(html, /Sam &lt;Rivera&gt;/);
    assert.match(html, /sam@x\.test<br>12 Main St/);
    assert.match(html, /Payment terms<\/div><div>50% deposit<br>rest on delivery/);
  });

  it('drops the validity line at 0 days and the blocks when empty', () => {
    const html = quoteBodyHtml(quotePayload(entry({ settingsSnapshot: { quoteValidDays: 0 }, customerName: '', customerContact: '' }), { customer: true }));
    assert.doesNotMatch(html, /Valid until|Quote valid/);
    assert.doesNotMatch(html, /Prepared for|Payment terms/);
  });

  it('escapes HTML in terms from a link', () => {
    const p = decodeQuote(encodeQuote({ ...quotePayload(entry()), terms: '<img src=x onerror=alert(1)>' }));
    const html = quoteBodyHtml(p);
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /&lt;img/);
  });
});

describe('stamp, load, reset and print with a customer', () => {
  function seedSheet() {
    setPrinters([{ id: 'p1', name: 'P1', watts: 100 }]);
    el('print-name').value = 'Widget';
    el('time-h').value = '1';
    filaments.length = 0;
    filaments.push({ name: 'PLA', grams: '100', costPerKg: '25', spoolId: null });
  }

  it('stores trimmed customer fields on the entry, not in its addons', async () => {
    seedSheet();
    addons.customerName = '  Sam  ';
    addons.customerContact = 'sam@x.test';
    setupStamp();
    await saveHandler();
    const e = history()[0];
    assert.equal(e.customerName, 'Sam');
    assert.equal(e.customerContact, 'sam@x.test');
    assert.equal('customerName' in e.addons, false);
  });

  it('omits blank customer fields', async () => {
    seedSheet();
    setupStamp();
    await saveHandler();
    const e = history()[0];
    assert.equal('customerName' in e, false);
    assert.equal('customerContact' in e, false);
  });

  it('loads the customer back onto the sheet and reset clears it', () => {
    applyEntryToSheet(entry());
    assert.equal(addons.customerName, 'Sam <Rivera>');
    assert.equal(el('customer-name').value, 'Sam <Rivera>');
    assert.equal(el('customer-contact').value, 'sam@x.test\n12 Main St');
    let reset;
    el('reset-quote').addEventListener = (t, fn) => { if (t === 'click') reset = fn; };
    globalThis.confirm = () => true;
    initArchive();
    reset();
    assert.equal(addons.customerName, '');
    assert.equal(el('customer-contact').value, '');
  });

  it('prints the customer on the quote', () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry()]));
    let html = '';
    globalThis.window = { open: () => ({ document: { write: s => { html += s; }, close() {} } }) };
    printQuote(1765000123456);
    assert.match(html, /Prepared for/);
    assert.match(html, /Sam &lt;Rivera&gt;/);
    assert.match(html, /\.quote-label/);
  });

  it('adds customer columns at the end of the CSV', async () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry()]));
    let blob;
    const origUrl = URL.createObjectURL;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    try { exportArchiveCsv(); } finally { URL.createObjectURL = origUrl; }
    const [head, row] = (await blob.text()).split(/\r?\n/);
    assert.match(head, /,net,customer,customer_contact,quantity,status,rush,rounding,overhead,order_hours,order_grams$/);
    assert.match(row, /Sam <Rivera>/);
  });
});

describe('Defaults form', () => {
  it('fills the quote validity and payment terms inputs', () => {
    settings.quoteValidDays = '21';
    settings.paymentTerms = 'Net 14';
    loadSettingsToForm();
    assert.equal(el('s-quote-valid').value, '21');
    assert.equal(el('s-pay-terms').value, 'Net 14');
  });
});
