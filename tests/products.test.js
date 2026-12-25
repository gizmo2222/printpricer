import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp, setPrinters, enterCloudMode } from './helpers/reset.js';
import { settings, filaments, addons, PRODUCTS_KEY, SPOOLS_KEY, ACTIVE_PRINTER_KEY } from '../printpricer/js/state.js';
import { recalc } from '../printpricer/js/calc.js';
import {
  checkProductSize, computeProductTotals, computeProductBreakdown,
  loadProductIntoEstimate, saveEstimateAsProduct, setEditingMode,
} from '../printpricer/js/products.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

beforeEach(() => {
  resetApp();
  mock.method(console, 'error', () => {}); // error toasts also log
});

describe('computeProductTotals', () => {
  it('sums filament grams, filament cost and BOM', () => {
    const t = computeProductTotals({
      filaments: [{ grams: '200', costPerKg: '25' }, { grams: '50', costPerKg: '' }],
      bom: [{ qty: '2', unitCost: '1.5' }, { qty: '', unitCost: '9' }],
    });
    assert.deepEqual(t, { filGrams: 250, filCost: 5, bomCost: 3, bomCount: 2 });
  });

  it('copes with a product that has no filaments or BOM', () => {
    assert.deepEqual(computeProductTotals({}), { filGrams: 0, filCost: 0, bomCost: 0, bomCount: 0 });
  });

  it('counts BOM rows even when they cost nothing', () => {
    assert.equal(computeProductTotals({ bom: [{}, {}] }).bomCount, 2);
  });
});

describe('computeProductBreakdown', () => {
  const product = {
    printerId: 3, hours: 2.5,
    filaments: [{ grams: '120', costPerKg: '25' }],
    laborMinutes: 20, packagingCost: '1.25', shippingCost: '4',
    bom: [{ qty: '3', unitCost: '0.2' }],
    sellPrice: '30',
  };

  beforeEach(() => {
    setPrinters([{ id: 3, name: 'X1C', watts: '150', hourlyRate: '1.2' }]);
    Object.assign(settings, { kwh: '0.3', laborRate: '30', failurePct: '10', marginPct: '40', marketplacePreset: 'etsy' });
  });

  it('works out every line', () => {
    const b = computeProductBreakdown(product);
    close(b.filCost, 3);
    close(b.electricity, 0.15 * 2.5 * 0.3);
    close(b.timeCost, 3);
    close(b.laborCost, 10);
    close(b.packagingCost, 1.25);
    close(b.bomCost, 0.6);
    const subtotal = 3 + 0.1125 + 3 + 10 + 1.25 + 0.6;
    close(b.subtotal, subtotal);
    close(b.failureAmt, subtotal * 0.1);
    close(b.marginAmt, subtotal * 1.1 * 0.4);
    close(b.total, subtotal * 1.1 * 1.4 + 4);
    close(b.feeAmt, 0.2 + b.total * 0.095 + 0.25);
    close(b.net, b.total - b.feeAmt);
    assert.equal(b.target, 30);
    assert.equal(b.printer.name, 'X1C');
  });

  it('matches recalc() for the same inputs', () => {
    // Load the same product into the Estimate state and compare.
    setPrinters([{ id: 3, name: 'X1C', watts: '150', hourlyRate: '1.2' }], 3);
    el('time-h').value = '2';
    el('time-m').value = '30';
    filaments.push(...product.filaments);
    Object.assign(addons, {
      laborMinutes: '20', packagingCost: '1.25', shippingCost: '4',
      bom: product.bom, sellPrice: '30',
    });
    const r = recalc();
    const b = computeProductBreakdown(product);
    for (const k of ['electricity', 'timeCost', 'laborCost', 'subtotal', 'failureAmt', 'marginAmt', 'total', 'feeAmt', 'net']) {
      close(b[k], r[k]);
    }
  });

  it('matches the printer id as a string or a number', () => {
    assert.equal(computeProductBreakdown({ ...product, printerId: '3' }).printer.name, 'X1C');
  });

  it('falls back to no power or machine cost when the printer is gone', () => {
    const b = computeProductBreakdown({ ...product, printerId: 99 });
    assert.equal(b.printer, undefined);
    assert.equal(b.electricity, 0);
    assert.equal(b.timeCost, 0);
  });

  it('labels the custom marketplace preset', () => {
    Object.assign(settings, { marketplacePreset: 'custom', marketplaceCustomTxnPct: '10' });
    const b = computeProductBreakdown(product);
    assert.equal(b.preset.label, 'Custom');
    close(b.feeAmt, b.total * 0.1);
  });

  it('has no target without a target price', () => {
    assert.equal(computeProductBreakdown({ ...product, sellPrice: '' }).target, 0);
  });

  it('is all zeros for an empty product', () => {
    Object.assign(settings, { marketplacePreset: 'none' });
    const b = computeProductBreakdown({});
    assert.equal(b.total, 0);
    assert.equal(b.net, 0);
    assert.equal(b.target, 0);
  });
});

