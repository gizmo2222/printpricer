import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { el } from './helpers/env.js';
import { resetApp, setPrinters } from './helpers/reset.js';
import { settings, filaments, addons, MARKETPLACE_PRESETS } from '../printpricer/js/state.js';
import { recalc, computeCost, computeFees, priceEarns, breakEvenPrice, displayedTotal, quantityBreaks, clampQuantity } from '../printpricer/js/calc.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const text = (id) => el(id).textContent;

function setTime(h, m) {
  el('time-h').value = h;
  el('time-m').value = m;
}

const ZERO = {
  hours: 0, filamentCost: 0, electricity: 0, timeCost: 0, overheadCost: 0, laborCost: 0,
  packagingCost: 0, shippingCost: 0, bomCost: 0, subtotal: 0, failureAmt: 0,
  marginAmt: 0, rushPct: 0, rushAmt: 0, roundAmt: 0, total: 0, vatPct: 0, vatAmt: 0, gross: 0, feeAmt: 0, net: 0,
};

beforeEach(resetApp);

describe('recalc: empty estimate', () => {
  it('is all zeros with nothing entered', () => {
    assert.deepEqual(recalc(), ZERO);
    assert.equal(text('bd-total'), '$0.00');
    assert.equal(text('bd-fees'), '−$0.00');
    assert.equal(el('print-link-row').style.display, 'none');
    assert.equal(el('net-after-fees').style.display, 'none');
  });

  it('treats blank and non-numeric inputs as 0', () => {
    setTime('abc', '');
    filaments.push({ name: 'x', grams: 'lots', costPerKg: '' });
    addons.laborMinutes = 'ten';
    settings.kwh = '';
    assert.deepEqual(recalc(), ZERO);
  });

  it('hides the optional rows when they are zero', () => {
    recalc();
    for (const row of ['bd-labor-row', 'bd-packaging-row', 'bd-bom-row', 'bd-shipping-row']) {
      assert.ok(el(row).hasAttribute('hidden'), row);
    }
  });
});

describe('recalc: each price input', () => {
  it('time: hours plus minutes', () => {
    setTime('2', '30');
    close(recalc().hours, 2.5);
  });

  it('filament: grams / 1000 × cost per kg, summed over rows', () => {
    filaments.push({ grams: '250', costPerKg: '20' }, { grams: '100', costPerKg: '30' });
    const r = recalc();
    close(r.filamentCost, 5 + 3);
    assert.equal(text('bd-filament'), '$8.00');
  });

  it('electricity: printer watts × hours × price per kWh', () => {
    setPrinters([{ id: 1, name: 'P', watts: '200', hourlyRate: '' }]);
    settings.kwh = '0.25';
    setTime('4', '0');
    close(recalc().electricity, 0.2 * 4 * 0.25);
    assert.equal(text('bd-power'), '$0.20');
  });

  it('machine time: printer hourly rate × hours', () => {
    setPrinters([{ id: 1, name: 'P', watts: '', hourlyRate: '1.5' }]);
    setTime('3', '0');
    close(recalc().timeCost, 4.5);
  });

  it('no active printer means no power or machine cost', () => {
    setPrinters([{ id: 1, name: 'P', watts: '200', hourlyRate: '2' }], null);
    settings.kwh = '1';
    setTime('1', '0');
    const r = recalc();
    assert.equal(r.electricity, 0);
    assert.equal(r.timeCost, 0);
  });

  it('labor: minutes / 60 × labor rate', () => {
    addons.laborMinutes = '15';
    settings.laborRate = '40';
    close(recalc().laborCost, 10);
    assert.ok(!el('bd-labor-row').hasAttribute('hidden'));
  });

  it('labor needs both minutes and a rate', () => {
    addons.laborMinutes = '15';
    assert.equal(recalc().laborCost, 0);
  });

  it('packaging and BOM add to the subtotal', () => {
    addons.packagingCost = '0.75';
    addons.bom = [{ name: 'magnet', qty: '4', unitCost: '0.10' }, { name: 'screw', qty: '', unitCost: '5' }];
    const r = recalc();
    close(r.packagingCost, 0.75);
    close(r.bomCost, 0.4);
    close(r.subtotal, 1.15);
  });

  it('failure markup applies to the subtotal, margin to subtotal + failure', () => {
    filaments.push({ grams: '1000', costPerKg: '10' }); // $10
    settings.failurePct = '10';
    settings.marginPct = '50';
    const r = recalc();
    close(r.failureAmt, 1);
    close(r.marginAmt, 5.5);
    close(r.total, 16.5);
    assert.equal(el('bd-failure-label').textContent, 'Failure markup (10%)');
    assert.equal(el('bd-margin-label').textContent, 'Markup on cost (50%)');
  });

  it('shipping is passed through after markup', () => {
    filaments.push({ grams: '1000', costPerKg: '10' });
    settings.marginPct = '100';
    addons.shippingCost = '5';
    const r = recalc();
    close(r.subtotal, 10);
    close(r.total, 25);
    assert.ok(!el('bd-shipping-row').hasAttribute('hidden'));
  });
});

