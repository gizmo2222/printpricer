import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, resetElListeners } from './helpers/env.js';
import { resetApp, setPrinters, enterCloudMode } from './helpers/reset.js';
import { settings, filaments, addons, PRODUCTS_KEY, ACTIVE_PRINTER_KEY } from '../printpricer/js/state.js';
import {
  renderProducts, initProductsUI, saveEstimateAsProduct, loadProductIntoEstimate,
  setEditingMode, clearEditingMode, getEditingProductId, printEstimate, checkProductSize,
} from '../printpricer/js/products.js';
import { saveJobDetails } from '../printpricer/js/storage.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { recalc } from '../printpricer/js/calc.js';
import { setCurrencySymbol } from '../printpricer/js/utils.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

const realCreate = document.createElement;
const realOpen = globalThis.window.open;
const realConfirm = globalThis.confirm;
const realCreateUrl = URL.createObjectURL;

let items;      // card elements appended to the grid
let anchors;    // <a> elements created by downloadFile
let blobs;      // blobs handed to URL.createObjectURL
let popup;      // { html, closed } for the last popup, or null
let openCalls;

const stored = () => JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]');
const putProducts = list => localStorage.setItem(PRODUCTS_KEY, JSON.stringify(list));
const toastText = () => el('toast').textContent;
const toastIsError = () => el('toast').classList.contains('error');

/** Grid whose cards and buttons are fakes built from the rendered markup. */
function setupGrid() {
  items = [];
  const handlers = {}; // attr -> [{ id, fns, btn }]
  const grid = el('products-grid');
  grid.appendChild = item => items.push(item);
  grid.querySelectorAll = sel => {
    const attr = sel.slice(1, -1); // [data-edit-product] -> data-edit-product
    const key = attr.replace('data-', '').replace(/-(\w)/g, (_, c) => c.toUpperCase());
    handlers[attr] = [];
    for (const item of items) {
      const m = item.innerHTML.match(new RegExp(attr + '="([^"]*)"'));
      if (!m) continue;
      const rec = { id: m[1], fns: [] };
      rec.btn = { addEventListener: (t, fn) => rec.fns.push(fn), key };
      handlers[attr].push(rec);
    }
    return handlers[attr].map(r => r.btn);
  };
  return {
    /** Click the nth button with this data attribute. */
    click: async (attr, n = 0) => {
      const rec = handlers[attr][n];
      for (const fn of rec.fns) await fn({ target: { dataset: { [rec.btn.key]: rec.id } } });
    },
  };
}

beforeEach(() => {
  resetApp();
  clearEditingMode();
  mock.method(console, 'error', () => {});
  anchors = []; blobs = []; popup = null; openCalls = 0;
  document.createElement = tag => {
    if (tag === 'a') {
      const a = { click() { a.clicked = true; }, remove() {} };
      anchors.push(a);
      return a;
    }
    const nameEl = { textContent: '' };
    return { className: '', innerHTML: '', nameEl, querySelector: () => nameEl };
  };
  URL.createObjectURL = b => { blobs.push(b); return 'blob:fake'; };
  window.open = () => {
    openCalls++;
    popup = { html: '', closed: false };
    return { document: { write: h => { popup.html += h; }, close: () => { popup.closed = true; } } };
  };
});

afterEach(() => {
  document.createElement = realCreate;
  window.open = realOpen;
  globalThis.confirm = realConfirm;
  URL.createObjectURL = realCreateUrl;
  mock.restoreAll();
});

