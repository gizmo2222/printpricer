// B14: price rounding and rush surcharge. B15: hourly overhead.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, resetElListeners } from './helpers/env.js';
import { resetApp, setPrinters } from './helpers/reset.js';
import { settings, filaments, addons } from '../printpricer/js/state.js';
import { recalc, computeCost, roundPrice, loadSettingsToForm, quantityBreaks, overheadPerHour } from '../printpricer/js/calc.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
// $10.00 of filament, nothing else: total 10 before markups.
const base = { filaments: [{ grams: 500, costPerKg: 20 }] };

beforeEach(() => { resetApp(); resetElListeners(); });

describe('roundPrice', () => {
  it('rounds up to the next whole unit, leaving whole prices alone', () => {
    assert.equal(roundPrice(12.01, 'whole'), 13);
    assert.equal(roundPrice(12, 'whole'), 12);
    assert.equal(roundPrice(12.0000000001, 'whole'), 12);
  });
  it('rounds up to the next .99', () => {
    close(roundPrice(12.3, '99'), 12.99);
    close(roundPrice(12.99, '99'), 12.99);
    close(roundPrice(13, '99'), 13.99);
    close(roundPrice(0.2, '99'), 0.99);
  });
  it('leaves zero, negatives and unknown modes unchanged', () => {
    assert.equal(roundPrice(0, 'whole'), 0);
    assert.equal(roundPrice(-3.2, '99'), -3.2);
    assert.equal(roundPrice(4.2, ''), 4.2);
    assert.equal(roundPrice(4.2, 'nearest'), 4.2);
  });
});

describe('computeCost: rush surcharge', () => {
  it('adds rushPct of the price after margin, not of shipping, only when rush', () => {
    Object.assign(settings, { marginPct: '50', rushPct: '20' });
    const plain = computeCost({ ...base, shippingCost: 5 });
    assert.equal(plain.rushAmt, 0);
    assert.equal(plain.rushPct, 0);
    const r = computeCost({ ...base, shippingCost: 5, rush: true });
    close(r.rushAmt, 3); // 20% of 15
    close(r.total, 15 + 3 + 5);
    assert.equal(r.rushPct, 20);
  });
  it('rush with no rate set adds nothing; a negative rate counts as 0', () => {
    assert.equal(computeCost({ ...base, rush: true }).rushAmt, 0);
    settings.rushPct = '-10';
    assert.equal(computeCost({ ...base, rush: true }).rushAmt, 0);
  });
  it('profit includes the surcharge', () => {
    settings.rushPct = '10';
    const r = computeCost({ ...base, rush: true });
    close(r.profit, 1);
  });
});

describe('computeCost: rounding', () => {
  it('is off by default and for unknown settings', () => {
    const r = computeCost({ filaments: [{ grams: 515, costPerKg: 20 }] });
    assert.equal(r.roundAmt, 0);
    settings.roundTo = 'bogus';
    assert.equal(computeCost({ filaments: [{ grams: 515, costPerKg: 20 }] }).roundAmt, 0);
  });
  it('rounds the per-unit price up and the order total is qty × unit', () => {
    settings.roundTo = '99';
    const r = computeCost({ filaments: [{ grams: 515, costPerKg: 20 }], quantity: 3 }); // 10.30/unit
    close(r.unitGross, 10.99);
    close(r.gross, 32.97);
    close(r.roundAmt, 32.97 - 30.9);
    assert.equal(r.roundTo, '99');
  });
  it('rounds the price incl. VAT, so the buyer sees the clean figure', () => {
    Object.assign(settings, { roundTo: 'whole', vatPct: '20' });
    const r = computeCost(base); // 10 + 20% VAT = 12.00 already whole
    assert.ok(r.roundAmt < 1e-9);
    const s = computeCost({ filaments: [{ grams: 510, costPerKg: 20 }] }); // 10.20 -> 12.24 gross
    close(s.gross, 13);
    close(s.total, 13 / 1.2);
    close(s.vatAmt, 13 - 13 / 1.2);
  });
  it('rounds after the rush surcharge and fees use the rounded price', () => {
    Object.assign(settings, { roundTo: 'whole', rushPct: '25', marketplacePreset: 'custom', marketplaceCustomTxnPct: '10' });
    const r = computeCost({ filaments: [{ grams: 510, costPerKg: 20 }], rush: true }); // 10.2 + 2.55 = 12.75
    close(r.total, 13);
    close(r.feeAmt, 1.3);
  });
  it('a zero price is not rounded up', () => {
    settings.roundTo = 'whole';
    assert.equal(computeCost({}).total, 0);
  });
  it('quantity breaks use the rounded unit price', () => {
    settings.roundTo = '99';
    const b = quantityBreaks({ filaments: [{ grams: 515, costPerKg: 20 }] }, [1, 2]);
    close(b[0].unitGross, 10.99);
    close(b[1].unitGross, 10.99);
  });
});