describe('recalc: marketplace fees', () => {
  beforeEach(() => filaments.push({ grams: '1000', costPerKg: '100' })); // total $100

  it('none: no fees, panel hidden', () => {
    const r = recalc();
    assert.equal(r.feeAmt, 0);
    assert.equal(r.net, 100);
    assert.equal(el('net-after-fees').style.display, 'none');
  });

  for (const [key, fee] of [['etsy', 0.20 + 6.5 + 3 + 0.25], ['etsyOffsite', 0.20 + 21.5 + 3 + 0.25], ['ebay', 13.6 + 0.40], ['amazon', 15], ['shopify', 2.9 + 0.30]]) {
    it(`${key}: listing + transaction % + payment % + flat`, () => {
      settings.marketplacePreset = key;
      const r = recalc();
      close(r.feeAmt, fee);
      close(r.net, 100 - fee);
      assert.equal(el('net-after-fees').style.display, '');
      assert.match(el('bd-fees-label').textContent, /^\S.* fees$/);
      assert.doesNotMatch(el('bd-fees-label').textContent, /undefined/);
    });
  }

  it('custom: uses the custom fee settings', () => {
    Object.assign(settings, {
      marketplacePreset: 'custom', marketplaceCustomListing: '1',
      marketplaceCustomTxnPct: '5', marketplaceCustomPaymentPct: '2', marketplaceCustomPaymentFlat: '0.5',
    });
    const r = recalc();
    close(r.feeAmt, 1 + 5 + 2 + 0.5);
    assert.equal(text('bd-fees'), '−$8.50');
  });

  it('custom: labels the fee row',() => {
    settings.marketplacePreset = 'custom';
    recalc();
    assert.equal(el('bd-fees-label').textContent, 'Custom fees');
  });

  it('an unknown preset key falls back to no fees', () => {
    settings.marketplacePreset = 'craigslist';
    const r = recalc();
    assert.equal(r.feeAmt, 0);
    assert.equal(el('net-after-fees').style.display, 'none');
  });

  it('flat fees still apply to a $0 estimate', () => {
    filaments.length = 0;
    settings.marketplacePreset = 'etsy';
    const r = recalc();
    close(r.feeAmt, 0.45);
    close(r.net, -0.45);
  });
});

