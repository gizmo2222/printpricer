// B4: VAT / sales tax and the currency symbol.
import { describe, it, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp, setPrinters } from './helpers/reset.js';
import { settings, filaments, addons, HISTORY_KEY } from '../printpricer/js/state.js';
import { recalc, computeCost, breakEvenPrice, displayedTotal, loadSettingsToForm } from '../printpricer/js/calc.js';
import { fmt, toCents, cleanSymbol, setCurrencySymbol, getCurrencySymbol } from '../printpricer/js/utils.js';
import { initArchive, exportArchiveCsv } from '../printpricer/js/archive.js';
import { quotePayload, quoteBodyHtml, encodeQuote, decodeQuote } from '../printpricer/js/share.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const text = id => el(id).textContent;
const origCreate = document.createElement;

beforeEach(() => {
  resetApp();
  setCurrencySymbol('');
  mock.method(console, 'error', () => {});
});
afterEach(() => {
  document.createElement = origCreate;
  setCurrencySymbol('');
});

describe('currency symbol', () => {
  it('fmt uses the current symbol, an override, and signs in front', () => {
    assert.equal(fmt(12.5), '$12.50');
    setCurrencySymbol('€');
    assert.equal(fmt(12.5), '€12.50');
    assert.equal(fmt(-0.45), '-€0.45');
    assert.equal(fmt(3, 'kr'), 'kr3.00');
    assert.equal(fmt(3, ''), '$3.00');
  });

  it('cleanSymbol strips HTML characters, digits, spaces and signs, caps at 4', () => {
    assert.equal(cleanSymbol('<b>'), 'b');
    assert.equal(cleanSymbol('"><img'), 'img');
    assert.equal(cleanSymbol(' kr. '), 'kr');
    assert.equal(cleanSymbol('US$1'), 'US$');
    assert.equal(cleanSymbol('ABCDEFG'), 'ABCD');
    assert.equal(cleanSymbol(''), '$');
    assert.equal(cleanSymbol(null), '$');
    assert.equal(cleanSymbol('<>&'), '$');
  });

  it('recalc and loadSettingsToForm push the setting into fmt', () => {
    settings.currencySymbol = '£';
    recalc();
    assert.equal(getCurrencySymbol(), '£');
    assert.equal(text('bd-total'), '£0.00');
    settings.currencySymbol = '';
    loadSettingsToForm();
    assert.equal(getCurrencySymbol(), '$');
  });

  it('displayedTotal reads amounts behind any symbol', () => {
    el('bd-total').textContent = 'kr12.50';
    assert.equal(displayedTotal(), 12.5);
    el('bd-total').textContent = '-€3.00';
    assert.equal(displayedTotal(), -3);
  });
});

describe('VAT in computeCost', () => {
  const inputs = { hours: 0, filaments: [{ grams: 1000, costPerKg: 100 }] };

  it('adds VAT on top, leaves total before VAT, keeps VAT out of net', () => {
    settings.vatPct = '20';
    const c = computeCost(inputs);
    close(c.total, 100);
    close(c.vatAmt, 20);
    close(c.gross, 120);
    close(c.net, 100);
    close(c.profit, 0);
  });

  it('charges marketplace fees on the price incl. VAT', () => {
    settings.vatPct = '20';
    settings.marketplacePreset = 'custom';
    settings.marketplaceCustomTxnPct = '10';
    const c = computeCost(inputs);
    close(c.feeAmt, 12);
    close(c.net, 120 - 20 - 12);
  });

  it('negative or blank VAT counts as none', () => {
    settings.vatPct = '-5';
    close(computeCost(inputs).gross, 100);
    settings.vatPct = '';
    close(computeCost(inputs).vatAmt, 0);
  });

  it('break-even price leaves zero profit with VAT and fees', () => {
    settings.vatPct = '25';
    settings.marketplacePreset = 'custom';
    settings.marketplaceCustomTxnPct = '6.5';
    settings.marketplaceCustomPaymentFlat = '0.25';
    settings.marginPct = '0';
    const be = breakEvenPrice(100);
    const gross = be * 1.25;
    const fee = 0.25 + gross * 0.065;
    close(be - fee, 100, 1e-6);
  });
});