describe('recalc: rush and rounding rows', () => {
  function sheet() {
    setPrinters([{ id: 'p1', name: 'P1', watts: 0 }]);
    filaments.length = 0;
    filaments.push({ name: 'PLA', grams: '510', costPerKg: '20' });
  }
  it('hides both rows when unused', () => {
    sheet();
    recalc();
    assert.ok(el('bd-rush-row').hasAttribute('hidden'));
    assert.ok(el('bd-round-row').hasAttribute('hidden'));
  });
  it('shows the rush row with its rate and the rounding row', () => {
    sheet();
    Object.assign(settings, { rushPct: '25', roundTo: 'whole' });
    addons.rush = true;
    const r = recalc();
    assert.equal(el('bd-rush-label').textContent, 'Rush surcharge (25%)');
    assert.equal(el('bd-rush').textContent, '$2.55');
    assert.ok(!el('bd-rush-row').hasAttribute('hidden'));
    assert.equal(el('bd-round').textContent, '$0.25');
    assert.ok(!el('bd-round-row').hasAttribute('hidden'));
    close(r.total, 13);
  });
});

describe('Defaults form: rush and rounding', () => {
  it('fills the inputs and the rush option label', () => {
    Object.assign(settings, { rushPct: '30', roundTo: '99' });
    loadSettingsToForm();
    assert.equal(el('s-rush').value, '30');
    assert.equal(el('s-round').value, '99');
    assert.equal(el('rush-opt').textContent, 'Rush (+30%)');
    settings.rushPct = '';
    loadSettingsToForm();
    assert.equal(el('rush-opt').textContent, 'Rush (set % in Defaults)');
  });
});

describe('B15 overhead per print hour', () => {
  it('is monthly costs over monthly print hours, 0 until both are positive', () => {
    assert.equal(overheadPerHour(), 0);
    settings.monthlyOverhead = '120';
    assert.equal(overheadPerHour(), 0);
    settings.monthlyPrintHours = '0';
    assert.equal(overheadPerHour(), 0);
    settings.monthlyPrintHours = '60';
    assert.equal(overheadPerHour(), 2);
    settings.monthlyOverhead = '-5';
    assert.equal(overheadPerHour(), 0);
  });
  it('adds rate × hours × quantity to the subtotal, under failure and margin', () => {
    Object.assign(settings, { monthlyOverhead: '120', monthlyPrintHours: '60', marginPct: '10' });
    const r = computeCost({ hours: 1.5, quantity: 2 });
    close(r.overheadRate, 2);
    close(r.overheadCost, 6);
    close(r.subtotal, 6);
    close(r.total, 6.6);
    close(r.profit, 0.6);
  });
  it('recalc shows the overhead row only when there is overhead', () => {
    el('time-h').value = '2';
    recalc();
    assert.ok(el('bd-overhead-row').hasAttribute('hidden'));
    Object.assign(settings, { monthlyOverhead: '100', monthlyPrintHours: '50' });
    const r = recalc();
    assert.equal(el('bd-overhead').textContent, '$4.00');
    assert.ok(!el('bd-overhead-row').hasAttribute('hidden'));
    close(r.overheadCost, 4);
  });
  it('the Defaults form fills both inputs and explains the rate', () => {
    loadSettingsToForm();
    assert.equal(el('overhead-rate').textContent, 'Set both to add an overhead line per print hour.');
    Object.assign(settings, { monthlyOverhead: '90', monthlyPrintHours: '30' });
    loadSettingsToForm();
    assert.equal(el('s-overhead').value, '90');
    assert.equal(el('s-overhead-hours').value, '30');
    assert.equal(el('overhead-rate').textContent, '= $3.00 per print hour');
  });
});