describe('recalc: what the target price earns (B39)', () => {
  const at = price => { addons.sellPrice = price; recalc(); return text('target-delta'); };
  const has = cls => el('target-compare').classList.contains(cls);
  const ten = () => filaments.push({ grams: '1000', costPerKg: '10' }); // $10, no markup, fees or print time
  // $2.4846 of filament and $4 shipping, one print hour, sold on Etsy: the sheet asks $7.23
  const etsyJob = () => {
    filaments.push({ grams: '124.23', costPerKg: '20' });
    addons.shippingCost = '4';
    settings.marginPct = '30';
    settings.marketplacePreset = 'etsy';
    setTime('1', '0');
  };

  it('shows the profit and its share of the price', () => {
    ten();
    assert.equal(at('12.5'), 'At $12.50: profit $2.50 (20.0% of the price)');
    assert.ok(has('over'));
    assert.ok(!has('under'));
    assert.equal(el('target-compare').style.display, '');
  });

  it('a loss gets a minus and the error colour', () => {
    ten();
    assert.equal(at('8'), 'At $8.00: profit -$2.00 (-25.0% of the price)');
    assert.ok(has('under'));
    assert.ok(!has('over'));
  });

  it('a price that just covers the cost is neither good nor bad news', () => {
    ten();
    at('8');
    assert.equal(at('10'), 'At $10.00: profit $0.00 (0.0% of the price)');
    assert.ok(!has('over'));
    assert.ok(!has('under'));
  });

  it('a loss of less than half a cent has no stray minus', () => {
    filaments.push({ grams: '1000.4', costPerKg: '10' });
    assert.equal(at('10'), 'At $10.00: profit $0.00 (0.0% of the price)');
    assert.ok(!has('under'));
  });

  it('takes the marketplace fees off: more than the sheet asks can still lose money', () => {
    etsyJob();
    assert.equal(at('7.50'), 'At $7.50: profit -$0.15 (-2.0% of the price), -$0.15 per print hour, fees $1.16');
    assert.equal(text('bd-total'), '$7.23');
    assert.ok(has('under'));
    assert.equal(at('12'), 'At $12.00: profit $3.93 (32.7% of the price), $3.93 per print hour, fees $1.59');
    assert.ok(has('over'));
  });

  it('names the order above one piece, and counts its whole print time', () => {
    filaments.push({ grams: '100', costPerKg: '20' }); // $2 a piece
    addons.quantity = '5';
    setTime('0', '30');
    assert.equal(at('12'), 'At $12.00 for the order of 5: profit $2.00 (16.7% of the price), $0.80 per print hour');
  });

  it('takes the VAT off first, and says which price the share is of', () => {
    ten();
    settings.vatPct = '20';
    assert.equal(at('18'), 'At $18.00: profit $5.00 (33.3% of the price before VAT)');
  });

  it('hides the line without a target', () => {
    ten();
    recalc();
    assert.equal(el('target-compare').style.display, 'none');
  });
});

describe('priceEarns (B39)', () => {
  it('leaves nothing at the break-even price, with VAT, fees and several pieces', () => {
    Object.assign(settings, { marketplacePreset: 'ebay', vatPct: '20', failurePct: '10', marginPct: '30' });
    const c = computeCost({ hours: 2, filaments: [{ grams: 100, costPerKg: 20 }], shippingCost: 5, quantity: 3 });
    const inputs = { cost: c.cost, quantity: 3, hours: 6, vatPct: 20 };
    close(priceEarns(c.breakEven * 1.2, inputs).profit, 0);
    close(priceEarns(c.gross, inputs).profit, c.net - c.cost);
    close(c.net, c.gross - c.vatAmt - c.feeAmt);
    close(c.profitShare, c.profit / c.total);
    close(c.profitPerHour, c.profit / 6);
  });

  it('charges the listing fee for every piece', () => {
    settings.marketplacePreset = 'etsy';
    close(priceEarns(26, { quantity: 10 }).fee, 2 + 26 * 0.095 + 0.25);
  });

  it('has no profit per hour without print time, and no share of a zero price', () => {
    const e = priceEarns(0, { cost: 5 });
    assert.equal(e.perHour, null);
    assert.equal(e.share, 0);
    assert.equal(e.profit, -5);
  });
});