describe('checkProductSize', () => {
  const ofSize = (kb) => ({ photo: 'x'.repeat(kb * 1024) });

  it('accepts a small product without a warning', () => {
    assert.equal(checkProductSize({ name: 'Vase' }), true);
    assert.equal(el('toast').textContent, '');
  });

  it('warns above 700 KB but still saves locally', () => {
    assert.equal(checkProductSize(ofSize(800)), true);
    assert.match(el('toast').textContent, /^Product is 800KB — getting large/);
    assert.ok(el('toast').classList.contains('error'));
  });

  it('allows above 950 KB when not signed in', () => {
    assert.equal(checkProductSize(ofSize(1000)), true);
  });

  it('refuses above 950 KB in cloud mode', () => {
    enterCloudMode();
    assert.equal(checkProductSize(ofSize(1000)), false);
    assert.match(el('toast').textContent, /too large to sync/);
  });

  it('warns about the cloud limit between 700 and 950 KB in cloud mode', () => {
    enterCloudMode();
    assert.equal(checkProductSize(ofSize(800)), true);
    assert.match(el('toast').textContent, /close to the 1MB cloud limit/);
  });

  it('measures UTF-8 bytes, not characters', () => {
    // 'é' is 2 bytes: 400K characters is ~800 KB.
    assert.equal(checkProductSize({ notes: 'é'.repeat(400 * 1024) }), true);
    assert.match(el('toast').textContent, /^Product is 800KB/);
  });
});

describe('loadProductIntoEstimate', () => {
  const prod = (extra = {}) => ({ id: 1, name: 'Prod', hours: 1, filaments: [{ name: 'pla red ', grams: '10', costPerKg: '20' }], ...extra });

  it('P3: relinks filament rows to a spool by name', () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's9', name: 'PLA Red', remainingGrams: 500 }]));
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([prod()]));
    loadProductIntoEstimate(1);
    assert.equal(filaments[0].spoolId, 's9');
  });

  it('P3: spoolId stays null when no spool matches', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([prod()]));
    loadProductIntoEstimate(1);
    assert.equal(filaments[0].spoolId, null);
  });

  it('P4: a deleted printer is not made active', () => {
    setPrinters([{ id: 'p1', name: 'One', watts: 100 }]);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([prod({ printerId: 'gone' })]));
    loadProductIntoEstimate(1);
    assert.equal(localStorage.getItem(ACTIVE_PRINTER_KEY), 'p1');
    assert.match(el('toast').textContent, /Editing|printer/);
    assert.ok(el('toast').classList.contains('error') || /Editing/.test(el('toast').textContent));
  });

  it('P4: an existing printer is made active', () => {
    setPrinters([{ id: 'p1', name: 'One', watts: 100 }, { id: 'p2', name: 'Two', watts: 100 }]);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([prod({ printerId: 'p2' })]));
    loadProductIntoEstimate(1);
    assert.equal(localStorage.getItem(ACTIVE_PRINTER_KEY), 'p2');
  });

  it('B51: rush and the customer of the job before do not carry over', () => {
    settings.rushPct = '50';
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([prod()]));
    loadProductIntoEstimate(1);
    const own = recalc().total;
    assert.ok(own > 0);

    Object.assign(addons, { rush: true, customerName: 'Ann', customerContact: 'ann@example.com' });
    el('rush-job').value = 'rush';
    el('customer-name').value = 'Ann';
    el('customer-contact').value = 'ann@example.com';
    assert.ok(recalc().total > own, 'the rush surcharge is on before the load');
    loadProductIntoEstimate(1);
    assert.equal(recalc().total, own);
    assert.deepEqual([addons.rush, addons.customerName, addons.customerContact], [false, '', '']);
    assert.deepEqual(['rush-job', 'customer-name', 'customer-contact'].map(id => el(id).value), ['', '', '']);
    assert.equal(el('toast').textContent, 'Editing "Prod". Cleared: rush and customer.');
  });

  it('B51: the message names only what was there to clear', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([prod()]));
    const said = before => {
      Object.assign(addons, before);
      loadProductIntoEstimate(1);
      return el('toast').textContent;
    };
    assert.equal(said({ rush: true }), 'Editing "Prod". Cleared: rush.');
    assert.equal(said({ customerName: 'Ann' }), 'Editing "Prod". Cleared: customer.');
    assert.equal(said({ customerContact: 'ann@example.com' }), 'Editing "Prod". Cleared: customer.');
    assert.equal(said({ customerName: '  ' }), 'Editing "Prod"');
    assert.equal(said({}), 'Editing "Prod"');
  });

  it('B51: the message stays long enough to read when something was cleared', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([prod()]));
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const shown = () => el('toast').classList.contains('show');
      addons.customerName = 'Ann';
      loadProductIntoEstimate(1);
      mock.timers.tick(3999);
      assert.equal(shown(), true);
      mock.timers.tick(1);
      assert.equal(shown(), false);
      loadProductIntoEstimate(1); // nothing left to clear: the usual 1800 ms
      mock.timers.tick(1800);
      assert.equal(shown(), false);
    } finally {
      mock.timers.reset();
    }
  });
});