describe('VAT on the Estimate sheet', () => {
  function seed() {
    setPrinters([{ id: 'p1', name: 'P1', watts: 0 }]);
    el('print-name').value = 'Widget';
    el('time-h').value = '1';
    filaments.length = 0;
    filaments.push({ name: 'PLA', grams: '1000', costPerKg: '100' });
  }

  it('hides the VAT lines when no rate is set', () => {
    seed();
    recalc();
    assert.equal(el('bd-vat-lines').hasAttribute('hidden'), true);
    assert.equal(text('bd-total-label'), 'Estimated price');
    assert.equal(text('sticky-total-value'), '$100.00');
  });

  it('shows VAT and the price incl. VAT; the sticky bar shows the gross', () => {
    seed();
    settings.vatPct = '20';
    settings.currencySymbol = '€';
    recalc();
    assert.equal(el('bd-vat-lines').hasAttribute('hidden'), false);
    assert.equal(text('bd-total-label'), 'Price before VAT');
    assert.equal(text('bd-vat-label'), 'VAT / sales tax (20%)');
    assert.equal(text('bd-total'), '€100.00');
    assert.equal(text('bd-vat'), '€20.00');
    assert.equal(text('bd-gross'), '€120.00');
    assert.equal(text('sticky-total-value'), '€120.00');
  });

  it('the break-even price is what the buyer pays, like the target price', () => {
    seed();
    recalc();
    assert.equal(text('bd-breakeven-label'), 'Break-even price');
    const net = Number(text('bd-breakeven').slice(1));
    assert.ok(net > 0);
    settings.vatPct = '20';
    recalc();
    assert.equal(text('bd-breakeven-label'), 'Break-even price (incl. VAT)');
    assert.equal(text('bd-breakeven'), '$' + (net * 1.2).toFixed(2));
    addons.sellPrice = text('bd-breakeven').slice(1);
    recalc();
    assert.match(text('target-delta'), /: profit \$0\.00 \(/);
  });

  it('stamping stores the rate, symbol, VAT and gross on the entry; CSV carries them', async () => {
    seed();
    settings.vatPct = '20';
    settings.currencySymbol = '€';
    let save;
    el('save-quote').addEventListener = (t, fn) => { if (t === 'click') save = fn; };
    initArchive();
    await save();
    const [e] = JSON.parse(localStorage.getItem(HISTORY_KEY));
    assert.equal(e.vatPct, 20);
    assert.equal(e.currencySymbol, '€');
    close(e.breakdown.vat, 20);
    close(e.breakdown.gross, 120);

    let blob;
    const origUrl = URL.createObjectURL;
    URL.createObjectURL = b => { blob = b; return 'blob:x'; };
    try { exportArchiveCsv(); } finally { URL.createObjectURL = origUrl; }
    const [head, row] = (await blob.text()).replace(/^﻿/, '').split(/\r?\n/);
    const cols = head.split(',');
    const cells = row.split(',');
    const at = k => cells[cols.indexOf(k)];
    assert.equal(at('vat_pct'), '20.00');
    assert.equal(at('vat'), '20.00');
    assert.equal(at('total_incl_vat'), '120.00');
    assert.equal(at('currency'), '€');
  });
});

describe('VAT on the customer quote', () => {
  const entry = (extra = {}) => ({
    id: 1700000123456, name: 'Vase', date: '2026-12-01T10:00:00Z', hours: 2, grams: 50,
    filaments: [], breakdown: { total: 100, shipping: 10, vat: 20, gross: 120 },
    vatPct: 20, currencySymbol: '€', ...extra,
  });

  it('payload carries VAT, the gross total and the symbol', () => {
    const p = quotePayload(entry());
    assert.equal(p.total, 120);
    assert.equal(p.vat, 20);
    assert.equal(p.vatPct, 20);
    assert.equal(p.cur, '€');
    assert.equal(p.goods, 90);
  });

  it('entries from before B4 read as $ with no VAT', () => {
    const p = quotePayload(entry({ vatPct: undefined, currencySymbol: undefined, breakdown: { total: 50 } }));
    assert.equal(p.total, 50);
    assert.equal(p.vat, 0);
    assert.equal(p.cur, '$');
    assert.doesNotMatch(quoteBodyHtml(p), /VAT/);
  });

  it('quote body shows the VAT line and money in the entry symbol', () => {
    const html = quoteBodyHtml(quotePayload(entry()));
    assert.match(html, /VAT \/ sales tax \(20%\)<\/td><td>€20\.00/);
    assert.match(html, /Total<\/td><td>€120\.00/);
    assert.match(html, /Shipping<\/td><td>€10\.00/);
  });

  it('decodeQuote cleans a hostile symbol and clamps VAT', () => {
    const p = decodeQuote(encodeQuote({ ...quotePayload(entry()), cur: '<img>', vatPct: 900, vat: -4 }));
    assert.equal(p.cur, 'img');
    assert.equal(p.vatPct, 100);
    assert.equal(p.vat, 0);
    assert.doesNotMatch(quoteBodyHtml(p), /<img/);
  });
});

describe('B52: the lines of a quote add up to its total', () => {
  // The amounts in the totals table in cents, top to bottom; the total is last.
  const cents = html => [...html.split('<table class="totals">')[1].split('</table>')[0]
    .matchAll(/<td>(-?)\$(\d+)\.(\d\d)<\/td>/g)].map(m => Number(m[1] + m[2] + m[3]));
  const payload = (breakdown, vatPct) =>
    quotePayload({ id: 1, name: 'Vase', date: '2026-12-01T10:00:00Z', vatPct, breakdown });

  it('$17.97 with $3.00 shipping leaves $14.97 for the item', () => {
    const p = payload({ total: 17.972, shipping: 2.996 });
    assert.equal(fmt(p.goods), '$14.98');
    assert.deepEqual(cents(quoteBodyHtml(p)), [1497, 300, 1797]);
  });

  it('a link sent before the change adds up too', () => {
    const sent = { v: 1, name: 'Vase', date: 1, no: '1', filaments: [], goods: 14.976, shipping: 2.996, vatPct: 0, vat: 0, total: 17.972, cur: '$' };
    assert.deepEqual(cents(quoteBodyHtml(decodeQuote(encodeQuote(sent)))), [1497, 300, 1797]);
  });

  it('holds for priced jobs with and without tax and shipping, close to the exact amount', () => {
    for (const vatPct of [0, 8.25, 19, 20]) {
      settings.vatPct = vatPct;
      for (let i = 1; i <= 60; i++) {
        const c = computeCost({
          hours: i * 0.37, filaments: [{ grams: i * 7.3, costPerKg: 21.99 }],
          shippingCost: i % 3 ? i * 0.335 : 0, quantity: 1 + i % 4,
        });
        const p = payload({ total: c.total, shipping: c.shippingCost, vat: c.vatAmt, gross: c.gross }, vatPct);
        const lines = cents(quoteBodyHtml(p));
        const total = lines.pop();
        const at = `job ${i} at ${vatPct}%`;
        assert.equal(lines.length, 1 + (c.shippingCost > 0) + (vatPct > 0), at);
        assert.equal(total, toCents(c.gross), at);
        assert.equal(lines.reduce((a, b) => a + b), total, at);
        // Three amounts are rounded, each by half a cent at most.
        assert.ok(Math.abs(lines[0] - p.goods * 100) < 1.5 + 1e-6, at);
      }
    }
  });

  it('never shows a negative item', () => {
    // A free item: $4.002 in all, of which 3.335 shipping and 0.667 VAT.
    const p = payload({ total: 3.335, shipping: 3.335, vat: 0.667, gross: 4.002 }, 20);
    assert.deepEqual(cents(quoteBodyHtml(p)), [0, 334, 67, 400]);
    assert.equal(cents(quoteBodyHtml(decodeQuote(encodeQuote({ ...p, shipping: 99 }))))[0], 0);
  });
});