describe('recalc: rounding and large values', () => {
  it('keeps full precision internally and rounds only for display', () => {
    filaments.push({ grams: '1', costPerKg: '3.333' });
    const r = recalc();
    close(r.filamentCost, 0.003333);
    assert.equal(text('bd-filament'), '$0.00');
    assert.equal(text('bd-total'), '$0.00');
    assert.equal(el('print-link-row').style.display, 'flex'); // total > 0 even if it shows $0.00
  });

  it('rows that each round down can add up to a visible total', () => {
    for (let i = 0; i < 3; i++) filaments.push({ grams: '1', costPerKg: '2' }); // $0.002 each
    addons.packagingCost = '0.004';
    const r = recalc();
    close(r.total, 0.01);
    assert.equal(text('bd-filament'), '$0.01');
    assert.equal(text('bd-total'), '$0.01');
  });

  it('handles very large inputs without overflow', () => {
    filaments.push({ grams: '1e9', costPerKg: '1e6' }); // $1e12
    settings.marginPct = '100';
    const r = recalc();
    close(r.total, 2e12, 1);
    assert.equal(text('bd-total'), '$2000000000000.00');
  });

  it('treats an overflowing input as 0, not Infinity', () => {
    filaments.push({ grams: '1e309', costPerKg: '20' });
    const r = recalc();
    assert.equal(r.filamentCost, 0);
    assert.ok(Number.isFinite(r.total));
  });

  it('shows the print link and sticky total once the total is positive', () => {
    filaments.push({ grams: '50', costPerKg: '20' });
    recalc();
    assert.equal(el('print-link-row').style.display, 'flex');
    assert.equal(text('sticky-total-value'), '$1.00');
  });
});

describe('recalc: header callouts', () => {
  it('names the active printer, escaped and upper-cased', () => {
    setPrinters([{ id: 7, name: 'Mk4 <b>', watts: '', hourlyRate: '' }]);
    recalc();
    assert.equal(el('block-detail-print').innerHTML, 'MK4 &LT;B&GT;<span class="id">A</span>');
  });

  it('summarises filament rows and print time', () => {
    filaments.push({ name: 'PLA', grams: '12.34', costPerKg: '' }, { name: '', grams: '', costPerKg: '' });
    setTime('1', '30');
    recalc();
    assert.equal(el('block-detail-filaments').innerHTML, '1 · 12.3 G<span class="id">B</span>');
    assert.equal(el('block-detail-breakdown').innerHTML, '1H30M<span class="id">E</span>');
  });
});

describe('recalc: negative inputs are clamped', () => {
  it('a negative-gram row does not cancel a positive one', () => {
    filaments.push({ name: 'a', grams: '100', costPerKg: '25' }, { name: 'b', grams: '-100', costPerKg: '25' });
    close(recalc().filamentCost, 2.5);
  });

  it('negative hours give 0 hours', () => {
    setTime('-2', '');
    assert.equal(recalc().hours, 0);
  });

  it('negative labour minutes give no labour cost', () => {
    settings.laborRate = '20';
    addons.laborMinutes = '-60';
    assert.equal(recalc().laborCost, 0);
  });
});