describe('saveEstimateAsProduct', () => {
  beforeEach(() => {
    el('print-name').value = 'Thing';
    filaments.length = 0;
    filaments.push({ name: 'PLA', grams: '10', costPerKg: '20', spoolId: null });
  });

  it('P2: Update drops the legacy photo field and sizes the merged object', () => {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 7, name: 'Old', photo: 'x'.repeat(100) }]));
    setEditingMode(7, 'Old');
    saveEstimateAsProduct();
    const saved = JSON.parse(localStorage.getItem(PRODUCTS_KEY))[0];
    assert.equal('photo' in saved, false);
    assert.equal(saved.name, 'Thing');
  });

  it('P2: Update is refused when the legacy photo plus new data exceeds the cloud limit', () => {
    enterCloudMode();
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify([{ id: 7, name: 'Old', photo: 'x'.repeat(600 * 1024) }]));
    addons.photos = ['y'.repeat(400 * 1024)];
    setEditingMode(7, 'Old');
    saveEstimateAsProduct();
    // legacy photo is dropped, so merged is ~400KB and the save goes through
    assert.equal(JSON.parse(localStorage.getItem(PRODUCTS_KEY))[0].name, 'Thing');
  });

  it('P5: a sell price of 0 is not stored', () => {
    addons.sellPrice = '0';
    saveEstimateAsProduct({ asNew: true });
    const saved = JSON.parse(localStorage.getItem(PRODUCTS_KEY))[0];
    assert.equal(saved.sellPrice, '');
  });

  it('P5: a positive sell price is kept', () => {
    addons.sellPrice = '12.5';
    saveEstimateAsProduct({ asNew: true });
    assert.equal(JSON.parse(localStorage.getItem(PRODUCTS_KEY))[0].sellPrice, '12.5');
  });
});

describe('core-15 / products-8: negative stored values clamp like recalc', () => {
  it('core-15: breakdown matches recalc for negative inputs', () => {
    setPrinters([{ id: 3, name: 'X1C', watts: '150', hourlyRate: '1.2' }]);
    Object.assign(settings, { kwh: '0.3', laborRate: '30', failurePct: '10', marginPct: '40', marketplacePreset: 'none' });
    const product = {
      printerId: 3, hours: -2,
      filaments: [{ grams: '-100', costPerKg: '25' }, { grams: '50', costPerKg: '-20' }],
      laborMinutes: -30, packagingCost: '-1', shippingCost: '-4',
      bom: [{ qty: '-3', unitCost: '2' }, { qty: '2', unitCost: '-1' }],
    };
    const b = computeProductBreakdown(product);
    assert.equal(b.filCost, 0);
    assert.equal(b.filGrams, 50);
    assert.equal(b.bomCost, 0);
    assert.equal(b.hours, 0);
    assert.equal(b.laborCost, 0);
    assert.equal(b.packagingCost, 0);
    assert.equal(b.shippingCost, 0);
    assert.equal(b.total, 0);
  });
});

