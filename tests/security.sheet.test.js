import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, docHandlers } from './helpers/env.js';

// main.js captures elements at import time, so never call resetEnv/resetApp here.
const { handleFile } = await import('../printpricer/js/main.js');
const { settings, defaultSettings, filaments, addons, HISTORY_KEY, PRODUCTS_KEY } = await import('../printpricer/js/state.js');
const { saveJobDetails } = await import('../printpricer/js/storage.js');
const { renderHistory, applyEntryToSheet, printQuote } = await import('../printpricer/js/archive.js');
const { renderProducts, loadProductIntoEstimate, printEstimate, clearEditingMode } = await import('../printpricer/js/products.js');

const realCreate = document.createElement;
const realOpen = globalThis.window.open;
const GOOD = 'data:image/jpeg;base64,/9j/4AAQ';
const BEACON = 'https://evil.example/pixel.gif';
let items, popup;

beforeEach(() => {
  localStorage.clear();
  for (const k of Object.keys(settings)) delete settings[k];
  Object.assign(settings, defaultSettings);
  filaments.length = 0;
  Object.assign(addons, { laborMinutes: '', packagingCost: '', shippingCost: '', bom: [], notes: '', sellPrice: '', photos: [] });
  clearEditingMode();
  items = []; popup = null;
  document.createElement = tag => {
    const kid = { textContent: '' };
    return { className: '', innerHTML: '', querySelector: () => kid };
  };
  el('history-list').querySelectorAll = () => [];
  el('history-list').appendChild = i => items.push(i);
  el('products-grid').querySelectorAll = () => [];
  el('products-grid').appendChild = i => items.push(i);
  window.open = () => {
    popup = { html: '' };
    return { document: { write: h => { popup.html += h; }, close() {} } };
  };
});
afterEach(() => { document.createElement = realCreate; window.open = realOpen; });

describe('xss-archive-id-1 / xss-docid-1', () => {
  it('escapes archive entry ids in data attributes', () => {
    const id = '" onfocus=alert(1) x="';
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ id, name: 'n', date: new Date().toISOString(), breakdown: { total: 1 } }]));
    renderHistory();
    assert.ok(items.length === 1);
    assert.doesNotMatch(items[0].innerHTML, /" onfocus/);
    assert.match(items[0].innerHTML, /data-load="&quot; onfocus/);
  });
  it('numeric ids still render as plain digits', () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ id: 1700000000000, name: 'n', date: new Date().toISOString(), breakdown: { total: 1 } }]));
    renderHistory();
    assert.match(items[0].innerHTML, /data-del="1700000000000"/);
  });
  it('escapes product ids in the catalog cards', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: '"><img src=x onerror=alert(1)>', name: 'p' }]));
    renderProducts();
    assert.doesNotMatch(items[0].innerHTML, /<img src=x/);
  });
  it('escapes the quote number in the printed quote', () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ id: 'abc<img src=x onerror=alert(1)>', name: 'q', date: new Date().toISOString(), breakdown: { total: 1 } }]));
    renderHistory();
    // printQuote takes a numeric id from the dataset; a string id never matches, so call via a numeric id
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{ id: 5, name: 'q<img src=x onerror=alert(1)>', date: new Date().toISOString(), breakdown: { total: 1 } }]));
    printQuote(5);
    assert.doesNotMatch(popup.html, /<img src=x/);
  });
});

describe('xss-bom-qty-1', () => {
  it('escapes qty and unitCost in BOM rows, keeping numbers', async () => {
    addons.bom = [{ name: 'a', qty: '" onfocus=alert(1) x="', unitCost: '"><img src=x>' }, { name: 'b', qty: '12.5', unitCost: 0.1 }];
    await Promise.all(docHandlers('bom:render').map(h => h()));
    const h = el('bom-rows').innerHTML;
    assert.doesNotMatch(h, /" onfocus/);
    assert.doesNotMatch(h, /<img src=x/);
    assert.match(h, /value="12\.5"/);
    assert.match(h, /value="0\.1"/);
  });
});

describe('img-src-remote-url-1 / beacon-photo-src-1', () => {
  it('renderPhotos drops remote and non-image sources, keeps data URLs', async () => {
    addons.photos = [GOOD, BEACON, 'javascript:alert(1)'];
    await Promise.all(docHandlers('photo:render').map(h => h()));
    const h = el('photo-row').innerHTML;
    assert.equal((h.match(/<img /g) || []).length, 1);
    assert.doesNotMatch(h, /evil\.example|javascript:/);
  });
  it('product thumbnail skips a remote photo', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 1, name: 'p', photos: [BEACON] }]));
    renderProducts();
    assert.doesNotMatch(items[0].innerHTML, /<img|evil\.example/);
  });
  it('product thumbnail keeps a data URL photo', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 1, name: 'p', photos: [GOOD] }]));
    renderProducts();
    assert.match(items[0].innerHTML, /<img class="product-photo-thumb" src="data:image\/jpeg/);
  });
  it('loading a product into the estimate filters photos', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 3, name: 'p', photos: [GOOD, BEACON], filaments: [] }]));
    loadProductIntoEstimate(3);
    assert.deepEqual(addons.photos, [GOOD]);
  });
  it('loading an archive entry filters photos, including legacy single photo', () => {
    applyEntryToSheet({ hours: 1, addons: { photos: [BEACON, GOOD] } });
    assert.deepEqual(addons.photos, [GOOD]);
    applyEntryToSheet({ hours: 1, addons: { photo: BEACON } });
    assert.deepEqual(addons.photos, []);
  });
  it('spec sheet popup omits remote photos', async () => {
    addons.photos = [GOOD, BEACON];
    el('print-name').value = 'x';
    await printEstimate();
    assert.ok(popup, 'popup opened');
    assert.doesNotMatch(popup.html, /evil\.example/);
    assert.match(popup.html, /data:image\/jpeg/);
  });
});

describe('dos-zip-bomb-1 (part)', () => {
  it('rejects files over 200 MB with an error toast', async () => {
    await handleFile({ name: 'big.3mf', size: 250 * 1048576, text: async () => '' });
    assert.equal(el('toast').textContent, 'File is too large (250 MB); the limit is 200 MB.');
    assert.ok(el('toast').classList.contains('error'));
  });
});

describe('xss-share-quote-1', () => {
  it('escapes business, printer and filament strings in the printed quote and the share link body', async () => {
    const evil = '<script>alert(1)</script><img src=x onerror=alert(2)>';
    saveJobDetails(true); // the printer name is on the quote only with the box ticked
    localStorage.setItem(HISTORY_KEY, JSON.stringify([{
      id: 7, name: evil, date: new Date().toISOString(), printerName: evil, grams: 1, hours: 1,
      filaments: [{ name: evil, grams: 1 }], breakdown: { total: 3 },
      settingsSnapshot: { businessName: evil, businessEmail: evil, businessNotes: evil },
    }]));
    printQuote(7);
    assert.equal(popup.html.split('&lt;script&gt;alert(1)').length - 1 >= 4, true, 'name, printer, filament and business are all there, escaped');
    assert.doesNotMatch(popup.html.replace('<script>window.onload', ''), /<script>alert|<img src=x/);
    const { quotePayload, encodeQuote, decodeQuote, quoteBodyHtml } = await import('../printpricer/js/share.js');
    const body = quoteBodyHtml(decodeQuote(encodeQuote(quotePayload(JSON.parse(localStorage.getItem(HISTORY_KEY))[0]))));
    assert.doesNotMatch(body, /<script|<img/i);
  });
});