describe('computeCost: the shared pipeline', () => {
  const printer = { name: 'P', watts: '200', hourlyRate: '1.5' };
  const inputs = {
    hours: 3, printer,
    filaments: [{ grams: '100', costPerKg: '20' }, { grams: '50', costPerKg: '30' }],
    laborMinutes: '30', packagingCost: '2', shippingCost: '5',
    bom: [{ qty: '4', unitCost: '0.5' }],
  };

  beforeEach(() => {
    Object.assign(settings, { kwh: '0.25', laborRate: '24', failurePct: '10', marginPct: '50', marketplacePreset: 'none' });
  });

  it('works out every figure from its inputs and settings', () => {
    const c = computeCost(inputs);
    close(c.filGrams, 150);
    close(c.filCost, 2 + 1.5);
    close(c.electricity, 0.2 * 3 * 0.25);
    close(c.timeCost, 4.5);
    close(c.laborCost, 12);
    assert.equal(c.packagingCost, 2);
    assert.equal(c.shippingCost, 5);
    close(c.bomCost, 2);
    assert.equal(c.bomCount, 1);
    const subtotal = 3.5 + 0.15 + 4.5 + 12 + 2 + 2;
    close(c.subtotal, subtotal);
    close(c.failureAmt, subtotal * 0.1);
    close(c.marginAmt, subtotal * 1.1 * 0.5);
    close(c.total, subtotal * 1.1 * 1.5 + 5);
    assert.equal(c.feeAmt, 0);
    close(c.net, c.total);
    assert.deepEqual([c.hours, c.watts, c.kwh, c.hourlyRate, c.failurePct, c.marginPct], [3, 200, 0.25, 1.5, 10, 50]);
    assert.equal(c.presetKey, 'none');
  });

  it('is all zeros with no inputs at all', () => {
    const c = computeCost();
    assert.equal(c.total, 0);
    assert.equal(c.net, 0);
    assert.equal(c.bomCount, 0);
    assert.equal(c.watts, 0);
  });

  it('tolerates null filament and BOM lists', () => {
    const c = computeCost({ filaments: null, bom: null });
    assert.equal(c.filCost, 0);
    assert.equal(c.bomCount, 0);
  });

  it('clamps every user-entered magnitude at zero', () => {
    const c = computeCost({
      hours: '-2', printer,
      filaments: [{ grams: '-100', costPerKg: '25' }, { grams: '40', costPerKg: '-25' }],
      laborMinutes: '-30', packagingCost: '-1', shippingCost: '-4',
      bom: [{ qty: '-2', unitCost: '3' }],
    });
    assert.deepEqual([c.hours, c.filGrams, c.filCost, c.laborCost, c.packagingCost, c.shippingCost, c.bomCost, c.total],
      [0, 40, 0, 0, 0, 0, 0, 0]);
  });

  it('applies the marketplace fee through computeFees', () => {
    settings.marketplacePreset = 'etsy';
    const c = computeCost(inputs);
    const f = computeFees(c.total);
    close(c.feeAmt, f.fee);
    assert.equal(c.preset, f.preset);
    close(c.net, c.total - f.fee);
  });

  it('does not touch the DOM or the Estimate state', () => {
    filaments.push({ grams: '999', costPerKg: '99' });
    addons.shippingCost = '50';
    el('time-h').value = '9';
    const c = computeCost({ hours: 1 });
    assert.equal(c.filCost, 0);
    assert.equal(c.shippingCost, 0);
    assert.equal(c.hours, 1);
  });
});