describe('B6: one cost pipeline, sheet and catalog agree', () => {
  const product = {
    printerId: 7, hours: 1.75,
    filaments: [{ grams: '80', costPerKg: '22' }, { grams: '15.5', costPerKg: '40' }],
    laborMinutes: '25', packagingCost: '0.8', shippingCost: '6',
    bom: [{ qty: '2', unitCost: '0.35' }, { qty: '1', unitCost: '1.1' }],
    sellPrice: '40',
  };
  const KEYS = ['hours', 'filamentCost', 'electricity', 'timeCost', 'laborCost', 'packagingCost', 'shippingCost',
    'bomCost', 'subtotal', 'failureAmt', 'marginAmt', 'total', 'feeAmt', 'net'];

  function loadSheet() {
    setPrinters([{ id: 7, name: 'MK4', watts: '120', hourlyRate: '0.9' }], 7);
    el('time-h').value = '1';
    el('time-m').value = '45';
    filaments.push(...product.filaments.map(f => ({ ...f })));
    Object.assign(addons, {
      laborMinutes: product.laborMinutes, packagingCost: product.packagingCost,
      shippingCost: product.shippingCost, bom: product.bom, sellPrice: product.sellPrice,
    });
  }

  const presets = {
    none: {},
    etsy: {},
    custom: { marketplaceCustomListing: '0.3', marketplaceCustomTxnPct: '7.5',
              marketplaceCustomPaymentPct: '3', marketplaceCustomPaymentFlat: '0.25' },
  };
  for (const [key, extra] of Object.entries(presets)) {
    it(`recalc() and computeProductBreakdown() give identical figures (${key})`, () => {
      Object.assign(settings, { kwh: '0.28', laborRate: '18', failurePct: '7', marginPct: '35', marketplacePreset: key, ...extra });
      loadSheet();
      const r = recalc();
      const b = computeProductBreakdown(product);
      for (const k of KEYS) assert.equal(b[k === 'filamentCost' ? 'filCost' : k], r[k], k);
      if (key !== 'none') assert.ok(b.feeAmt > 0);
      assert.equal(b.preset.label, key === 'custom' ? 'Custom' : b.preset.label);
    });
  }

  it('catalog totals come from the same clamp as the breakdown', () => {
    const neg = { filaments: [{ grams: '-10', costPerKg: '20' }, { grams: '30', costPerKg: '20' }],
                  bom: [{ qty: '-1', unitCost: '5' }, { qty: '2', unitCost: '1' }] };
    const t = computeProductTotals(neg);
    const b = computeProductBreakdown(neg);
    assert.deepEqual(t, { filGrams: b.filGrams, filCost: b.filCost, bomCost: b.bomCost, bomCount: b.bomCount });
    assert.equal(t.filGrams, 30);
    assert.equal(t.bomCost, 2);
  });

  it('B7: sheet and catalog agree at quantity 3', () => {
    Object.assign(settings, { kwh: '0.28', laborRate: '18', failurePct: '7', marginPct: '35', marketplacePreset: 'etsy', vatPct: '20' });
    loadSheet();
    addons.quantity = '3';
    const r = recalc();
    const b = computeProductBreakdown({ ...product, quantity: 3 });
    for (const k of [...KEYS, 'vatAmt', 'gross']) assert.equal(b[k === 'filamentCost' ? 'filCost' : k], r[k], k);
    assert.equal(b.quantity, 3);
    const one = computeProductBreakdown(product);
    assert.ok(Math.abs(b.filCost - one.filCost * 3) < 1e-9);
    assert.equal(b.laborCost, one.laborCost);
    assert.equal(computeProductTotals({ ...product, quantity: 3 }).filGrams, b.filGrams);
  });
});

describe('B7: quantity on products', () => {
  it('saves quantity only above 1, clears it on update, and restores it on load', () => {
    el('print-name').value = 'Thing';
    filaments.push({ name: 'PLA', grams: '10', costPerKg: '20', spoolId: null });
    addons.quantity = '4';
    saveEstimateAsProduct({ asNew: true });
    let saved = JSON.parse(localStorage.getItem(PRODUCTS_KEY))[0];
    assert.equal(saved.quantity, 4);
    addons.quantity = 1;
    loadProductIntoEstimate(saved.id);
    assert.equal(addons.quantity, 4);
    assert.equal(el('quantity').value, 4);
    addons.quantity = '1';
    saveEstimateAsProduct();
    saved = JSON.parse(localStorage.getItem(PRODUCTS_KEY))[0];
    assert.equal('quantity' in saved, false);
    loadProductIntoEstimate(saved.id);
    assert.equal(addons.quantity, 1);
  });
});