describe('renderProducts', () => {
  it('shows the empty state and hides the action buttons', () => {
    setupGrid();
    renderProducts();
    assert.match(el('products-grid').innerHTML, /No products yet/);
    assert.equal(el('product-count').innerHTML, 'No products saved yet');
    assert.equal(el('products-actions').style.display, 'none');
    assert.match(el('block-detail-products').innerHTML, /Saved templates/);
    assert.equal(el('block-detail-products').classList.contains('active-info'), false);
  });

  it('does nothing when the grid element is missing from the DOM', () => {
    const real = document.getElementById;
    document.getElementById = id => (id === 'products-grid' ? null : real(id));
    try { renderProducts(); } finally { document.getElementById = real; }
    assert.equal(el('product-count').innerHTML, '');
  });

  it('renders one card per product with count, catalog callout and target price', () => {
    setupGrid();
    setPrinters([{ id: 1, name: 'Prusa MK4' }]);
    putProducts([
      { id: 10, name: 'Gear', printerId: '1', hours: 1.5, sellPrice: '25', notes: 'matte',
        filaments: [{ grams: '10' }, { grams: '5.5' }], bom: [{}, {}] },
      { id: 11, name: 'Bare' },
    ]);
    renderProducts();
    assert.equal(items.length, 2);
    assert.equal(el('product-count').innerHTML, '<strong>2</strong> products in catalog');
    assert.equal(el('products-actions').style.display, 'flex');
    assert.match(el('block-detail-products').innerHTML, /^2 · .*25.* CATALOG/);
    assert.equal(el('block-detail-products').classList.contains('active-info'), true);
    const [gear, bare] = items;
    assert.equal(gear.nameEl.textContent, 'Gear');
    assert.match(gear.innerHTML, /Prusa MK4/);
    assert.match(gear.innerHTML, /15\.5 g/);
    assert.match(gear.innerHTML, /1h 30m/);
    assert.match(gear.innerHTML, /2 BOM items/);
    assert.match(gear.innerHTML, /matte/);
    assert.match(gear.innerHTML, /\$25\.00<span class="unit">target<\/span>/);
    assert.match(gear.innerHTML, /spool-swatch/);
    assert.doesNotMatch(bare.innerHTML, /target<\/span>|material-badge| g<\/span>|BOM item/);
  });

  it('uses singular wording for one product and one BOM item', () => {
    setupGrid();
    putProducts([{ id: 1, name: 'One', bom: [{}] }]);
    renderProducts();
    assert.equal(el('product-count').innerHTML, '<strong>1</strong> product in catalog');
    assert.match(items[0].innerHTML, /1 BOM item</);
  });

  it('puts the product name in via textContent and escapes notes and printer names', () => {
    setupGrid();
    setPrinters([{ id: 1, name: '<b>P</b>' }]);
    putProducts([{ id: 1, name: '<img src=x onerror=1>', printerId: '1', notes: '<i>n</i>' }]);
    renderProducts();
    assert.equal(items[0].nameEl.textContent, '<img src=x onerror=1>');
    assert.doesNotMatch(items[0].innerHTML, /<img src=x|<b>P|<i>n/);
    assert.match(items[0].innerHTML, /&lt;b&gt;P&lt;\/b&gt;/);
    assert.match(items[0].innerHTML, /&lt;i&gt;n&lt;\/i&gt;/);
  });

  it('thumbnails: first photo with a count for several, legacy single photo, swatch for none', () => {
    setupGrid();
    putProducts([
      { id: 1, name: 'A', photos: ['data:image/png;base64,a', 'data:image/png;base64,b', 'data:image/png;base64,c'] },
      { id: 2, name: 'B', photo: 'data:image/png;base64,legacy' },
      { id: 3, name: 'C', photos: [] },
    ]);
    renderProducts();
    assert.match(items[0].innerHTML, /src="data:image\/png;base64,a"/);
    assert.match(items[0].innerHTML, /Product photo \(3 photos\)/);
    assert.match(items[0].innerHTML, /<span class="photo-count" aria-hidden="true">3<\/span>/);
    assert.match(items[1].innerHTML, /src="data:image\/png;base64,legacy"/);
    assert.match(items[1].innerHTML, /\(1 photo\)/);
    assert.doesNotMatch(items[1].innerHTML, /photo-count/);
    assert.match(items[2].innerHTML, /spool-swatch/);
  });

  it('products-10: photo count ignores photos safeImageSrc rejects', () => {
    setupGrid();
    putProducts([
      { id: 1, name: 'A', photos: ['data:image/png;base64,a', 'javascript:alert(1)', 'data:image/png;base64,c'] },
      { id: 2, name: 'B', photos: ['data:image/png;base64,a', 'javascript:alert(1)'] },
    ]);
    renderProducts();
    assert.match(items[0].innerHTML, /\(2 photos\)/);
    assert.match(items[0].innerHTML, /photo-count" aria-hidden="true">2</);
    assert.match(items[1].innerHTML, /\(1 photo\)/);
    assert.doesNotMatch(items[1].innerHTML, /photo-count/);
  });

  it('marks the card being edited', () => {
    setupGrid();
    putProducts([{ id: 1, name: 'A' }, { id: 2, name: 'B' }]);
    setEditingMode(2, 'B');
    renderProducts();
    assert.equal(items[0].className, 'spool-item');
    assert.equal(items[1].className, 'spool-item editing');
    assert.match(items[1].innerHTML, /Editing…/);
    assert.match(items[0].innerHTML, />Edit</);
  });

  it('Edit button loads the product into the Estimate sheet', async () => {
    const grid = setupGrid();
    putProducts([{ id: 1, name: 'A' }, { id: 2, name: 'Widget', hours: 2, sellPrice: '9' }]);
    renderProducts();
    await grid.click('data-edit-product', 1);
    assert.equal(el('print-name').value, 'Widget');
    assert.equal(el('time-h').value, 2);
    assert.equal(getEditingProductId(), 2);
    assert.equal(addons.sellPrice, '9');
  });

  it('Print button opens the spec sheet for that product', async () => {
    const grid = setupGrid();
    putProducts([{ id: 1, name: 'First' }, { id: 2, name: 'Second' }]);
    renderProducts();
    await grid.click('data-print-product', 1);
    assert.equal(openCalls, 1);
    assert.match(popup.html, /<h1>Second<\/h1>/);
  });

  it('Delete button removes the product only after confirmation', async () => {
    const grid = setupGrid();
    putProducts([{ id: 1, name: 'Keep' }, { id: 2, name: 'Drop' }]);
    renderProducts();
    let asked;
    globalThis.confirm = msg => { asked = msg; return false; };
    await grid.click('data-del-product', 1);
    assert.equal(asked, 'Delete product "Drop"?');
    assert.equal(stored().length, 2);

    globalThis.confirm = () => true;
    await grid.click('data-del-product', 1);
    assert.deepEqual(stored().map(p => p.name), ['Keep']);
    assert.equal(el('product-count').innerHTML, '<strong>1</strong> product in catalog');
  });

  it('deleting the product being edited leaves edit mode', async () => {
    const grid = setupGrid();
    putProducts([{ id: 1, name: 'A' }]);
    setEditingMode(1, 'A');
    renderProducts();
    globalThis.confirm = () => true;
    await grid.click('data-del-product', 0);
    assert.equal(getEditingProductId(), null);
    assert.equal(el('update-product').style.display, 'none');
  });

  it('deleting another product keeps edit mode', async () => {
    const grid = setupGrid();
    putProducts([{ id: 1, name: 'A' }, { id: 2, name: 'B' }]);
    setEditingMode(1, 'A');
    renderProducts();
    globalThis.confirm = () => true;
    await grid.click('data-del-product', 1);
    assert.equal(getEditingProductId(), 1);
  });
});

describe('edit mode banner and buttons', () => {
  it('setEditingMode shows the banner name and the update button', () => {
    setEditingMode(5, 'Vase');
    assert.equal(el('editing-banner').style.display, '');
    assert.equal(el('editing-banner-name').textContent, 'Vase');
    assert.equal(el('update-product').style.display, '');
    assert.equal(el('edit-mode-hint').style.display, '');
  });

  it('setEditingMode falls back to a dash for a missing name', () => {
    setEditingMode(5, '');
    assert.equal(el('editing-banner-name').textContent, '—');
  });

  it('clearEditingMode hides banner, update button and hint', () => {
    setEditingMode(5, 'Vase');
    clearEditingMode();
    assert.equal(getEditingProductId(), null);
    assert.equal(el('editing-banner').style.display, 'none');
    assert.equal(el('update-product').style.display, 'none');
    assert.equal(el('edit-mode-hint').style.display, 'none');
  });

  it('clearEditingMode is a no-op when not editing', () => {
    el('editing-banner').style.display = 'sentinel';
    clearEditingMode();
    assert.equal(el('editing-banner').style.display, 'sentinel');
  });
});

describe('initProductsUI', () => {
  beforeEach(() => resetElListeners());

  it('shows the stored name in the banner when already editing, else hides it', () => {
    putProducts([{ id: 3, name: 'Stored name' }]);
    setEditingMode(3, 'stale');
    initProductsUI();
    assert.equal(el('editing-banner').style.display, '');
    assert.equal(el('editing-banner-name').textContent, 'Stored name');
    assert.equal(el('update-product').style.display, '');

    clearEditingMode();
    initProductsUI();
    assert.equal(el('editing-banner').style.display, 'none');
    assert.equal(el('update-product').style.display, 'none');
  });

  it('shows a dash when the edited product is no longer stored', () => {
    setEditingMode(99, 'gone');
    initProductsUI();
    assert.equal(el('editing-banner-name').textContent, '—');
  });

  it('cancel button exits edit mode and toasts', async () => {
    initProductsUI();
    setEditingMode(1, 'A');
    await fire('cancel-edit-btn', 'click');
    assert.equal(getEditingProductId(), null);
    assert.equal(toastText(), 'Exited edit mode');
  });

  it('wires the CSV and catalog buttons', async () => {
    initProductsUI();
    putProducts([{ id: 1, name: 'A' }]);
    await fire('export-products-csv', 'click');
    assert.equal(blobs.length, 1);
    await fire('print-products-catalog', 'click');
    assert.match(popup.html, /Product Catalog/);
  });
});

describe('saveEstimateAsProduct edge paths', () => {
  function sheet(name = 'Thing') {
    el('print-name').value = name;
    el('time-h').value = '1';
    el('time-m').value = '30';
    filaments.push({ name: 'PLA', grams: '20', costPerKg: '25', spoolId: 7 });
  }

  it('refuses a blank description', () => {
    el('print-name').value = '   ';
    saveEstimateAsProduct();
    assert.equal(stored().length, 0);
    assert.equal(toastIsError(), true);
    assert.match(toastText(), /Enter a description first/);
  });

  it('creates a product from the sheet and enters edit mode on it', () => {
    sheet();
    addons.sellPrice = '12'; addons.notes = 'n'; addons.laborMinutes = '5';
    addons.bom = [{ name: 'screw', qty: '2', unitCost: '0.1' }];
    saveEstimateAsProduct();
    const [p] = stored();
    assert.equal(p.name, 'Thing');
    assert.equal(p.hours, 1.5);
    assert.equal(p.sellPrice, '12');
    assert.equal(p.laborMinutes, '5');
    assert.deepEqual(p.filaments, [{ name: 'PLA', grams: '20', costPerKg: '25' }]);
    assert.deepEqual(p.bom, [{ name: 'screw', qty: '2', unitCost: '0.1' }]);
    assert.equal(getEditingProductId(), p.id);
    assert.equal(toastText(), 'Saved as new product · "Thing"');
  });

  it('drops a non-positive target price', () => {
    sheet(); addons.sellPrice = '0';
    saveEstimateAsProduct();
    assert.equal(stored()[0].sellPrice, '');
  });

  it('update overwrites the edited product, renames the banner, strips the legacy photo', () => {
    putProducts([{ id: 4, name: 'Old', photo: 'data:image/png;base64,old', extra: 'kept' }]);
    setEditingMode(4, 'Old');
    sheet('New name');
    saveEstimateAsProduct();
    const all = stored();
    assert.equal(all.length, 1);
    assert.equal(all[0].name, 'New name');
    assert.equal(all[0].extra, 'kept');
    assert.equal('photo' in all[0], false);
    assert.equal(el('editing-banner-name').textContent, 'New name');
    assert.equal(toastText(), 'Updated product · "New name"');
  });

  it('asNew while editing adds a second product and leaves the first alone', () => {
    putProducts([{ id: 4, name: 'Old' }]);
    setEditingMode(4, 'Old');
    sheet('Copy');
    saveEstimateAsProduct({ asNew: true });
    const all = stored();
    assert.equal(all.length, 2);
    assert.equal(all[0].name, 'Old');
    assert.equal(all[1].name, 'Copy');
    assert.equal(getEditingProductId(), all[1].id);
  });

  it('falls through to create when the edited product has disappeared', () => {
    putProducts([{ id: 1, name: 'Other' }]);
    setEditingMode(999, 'Ghost');
    sheet('Reborn');
    saveEstimateAsProduct();
    const all = stored();
    assert.equal(all.length, 2);
    assert.equal(all[1].name, 'Reborn');
    assert.equal(getEditingProductId(), all[1].id);
  });

  it('update is rejected, and nothing saved, when a cloud-mode product is too large', () => {
    enterCloudMode();
    putProducts([{ id: 4, name: 'Old' }]);
    setEditingMode(4, 'Old');
    sheet('Big');
    addons.photos = ['x'.repeat(960 * 1024)];
    saveEstimateAsProduct();
    assert.equal(stored()[0].name, 'Old');
    assert.equal(toastIsError(), true);
    assert.match(toastText(), /too large to sync/);
  });

  it('create is rejected when a cloud-mode product is too large', () => {
    enterCloudMode();
    sheet('Big');
    addons.photos = ['x'.repeat(960 * 1024)];
    saveEstimateAsProduct();
    assert.equal(stored().length, 0);
    assert.equal(getEditingProductId(), null);
  });
});

describe('loadProductIntoEstimate missing printer', () => {
  // Every message shown while the product loads: a second one would replace the first at once.
  const load = () => {
    putProducts([{ id: 8, name: 'P', printerId: '42' }]);
    const toasts = [];
    const t = el('toast');
    Object.defineProperty(t, 'textContent', { set: v => toasts.push(v), get: () => toasts.at(-1) ?? '', configurable: true });
    loadProductIntoEstimate(8);
    assert.equal(getEditingProductId(), 8);
    return toasts;
  };
  it('says so in the one message that stays, loads the product and keeps the current printer', () => {
    setPrinters([{ id: 1, name: 'Here' }]);
    assert.deepEqual(load(), ['Editing "P". Its printer no longer exists; keeping the current printer.']);
    assert.equal(toastIsError(), true, 'stays until it is clicked');
    assert.equal(localStorage.getItem(ACTIVE_PRINTER_KEY), '1');
  });
  it('says as well what was cleared', () => {
    setPrinters([{ id: 1, name: 'Here' }]);
    addons.rush = true;
    addons.customerName = 'Ann';
    assert.deepEqual(load(),
      ['Editing "P". Its printer no longer exists; keeping the current printer. Cleared: rush and customer.']);
    assert.equal(toastIsError(), true);
  });
  it('says that no printer is selected when there is none to keep', () => {
    assert.deepEqual(load(), ['Editing "P". Its printer no longer exists and no printer is selected.']);
  });
  it('is a plain message when the printer is there', () => {
    setPrinters([{ id: 1, name: 'Here' }, { id: 42, name: 'Its own' }]);
    assert.deepEqual(load(), ['Editing "P"']);
    assert.equal(toastIsError(), false);
    assert.equal(localStorage.getItem(ACTIVE_PRINTER_KEY), '42');
  });
});

describe('loadProductIntoEstimate BOM', () => {
  it('copies BOM rows into addons as strings, defaulting missing fields', () => {
    putProducts([{ id: 9, name: 'B', bom: [{ name: 'nut', qty: 3, unitCost: 0.5 }, {}] }]);
    loadProductIntoEstimate(9);
    assert.deepEqual(addons.bom, [
      { name: 'nut', qty: '3', unitCost: '0.5' },
      { name: '', qty: '', unitCost: '' },
    ]);
  });
});

describe('spec sheet (printProduct / printEstimate)', () => {
  const product = () => ({
    id: 20, name: 'Bracket', notes: 'Print flat', sellPrice: '40', printerId: '1', hours: 2,
    laborMinutes: '30', packagingCost: '1', shippingCost: '4',
    filaments: [{ name: 'PLA', grams: '100', costPerKg: '25' }],
    bom: [{ name: 'M3 screw', qty: '2', unitCost: '1.5' }],
  });
  function ready(extra = {}) {
    Object.assign(settings, { kwh: '0.2', failurePct: '10', marginPct: '20', laborRate: '30',
      marketplacePreset: 'etsy', businessName: 'Acme' });
    setPrinters([{ id: 1, name: 'Prusa MK4', watts: 200, hourlyRate: 1 }]);
    putProducts([{ ...product(), ...extra }]);
  }
  const print = async () => {
    const grid = setupGrid();
    renderProducts();
    await grid.click('data-print-product', 0);
  };

  it('writes the costed lines, target compare and marketplace net, then closes the document', async () => {
    ready();
    await print();
    const h = popup.html;
    assert.equal(popup.closed, true);
    assert.match(h, /<title>Spec · Bracket<\/title>/);
    assert.match(h, /Workshop spec · build sheet/);
    assert.match(h, /<td>Filament<\/td><td>\$2\.50<\/td>/);
    assert.match(h, /<td>Electricity<\/td><td>\$0\.08<\/td>/);
    assert.match(h, /<td>Machine time<\/td><td>\$2\.00<\/td>/);
    assert.match(h, /<td>Labor<\/td><td>\$15\.00<\/td>/);
    assert.match(h, /<td>Hardware \/ BOM<\/td><td>\$3\.00<\/td>/);
    assert.match(h, /Subtotal<\/td><td>\$23\.58<\/td>/);
    assert.match(h, /Failure markup \(10%\)<\/td><td>\$2\.36<\/td>/);
    assert.match(h, /Markup on cost \(20%\)<\/td><td>\$5\.19<\/td>/);
    assert.match(h, /\+ Shipping \(passthrough\)<\/td><td>\$4\.00<\/td>/);
    assert.match(h, /<span class="value">\$35\.13<\/span>/);
    // Cost 23.58 + 10% + 4 = 29.938; Etsy keeps 0.20 + 9.5% + 0.25 = 4.25 of $40.
    assert.match(h, /class="target-cmp over"><span>At \$40\.00: profit \$5\.81 \(14\.5% of the price\), \$2\.91 per print hour, fees \$4\.25<\/span>/);
    assert.match(h, /Etsy US fees<\/td><td class="rust">−\$3\.79/);
    assert.match(h, /Net to you<\/td><td>\$31\.34/);
    assert.match(h, /Prusa MK4/);
    assert.match(h, /Acme · Printed/);
    assert.match(h, /M3 screw/);
    assert.match(h, /BOM total<\/td><td[^>]*>\$3\.00/);
    assert.match(h, /Filament total<\/td><td[^>]*>\$2\.50/);
    assert.match(h, /Print flat/);
    assert.match(h, /2h 0m/);
    assert.match(h, /100\.0 g/);
  });

  it('names the chosen currency in the table heads', async t => {
    ready();
    await print();
    assert.match(popup.html, /<th[^>]*>\$ \/ kg<\/th>/);
    assert.match(popup.html, /<th[^>]*>Unit \$<\/th>/);

    settings.currencySymbol = '€';
    setCurrencySymbol('€');
    t.after(() => setCurrencySymbol(''));
    await print();
    assert.match(popup.html, /<th[^>]*>€ \/ kg<\/th>/);
    assert.match(popup.html, /<th[^>]*>Unit €<\/th>/);
    assert.doesNotMatch(popup.html, /\$/);
  });

  it('names the chosen currency in the note about a missing printer', async t => {
    settings.currencySymbol = '€';
    setCurrencySymbol('€');
    t.after(() => setCurrencySymbol(''));
    putProducts([{ id: 21, name: 'Plain', hours: 1, filaments: [{ name: 'PLA', grams: '10', costPerKg: '20' }] }]);
    await print();
    assert.match(popup.html, /No printer set — electricity & machine time shown as €0\.00/);
    assert.doesNotMatch(popup.html, /\$/);
  });

  it('shows a target price that loses money as a loss', async () => {
    ready({ sellPrice: '30' });
    await print();
    assert.match(popup.html, /class="target-cmp under"><span>At \$30\.00: profit -\$3\.24 \(/);
  });

  it('omits target, marketplace and optional rows when they do not apply', async () => {
    Object.assign(settings, { kwh: '0.2' });
    putProducts([{ id: 21, name: 'Plain', hours: 1, filaments: [{ name: 'PLA', grams: '10', costPerKg: '20' }] }]);
    await print();
    const h = popup.html;
    assert.doesNotMatch(h, /target-cmp (over|under)"/);
    assert.doesNotMatch(h, /net-panel"/);
    assert.doesNotMatch(h, /Hardware \/ BOM<\/td>/);
    assert.doesNotMatch(h, /<h2>Add-ons<\/h2>/);
    assert.doesNotMatch(h, /Bill of materials/);
    assert.doesNotMatch(h, /class="target"/);
    assert.match(h, /— any —/);
  });

  it('shows the Add-ons section when something is set', async () => {
    ready();
    await print();
    assert.match(popup.html, /<h2>Add-ons<\/h2>/);
    assert.match(popup.html, /Labor<\/td><td[^>]*>30 min/);
    assert.match(popup.html, /Packaging<\/td><td[^>]*>\$1\.00/);
    assert.match(popup.html, /Default shipping \(passthrough\)/);
  });

  it('escapes product name, notes, filament, BOM, printer and business name', async () => {
    Object.assign(settings, { businessName: '<u>Biz</u>' });
    setPrinters([{ id: 1, name: '<p>x</p>' }]);
    putProducts([{ id: 22, name: '<script>alert(1)</script>', notes: '<b>n</b>', printerId: '1',
      photos: ['a"b'], filaments: [{ name: '<f>', grams: '1' }], bom: [{ name: '<bom>', qty: '1' }] }]);
    await print();
    const h = popup.html;
    assert.match(h, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(h, /alert\(1\)<\/script>/);
    assert.match(h, /&lt;b&gt;n&lt;\/b&gt;/);
    assert.match(h, /&lt;f&gt;/);
    assert.match(h, /&lt;bom&gt;/);
    assert.match(h, /&lt;p&gt;x&lt;\/p&gt;/);
    assert.match(h, /&lt;u&gt;Biz&lt;\/u&gt;/);
    assert.doesNotMatch(h, /<img src=/); // non-data-URL photo is dropped (img-src-remote-url-1)
  });

  it('emits exactly one real script tag (the print trigger), closed properly', async () => {
    ready();
    await print();
    assert.equal(popup.html.split('<script>').length - 1, 1);
    assert.match(popup.html, /window\.print\(\), 100\);<\/script>/);
  });

  it('reports a blocked popup instead of throwing', async () => {
    ready();
    window.open = () => null;
    await print();
    assert.equal(toastIsError(), true);
    assert.equal(toastText(), 'Popup blocked — allow popups to print');
  });

  it('printing a product id that no longer exists does nothing', async () => {
    const grid = setupGrid();
    putProducts([{ id: 1, name: 'A' }]);
    renderProducts();
    putProducts([]); // removed behind the card's back
    await grid.click('data-print-product', 0);
    assert.equal(openCalls, 0);
  });

  describe('printEstimate', () => {
    it('refuses an empty sheet with an error toast', () => {
      printEstimate();
      assert.equal(openCalls, 0);
      assert.equal(toastIsError(), true);
      assert.match(toastText(), /Nothing to print yet/);
    });

    it('prints an unsaved snapshot labelled as an estimate', () => {
      Object.assign(settings, { kwh: '0.2' });
      setPrinters([{ id: 1, name: 'Prusa MK4', watts: 200, hourlyRate: 1 }]);
      el('print-name').value = ' My estimate ';
      el('time-h').value = '2'; el('time-m').value = '';
      filaments.push({ name: 'PETG', grams: '100', costPerKg: '30' });
      addons.sellPrice = '15';
      printEstimate();
      assert.match(popup.html, /Estimate · spec sheet/);
      assert.match(popup.html, /<h1>My estimate<\/h1>/);
      assert.match(popup.html, /PETG/);
      assert.match(popup.html, /<td>Filament<\/td><td>\$3\.00<\/td>/);
      assert.match(popup.html, /Target sell/);
      assert.equal(stored().length, 0);
    });

    it('uses "Untitled estimate" when only the time is filled in', () => {
      el('time-m').value = '30';
      printEstimate();
      assert.match(popup.html, /<h1>Untitled estimate<\/h1>/);
    });

    it('prints with just a filament weight', () => {
      filaments.push({ name: '', grams: '5', costPerKg: '' });
      printEstimate();
      assert.equal(openCalls, 1);
    });
  });
});

describe('printProductCatalog', () => {
  const run = () => fire('print-products-catalog', 'click');
  beforeEach(() => { resetElListeners(); initProductsUI(); });

  it('says the catalog is empty and opens nothing', async () => {
    await run();
    assert.equal(openCalls, 0);
    assert.equal(toastText(), 'Catalog is empty');
    assert.equal(toastIsError(), true);
  });

  it('reports a blocked popup', async () => {
    putProducts([{ id: 1, name: 'A' }]);
    window.open = () => null;
    await run();
    assert.equal(toastText(), 'Popup blocked — allow popups to print');
  });

  it('B43: leaves printer, print time and filament off until the box in Defaults is ticked', async () => {
    setPrinters([{ id: 1, name: 'Prusa' }]);
    putProducts([{ id: 2, name: 'Alpha', sellPrice: '10', printerId: '1', hours: 1, filaments: [{ grams: '12.5' }], bom: [{}] }]);
    const cells = (h, tag) => h.split(`<${tag}`).length - 1;
    await run();
    const plain = popup.html;
    assert.doesNotMatch(plain, /Prusa|Printer|Print time|Filament|12\.5|1h 0m/);
    assert.match(plain, /<strong>Alpha<\/strong>/);
    assert.match(plain, /colspan="2"[^>]*>Catalog total/);
    assert.equal(cells(plain, 'th>') + cells(plain, 'th '), 3); // Product, BOM, Target
    saveJobDetails(true);
    await run();
    const full = popup.html;
    assert.match(full, /<td>Prusa<\/td>/);
    assert.match(full, />1h 0m</);
    assert.match(full, />12\.5 g</);
    assert.match(full, /colspan="5"[^>]*>Catalog total/);
    assert.equal(cells(full, 'th>') + cells(full, 'th '), 6);
  });

  it('lists products by price descending then name, with totals and business header', async () => {
    saveJobDetails(true);
    Object.assign(settings, { businessName: 'Acme <Co>', businessEmail: 'a@b.c', businessNotes: 'Hi & bye' });
    setPrinters([{ id: 1, name: 'Prusa' }]);
    putProducts([
      { id: 1, name: 'Zed', sellPrice: '10' },
      { id: 2, name: 'Alpha', sellPrice: '10', printerId: '1', hours: 1, notes: 'ask 20 next time',
        filaments: [{ grams: '12.5' }], bom: [{}] },
      { id: 3, name: 'Top', sellPrice: '50.5' },
      { id: 4, name: 'Free' },
    ]);
    await run();
    const h = popup.html;
    assert.equal(popup.closed, true);
    const order = ['Top', 'Alpha', 'Zed', 'Free'].map(n => h.indexOf(`<strong>${n}</strong>`));
    assert.ok(order.every(i => i > 0), 'all rows present');
    assert.deepEqual([...order].sort((a, b) => a - b), order);
    assert.match(h, /4 products · Issued/);
    assert.match(h, /Catalog total \(target prices\)<\/td><td[^>]*>\$70\.50/);
    assert.match(h, /\$50\.50/);
    assert.match(h, /12\.5 g/);
    assert.doesNotMatch(h, /ask 20 next time/, 'B44: notes are private');
    assert.match(h, /<div class="biz-name">Acme &lt;Co&gt;<\/div>/);
    assert.match(h, /Hi &amp; bye/);
    assert.match(h, /a@b\.c/);
    assert.match(h, /Acme &lt;Co&gt; · Generated/);
  });

  it('omits the business header with no business name; singular count; escapes names', async () => {
    putProducts([{ id: 1, name: '<x>' }]);
    await run();
    assert.doesNotMatch(popup.html, /class="biz"/);
    assert.match(popup.html, /1 product · Issued/);
    assert.match(popup.html, /<strong>&lt;x&gt;<\/strong>/);
  });

  it('closes the script tag properly', async () => {
    putProducts([{ id: 1, name: 'A' }]);
    await run();
    assert.equal(popup.html.split('<script>').length - 1, 1);
    assert.match(popup.html, /<\/script>\s*<\/body>/);
  });
});

describe('exportProductsCsv', () => {
  beforeEach(() => { resetElListeners(); initProductsUI(); });

  it('says the catalog is empty and downloads nothing', async () => {
    await fire('export-products-csv', 'click');
    assert.equal(blobs.length, 0);
    assert.equal(toastText(), 'Catalog is empty');
  });

  it('downloads a CSV with header, quoting and computed columns', async () => {
    setPrinters([{ id: 1, name: 'Prusa, MK4' }]);
    putProducts([
      { id: 1, name: 'Gear, "big"', notes: 'line1\nline2', sellPrice: '12.5', printerId: '1', hours: 1.5,
        laborMinutes: '20', packagingCost: '0.5', shippingCost: '3',
        filaments: [{ name: 'PLA', grams: '100', costPerKg: '25' }, { name: 'PETG', grams: '50', costPerKg: '30' }],
        bom: [{ name: 'screw', qty: '4', unitCost: '0.25' }] },
      { id: 2, name: 'Bare' },
    ]);
    await fire('export-products-csv', 'click');
    assert.equal(blobs.length, 1);
    assert.equal(blobs[0].type, 'text/csv;charset=utf-8');
    const csv = await blobs[0].text();
    const lines = csv.split('\n');
    assert.equal(lines[0], 'name,notes,sell_price,printer,hours,total_grams,filament_cost,filaments,labor_minutes,packaging,shipping,bom_count,bom_total,bom_items,quantity');
    assert.ok(csv.includes('"Gear, ""big""","line1\nline2",12.50,"Prusa, MK4",1.500,150.00,4.00,PLA:100.0g@$25.00; PETG:50.0g@$30.00,20,0.50,3.00,1,1.00,screw:4@$0.25,1\n'));
    assert.ok(csv.includes('\nBare,,0.00,,0.000,0.00,0.00,,0,0.00,0.00,0,0.00,,1\n'));
    assert.ok(csv.endsWith('\n'));
    assert.equal(anchors.length, 1);
    assert.equal(anchors[0].clicked, true);
    assert.equal(anchors[0].href, 'blob:fake');
    assert.match(anchors[0].download, /^printpricer-products-\d{4}-\d{2}-\d{2}\.csv$/);
    assert.equal(toastText(), `Exported 2 products to ${anchors[0].download}`);
  });

  it('products-9: filename date is local time, not UTC', async () => {
    putProducts([{ id: 1, name: 'A' }]);
    const now = new Date(2026, 0, 5, 23, 30);
    mock.timers.enable({ apis: ['Date'], now });
    try { await fire('export-products-csv', 'click'); } finally { mock.timers.reset(); }
    assert.equal(anchors[0].download, 'printpricer-products-2026-01-05.csv');
  });

  it('uses singular wording for one product', async () => {
    putProducts([{ id: 1, name: 'A' }]);
    await fire('export-products-csv', 'click');
    assert.match(toastText(), /^Exported 1 product to /);
  });
});

// B36: a sheet or product for several units prices the whole order, so every
// output has to name the quantity and show the whole order's figures.
describe('quantity and rush on the outputs (B36)', () => {
  // 1 h at $1/h, 30 g at $20/kg, 12 min at $30/h, $1 packaging, $4 shipping,
  // two $0.25 screws. For five: 5 + 3 + 6 + 5 + 2.50 = 21.50, + 4 = 25.50.
  const five = (extra = {}) => ({
    id: 30, name: 'Hook', printerId: '1', hours: 1, quantity: 5,
    laborMinutes: '12', packagingCost: '1', shippingCost: '4',
    filaments: [{ name: 'PLA', grams: '30', costPerKg: '20' }],
    bom: [{ name: 'M3 screw', qty: '2', unitCost: '0.25' }], ...extra,
  });
  beforeEach(() => {
    resetElListeners();
    initProductsUI();
    Object.assign(settings, { kwh: '0', failurePct: '0', marginPct: '0', laborRate: '30' });
    setPrinters([{ id: 1, name: 'Prusa MK4', watts: 0, hourlyRate: 1 }]);
  });
  const card = p => { setupGrid(); putProducts([p]); renderProducts(); return items[0].innerHTML; };
  const spec = async p => {
    const grid = setupGrid();
    putProducts([p]);
    renderProducts();
    await grid.click('data-print-product', 0);
    return popup.html;
  };

  it('the card names the quantity and shows time and grams for all units', () => {
    const h = card(five());
    assert.match(h, /<span>5 units<\/span>\s*<span>· 150\.0 g<\/span>\s*<span>· 5h 0m<\/span>/);
    assert.match(h, /\$25\.50<span class="unit">est\. for 5<\/span>/);
    assert.match(card(five({ sellPrice: '40' })), /\$40\.00<span class="unit">target for 5<\/span>/);
  });

  it('the card says that an estimate is before VAT; a target price is what the buyer pays', () => {
    settings.vatPct = '20';
    assert.match(card(five()), /\$25\.50<span class="unit">est\. before VAT for 5<\/span>/);
    assert.match(card(five({ quantity: 1 })), /<span class="unit">est\. before VAT<\/span>/);
    assert.match(card(five({ sellPrice: '40' })), /\$40\.00<span class="unit">target for 5<\/span>/);
  });

  it('the sum counts what the buyer pays: a target price as it is, an estimate with VAT on top (B54)', () => {
    const show = () => {
      setupGrid();
      putProducts([five(), five({ id: 8, sellPrice: '40' })]);
      renderProducts();
      return el('block-detail-products').innerHTML.replace(/<.*/, '');
    };
    assert.equal(show(), '2 · $65.50 CATALOG');
    settings.vatPct = '20';
    assert.equal(show(), '2 · $70.60 incl. VAT · CATALOG');
    // The cards keep their own figures.
    assert.match(items[0].innerHTML, /\$25\.50<span class="unit">est\. before VAT for 5<\/span>/);
    assert.match(items[1].innerHTML, /\$40\.00<span class="unit">target for 5<\/span>/);
    for (const none of ['0', '', 'x', undefined]) {
      settings.vatPct = none;
      assert.equal(show(), '2 · $65.50 CATALOG', String(none));
    }
  });

  it('a card for one unit, or with no or a broken quantity, is as before', () => {
    for (const quantity of [1, undefined, '', 'x', 0, -3]) {
      const h = card(five({ quantity }));
      assert.match(h, /<span>30\.0 g<\/span>\s*<span>· 1h 0m<\/span>/, String(quantity));
      assert.match(h, /<span class="unit">est\.<\/span>/, String(quantity));
      assert.doesNotMatch(h, /units/, String(quantity));
    }
  });

  it('the spec sheet rows add up to the printed price of the order', async () => {
    const h = await spec(five({ sellPrice: '40' }));
    // meta grid
    assert.match(h, /repeat\(5, 1fr\)/);
    assert.match(h, /Quantity<\/div><div class="v">5 units</);
    assert.match(h, /Print time<\/div><div class="v">5h 0m<\/div><div class="s">1h 0m per unit</);
    assert.match(h, /Filament<\/div><div class="v">150\.0 g<\/div><div class="s">30\.0 g per unit</);
    assert.match(h, /Labor<\/div><div class="v">12 min<\/div><div class="s">once per order</);
    // filament and BOM rows match their totals
    assert.match(h, /<h2>Filaments to load · for 5 units<\/h2>/);
    assert.match(h, /150\.0&nbsp;g<\/td>\s*<td[^>]*>\$20\.00\/kg<\/td>\s*<td[^>]*>\$3\.00<\/td>/);
    assert.match(h, /Filament total<\/td><td[^>]*>\$3\.00/);
    assert.match(h, /kitting checklist · for 5 units<\/h2>/);
    assert.match(h, />10<\/td>\s*<td[^>]*>\$0\.25<\/td>\s*<td[^>]*>\$2\.50<\/td>/);
    assert.match(h, /BOM total<\/td><td[^>]*>\$2\.50/);
    // add-ons say what counts once
    assert.match(h, /<h2>Add-ons · for 5 units<\/h2>/);
    assert.match(h, /Labor, once per order<\/td><td[^>]*>12 min/);
    assert.match(h, /Packaging, \$1\.00 per unit<\/td><td[^>]*>\$5\.00/);
    assert.match(h, /Default shipping \(passthrough\), once per order<\/td><td[^>]*>\$4\.00/);
    // breakdown, stamp and target
    assert.match(h, /<h2>Cost breakdown · for 5 units<\/h2>/);
    assert.match(h, /<td>Machine time<\/td><td>\$5\.00</);
    assert.match(h, /Subtotal<\/td><td>\$21\.50</);
    assert.match(h, /Estimated price · for 5 units · \$5\.10 per unit<\/span>\s*<span class="value">\$25\.50</);
    assert.match(h, /<small>Target sell · for 5 units<\/small>/);
    assert.match(h, /<span>At \$40\.00 for the order of 5: profit /);
  });

  it('the spec sheet for one unit names no quantity', async () => {
    const h = await spec(five({ quantity: 1, sellPrice: '40' }));
    assert.doesNotMatch(h, /units|per unit|once per order|Quantity|Rush/);
    assert.match(h, /repeat\(4, 1fr\)/);
    assert.match(h, /<h2>Filaments to load<\/h2>/);
    assert.match(h, /<span class="label">Estimated price<\/span>/);
    assert.match(h, /<small>Target sell<\/small>/);
  });

  it('a printed estimate shows the same price as the sheet, quantity and rush included', () => {
    Object.assign(settings, { marginPct: '20', rushPct: '25' });
    el('time-h').value = '1'; el('time-m').value = '';
    filaments.push({ name: 'PLA', grams: '30', costPerKg: '20' });
    Object.assign(addons, { packagingCost: '1', shippingCost: '4', quantity: 5, rush: true });
    recalc();
    printEstimate();
    // 13 + 20% = 15.60, + 25% rush = 19.50, + 4 shipping = 23.50
    assert.equal(el('bd-total').textContent, '$23.50');
    assert.match(popup.html, /for 5 units · \$4\.70 per unit<\/span>\s*<span class="value">\$23\.50</);
    assert.match(popup.html, /Rush surcharge \(25%\)<\/td><td>\$3\.90</);

    addons.rush = false;
    recalc();
    printEstimate();
    assert.equal(el('bd-total').textContent, '$19.60');
    assert.match(popup.html, /<span class="value">\$19\.60</);
    assert.doesNotMatch(popup.html, /VAT/);

    // With VAT the stamp is the price before VAT, and what the buyer pays follows.
    settings.vatPct = '20';
    recalc();
    printEstimate();
    assert.match(popup.html, /<span class="label">Price before VAT · for 5 units<\/span>\s*<span class="value">\$19\.60</);
    assert.match(popup.html, /VAT \/ sales tax \(20%\)<\/td><td>\$3\.92</);
    assert.match(popup.html, /Price incl\. VAT · \$4\.70 per unit<\/td><td>\$23\.52</);
    assert.doesNotMatch(popup.html, /Estimated price/);
  });

  it('a printed estimate says the same about the target price as the sheet', () => {
    Object.assign(settings, { marginPct: '20', marketplacePreset: 'etsy' });
    el('time-h').value = '1'; el('time-m').value = '';
    filaments.push({ name: 'PLA', grams: '30', costPerKg: '20' });
    Object.assign(addons, { packagingCost: '1', shippingCost: '4', quantity: 5 });
    for (const [vat, target, tone] of [['', '40', 'over'], ['20', '40', 'over'], ['20', '12', 'under']]) {
      settings.vatPct = vat;
      addons.sellPrice = target;
      recalc();
      printEstimate();
      const line = el('target-delta').textContent;
      assert.match(line, /^At \$\d+\.00 for the order of 5: profit .+ per print hour, fees /);
      assert.ok(popup.html.includes(`<div class="target-cmp ${tone}"><span>${line}</span></div>`), line);
      assert.ok(el('target-compare').classList.contains(tone));
    }
  });

  it('a product saved from a rush job stores no rush and is priced without it', async () => {
    Object.assign(settings, { rushPct: '25' });
    el('print-name').value = 'Rushed';
    el('time-h').value = '1'; el('time-m').value = '';
    Object.assign(addons, { quantity: 5, rush: true });
    await saveEstimateAsProduct();
    assert.equal(stored().length, 1);
    assert.equal(stored()[0].quantity, 5);
    assert.equal('rush' in stored()[0], false);
    assert.doesNotMatch(await spec(stored()[0]), /Rush surcharge/);
  });

  it('the catalog names the quantity beside the name and the target', async () => {
    saveJobDetails(true);
    putProducts([five({ sellPrice: '40' }), five({ id: 31, name: 'Single', quantity: 1, sellPrice: '9' })]);
    await fire('print-products-catalog', 'click');
    const [hook, single] = popup.html.split('<tr>').filter(r => /<strong>(Hook|Single)</.test(r));
    assert.match(hook, /<strong>Hook<\/strong><div class="sub">5 units<\/div>/);
    assert.match(hook, />5h 0m</);
    assert.match(hook, />150\.0 g</);
    assert.match(hook, /\$40\.00<div class="sub">for 5 units<\/div>/);
    assert.match(single, />1h 0m</);
    assert.match(single, />30\.0 g</);
    assert.doesNotMatch(single, /units/);
  });

  it('every CSV figure covers the units in its quantity column', async () => {
    putProducts([five()]);
    await fire('export-products-csv', 'click');
    const [head, row] = (await blobs[0].text()).split('\n');
    const cell = Object.fromEntries(head.split(',').map((k, i) => [k, row.split(',')[i]]));
    assert.deepEqual(cell, {
      name: 'Hook', notes: '', sell_price: '0.00', printer: 'Prusa MK4', hours: '5.000',
      total_grams: '150.00', filament_cost: '3.00', filaments: 'PLA:150.0g@$20.00',
      labor_minutes: '12', packaging: '5.00', shipping: '4.00',
      bom_count: '1', bom_total: '2.50', bom_items: 'M3 screw:10@$0.25', quantity: '5',
    });
  });
});

describe('mutation-pass additions', () => {
  it('two photos are announced as "2 photos" with a count badge', () => {
    setupGrid();
    putProducts([{ id: 1, name: 'A', photos: ['data:image/png;base64,a', 'data:image/png;base64,b'] }]);
    renderProducts();
    assert.match(items[0].innerHTML, /Product photo \(2 photos\)/);
    assert.match(items[0].innerHTML, /photo-count" aria-hidden="true">2</);
  });

  it('deleting a product in cloud mode logs the activity', async () => {
    const grid = setupGrid();
    const saved = { ...fb };
    const added = [];
    fb.collection = (_db, ...p) => p.join('/');
    fb.addDoc = async (path, doc) => { added.push({ path, doc }); return {}; };
    try {
      enterCloudMode();
      putProducts([{ id: 1, name: 'Gone' }]);
      renderProducts();
      globalThis.confirm = () => true;
      await grid.click('data-del-product', 0);
      await new Promise(r => setTimeout(r, 0));
      assert.equal(added.length, 1);
      assert.equal(added[0].path, 'groups/g1/activity');
      assert.equal(added[0].doc.action, 'deleted product "Gone"');
    } finally { Object.assign(fb, saved); }
  });

  it('checkProductSize warns just above 700 KB (730 KB) and not just below (690 KB)', () => {
    assert.equal(checkProductSize({ p: 'x'.repeat(690 * 1024) }), true);
    assert.equal(toastText(), '');
    assert.equal(checkProductSize({ p: 'x'.repeat(730 * 1024) }), true);
    assert.match(toastText(), /^Product is 7\d\dKB — getting large/);
  });
});