describe('computeFees', () => {
  it('prices the custom preset from settings', () => {
    Object.assign(settings, {
      marketplacePreset: 'custom', marketplaceCustomListing: '1',
      marketplaceCustomTxnPct: '5', marketplaceCustomPaymentPct: '2', marketplaceCustomPaymentFlat: '0.5',
    });
    const f = computeFees(100);
    close(f.fee, 1 + 5 + 2 + 0.5);
    assert.equal(f.preset.label, 'Custom');
    assert.equal(f.presetKey, 'custom');
  });

  it('falls back to no fees for an unknown preset', () => {
    settings.marketplacePreset = 'nope';
    assert.equal(computeFees(100).fee, 0);
  });
});
describe('marketplace fees per unit and per order size (B37)', () => {
  // Ten keychains that cost $2.00 each, sold at $2.60
  const keychains = { filaments: [{ grams: '20', costPerKg: '100' }], quantity: 10 };

  it('Etsy charges the listing fee for every unit sold', () => {
    Object.assign(settings, { marketplacePreset: 'etsy', marginPct: '30' });
    const c = computeCost(keychains);
    close(c.total, 26);
    close(c.feeAmt, 10 * 0.20 + 26 * 0.095 + 0.25);
    assert.equal(c.profit.toFixed(2), '1.28');
    // one unit pays one listing fee, as before
    close(computeCost({ ...keychains, quantity: 1 }).feeAmt, 0.20 + 2.6 * 0.095 + 0.25);
  });

  it('the custom listing fee is per item, as its label says', () => {
    Object.assign(settings, { marketplacePreset: 'custom', marketplaceCustomListing: '0.5', marketplaceCustomPaymentFlat: '1' });
    close(computeFees(100, 4).fee, 4 * 0.5 + 1);
    close(computeFees(100).fee, 0.5 + 1);
  });

  it('eBay takes $0.30 up to $10.00 and $0.40 above it', () => {
    settings.marketplacePreset = 'ebay';
    close(computeFees(25).fee, 25 * 0.136 + 0.40);
    close(computeFees(10).fee, 10 * 0.136 + 0.30);
    close(computeFees(10.01).fee, 10.01 * 0.136 + 0.40);
    // shown as $10.00, so charged as $10.00
    close(computeFees(10.000000001).fee, 1.36 + 0.30, 1e-6);
  });

  it('eBay counts the whole order, not each unit', () => {
    Object.assign(settings, { marketplacePreset: 'ebay', marginPct: '30' });
    close(computeCost(keychains).feeAmt, 26 * 0.136 + 0.40);
  });

  for (const vat of ['', '20']) {
    it(`break-even leaves nothing after the fees, on both sides of eBay's $10${vat ? ', with VAT' : ''}`, () => {
      Object.assign(settings, { marketplacePreset: 'ebay', vatPct: vat });
      const k = vat ? 1.2 : 1;
      const flats = new Set();
      for (let cost = 1; cost <= 20; cost += 0.01) {
        const be = breakEvenPrice(cost);
        const fee = computeFees(be * k).fee;
        close(be - fee, cost, 1e-9);
        flats.add((fee - be * k * 0.136).toFixed(2));
      }
      assert.deepEqual([...flats], ['0.30', '0.40']);
    });
  }

  it('break-even carries one listing fee for every unit', () => {
    settings.marketplacePreset = 'etsy';
    const c = computeCost(keychains);
    close(c.cost, 20);
    close(c.breakEven, (20 + 10 * 0.20 + 0.25) / (1 - 0.095));
    close(c.breakEven - computeFees(c.breakEven, 10).fee, 20, 1e-9);
  });

  it('the options and the note on the page carry the same rates as the presets', () => {
    const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
    const option = k => html.match(new RegExp(`<option value="${k}">([^<]*)</option>`))[1];
    const p = MARKETPLACE_PRESETS;
    assert.ok(option('etsy').includes(`$${p.etsy.listingFee.toFixed(2)} list per unit + ${p.etsy.txnPct}% txn + ${p.etsy.paymentPct}% + $${p.etsy.paymentFlat.toFixed(2)}`));
    assert.ok(option('etsyOffsite').includes(`${p.etsyOffsite.txnPct - p.etsy.txnPct}% on top`));
    assert.ok(option('ebay').includes(`${p.ebay.txnPct}% + $${p.ebay.paymentFlat.toFixed(2)}, or $${p.ebay.lowFlat.toFixed(2)} up to $${p.ebay.lowUpTo}`));
    assert.ok(option('amazon').includes(`${p.amazon.txnPct}%`));
    assert.ok(option('shopify').includes(`${p.shopify.paymentPct}% + $${p.shopify.paymentFlat.toFixed(2)}`));
    assert.match(html, /US rates, checked December 2026\./);
  });
});

describe('recalc: profit per print hour and break-even (B11)', () => {
  it('hides the block when there is no price', () => {
    recalc();
    assert.ok(el('bd-profit').hasAttribute('hidden'));
  });

  it('profit is margin minus fees; break-even solves price - fees = cost', () => {
    filaments.push({ grams: '1000', costPerKg: '100' }); // subtotal 100
    settings.failurePct = 10;   // cost 110
    settings.marginPct = 50;    // total 165
    settings.marketplacePreset = 'etsy';
    setTime('2', '0');
    const c = computeCost({ hours: 2, filaments });
    close(c.cost, 110);
    close(c.profit, c.net - 110);
    close(c.profitPerHour, c.profit / 2);
    // Etsy: 0.20 + 0.25 fixed, 9.5% of price
    close(c.breakEven, (110 + 0.45) / (1 - 0.095));
    const fee = computeFees(c.breakEven).fee;
    close(c.breakEven - fee, 110, 1e-9);
    recalc();
    assert.ok(!el('bd-profit').hasAttribute('hidden'));
    assert.ok(!el('bd-profit-hour-row').hasAttribute('hidden'));
    assert.match(text('bd-profit-hour'), /^\$\d+\.\d\d\/h$/);
    assert.equal(text('bd-breakeven'), '$' + c.breakEven.toFixed(2));
  });

  it('opens with the profit and its share of the price (B39)', () => {
    filaments.push({ grams: '1000', costPerKg: '100' });
    settings.marginPct = '30'; // 30% on cost is 23.1% of the price
    recalc();
    assert.equal(text('bd-profit-label'), 'Profit (23.1% of the price)');
    assert.equal(text('bd-profit-amt'), '$30.00');
    assert.ok(!el('bd-profit-amt').classList.contains('loss'));

    settings.marketplacePreset = 'custom';
    settings.marketplaceCustomTxnPct = '40'; // $52 of fees on $130
    setTime('2', '0');
    recalc();
    assert.equal(text('bd-profit-label'), 'Profit (-16.9% of the price)');
    assert.equal(text('bd-profit-amt'), '-$22.00');
    assert.equal(text('bd-profit-hour'), '-$11.00/h');
    assert.ok(el('bd-profit-amt').classList.contains('loss'));
    assert.ok(el('bd-profit-hour').classList.contains('loss'));
  });

  it('calls the markup a markup everywhere on the page (B39)', () => {
    const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
    assert.doesNotMatch(html, /profit margin|failure markup and margin|margin %|after margin/i);
    assert.match(html, /<label for="s-margin">Markup on cost<\/label>/);
    assert.match(html, /30% on cost is 23% of the price, before fees\./);
  });

  it('no fees: break-even is the cost; shipping counts as cost', () => {
    const c = computeCost({ hours: 4, filaments: [{ grams: 1000, costPerKg: 20 }], shippingCost: 5 });
    close(c.breakEven, 25);
    close(c.profit, 0); // margin 0 by default after resetApp
  });

  it('hides profit per hour without print time', () => {
    filaments.push({ grams: '1000', costPerKg: '100' });
    recalc();
    assert.ok(el('bd-profit-hour-row').hasAttribute('hidden'));
    assert.equal(text('bd-profit-hour'), '—');
  });

  it('shows a dash when percentage fees reach 100%', () => {
    settings.marketplacePreset = 'custom';
    settings.marketplaceCustomTxnPct = 100;
    filaments.push({ grams: '1000', costPerKg: '100' });
    recalc();
    assert.equal(text('bd-breakeven'), '—');
    assert.equal(breakEvenPrice(10), Infinity);
  });
});

describe('displayedTotal (B31)', () => {
  it('reads #bd-total as a number, 0 when blank or unreadable', () => {
    el('bd-total').textContent = '$1,234.50';
    assert.equal(displayedTotal(), 1234.5);
    el('bd-total').textContent = '';
    assert.equal(displayedTotal(), 0);
    el('bd-total').textContent = '—';
    assert.equal(displayedTotal(), 0);
  });
});

describe('quantity pricing (B7)', () => {
  const printer = { name: 'P', watts: '200', hourlyRate: '1.5' };
  const inputs = {
    hours: 3, printer,
    filaments: [{ grams: '100', costPerKg: '20' }, { grams: '50', costPerKg: '30' }],
    laborMinutes: '30', packagingCost: '2', shippingCost: '5',
    bom: [{ qty: '4', unitCost: '0.5' }],
  };

  beforeEach(() => {
    Object.assign(settings, { kwh: '0.25', laborRate: '24', failurePct: '10', marginPct: '50', marketplacePreset: 'none', vatPct: '20' });
  });

  it('clamps the quantity to a whole number of at least 1', () => {
    assert.deepEqual([undefined, '', 'x', 0, -3, 0.5, '2.9', 7].map(clampQuantity), [1, 1, 1, 1, 1, 1, 2, 7]);
  });

  it('gives identical figures at quantity 1 and with no quantity', () => {
    const a = computeCost(inputs);
    const b = computeCost({ ...inputs, quantity: 1 });
    assert.deepEqual(a, b);
    assert.equal(a.quantity, 1);
    close(a.unitPrice, a.total);
    close(a.unitGross, a.gross);
  });

  it('multiplies per-unit costs and counts labour and shipping once', () => {
    const one = computeCost(inputs);
    const c = computeCost({ ...inputs, quantity: 4 });
    assert.equal(c.quantity, 4);
    close(c.filGrams, 600);
    close(c.filCost, one.filCost * 4);
    close(c.electricity, one.electricity * 4);
    close(c.timeCost, one.timeCost * 4);
    close(c.packagingCost, 8);
    close(c.bomCost, 8);
    close(c.laborCost, 12);
    assert.equal(c.shippingCost, 5);
    assert.equal(c.hours, 3);
    const subtotal = (3.5 + 0.15 + 4.5 + 2 + 2) * 4 + 12;
    close(c.subtotal, subtotal);
    close(c.total, subtotal * 1.1 * 1.5 + 5);
    close(c.gross, c.total * 1.2);
    close(c.unitPrice, c.total / 4);
    close(c.unitGross, c.gross / 4);
    close(c.profitPerHour, c.profit / 12);
    assert.ok(c.unitGross < one.unitGross, 'setup costs spread over more units');
  });

  it('builds the 1/5/10/25 break table from computeCost', () => {
    const breaks = quantityBreaks(inputs);
    assert.deepEqual(breaks.map(b => b.qty), [1, 5, 10, 25]);
    for (const b of breaks) {
      const c = computeCost({ ...inputs, quantity: b.qty });
      close(b.gross, c.gross);
      close(b.unitGross, c.gross / b.qty);
    }
    assert.ok(breaks[3].unitGross < breaks[0].unitGross);
    assert.deepEqual(quantityBreaks(inputs, [2]).map(b => b.qty), [2]);
  });

  it('recalc prices addons.quantity and shows the per-unit row only above 1', () => {
    setPrinters([{ id: 'p1', name: 'P', watts: '200', hourlyRate: '1.5' }]);
    setTime('3', '0');
    filaments.push({ grams: '100', costPerKg: '20' });
    recalc();
    assert.equal(el('bd-unit-row').hasAttribute('hidden'), true);
    const single = displayedTotal();
    addons.quantity = '3';
    recalc();
    assert.equal(el('bd-unit-row').hasAttribute('hidden'), false);
    assert.equal(text('bd-unit-label'), 'Per unit (×3, incl. VAT)');
    const c = computeCost({ hours: 3, printer, filaments: [{ grams: '100', costPerKg: '20' }], quantity: 3 });
    assert.equal(text('bd-unit'), '$' + (c.gross / 3).toFixed(2));
    close(displayedTotal(), +c.total.toFixed(2), 0.006);
    assert.ok(displayedTotal() > single);
    settings.vatPct = '0';
    recalc();
    assert.equal(text('bd-unit-label'), 'Per unit (×3)');
  });
});
