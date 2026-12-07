// B21: maintenance reminders by print hours per printer.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp, setPrinters } from './helpers/reset.js';
import { HISTORY_KEY, PRINTERS_KEY } from '../printpricer/js/state.js';
import {
  printerPrintHours, maintStatus, maintText, markPrinterServiced,
  normalizePrinterInput, updateActivePrinterDisplay,
} from '../printpricer/js/printers.js';

const setHistory = h => localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
const stored = () => JSON.parse(localStorage.getItem(PRINTERS_KEY) || 'null');

beforeEach(resetApp);

describe('printerPrintHours', () => {
  it('sums hours times quantity for the printer id only', () => {
    const h = [
      { id: 1, printerId: 7, hours: 2 },
      { id: 2, printerId: '7', hours: 1.5, quantity: 4 },
      { id: 3, printerId: 8, hours: 100 },
      { id: 4, hours: 50 },
      { id: 5, printerId: 7, hours: 'junk' },
      { id: 6, printerId: 7, hours: -3 },
    ];
    assert.equal(printerPrintHours(7, h), 8);
    assert.equal(printerPrintHours(8, h), 100);
    assert.equal(printerPrintHours(9, h), 0);
  });

  it('is 0 for a blank id and reads the stored archive by default', () => {
    setHistory([{ id: 1, printerId: 3, hours: 5 }]);
    assert.equal(printerPrintHours(3), 5);
    assert.equal(printerPrintHours(null), 0);
    assert.equal(printerPrintHours(''), 0);
  });
});

describe('maintStatus and maintText', () => {
  it('is null without a positive interval', () => {
    assert.equal(maintStatus({ id: 1 }, 10), null);
    assert.equal(maintStatus({ id: 1, maintIntervalHours: '' }, 10), null);
    assert.equal(maintStatus({ id: 1, maintIntervalHours: '0' }, 10), null);
    assert.equal(maintText(null), '');
  });

  it('counts hours since the last service and what is left', () => {
    const m = maintStatus({ id: 1, maintIntervalHours: '200', maintLastHours: '50' }, 120);
    assert.deepEqual(m, { interval: 200, since: 70, left: 130, due: false });
    assert.equal(maintText(m), 'Service in 130h 0m');
  });

  it('is due at or past the interval', () => {
    assert.equal(maintStatus({ maintIntervalHours: 100, maintLastHours: 0 }, 100).due, true);
    const m = maintStatus({ maintIntervalHours: 100 }, 130.5);
    assert.equal(m.due, true);
    assert.equal(m.left, -30.5);
    assert.equal(maintText(m), 'Service due · 130h 30m since last');
  });

  it('never goes below zero when archive entries were deleted', () => {
    const m = maintStatus({ maintIntervalHours: 100, maintLastHours: 500 }, 20);
    assert.equal(m.since, 0);
    assert.equal(m.left, 100);
  });
});

describe('markPrinterServiced', () => {
  it('stores the current archive total as maintLastHours', () => {
    setPrinters([{ id: 1, name: 'A', maintIntervalHours: '100', maintLastHours: '0' }, { id: 2, name: 'B' }]);
    setHistory([{ id: 1, printerId: 1, hours: 1.234, quantity: 3 }]);
    assert.equal(markPrinterServiced(1), true);
    assert.equal(stored()[0].maintLastHours, '3.7');
    assert.equal(stored()[1].maintLastHours, undefined);
    assert.equal(maintStatus(stored()[0]).due, false);
  });

  it('returns false for an unknown printer', () => {
    setPrinters([{ id: 1, name: 'A' }]);
    assert.equal(markPrinterServiced(9), false);
  });
});

describe('normalizePrinterInput maintenance fields', () => {
  it('clamps them when given and leaves them out when not', () => {
    assert.deepEqual(
      normalizePrinterInput({ name: 'x', maintIntervalHours: '-5', maintLastHours: '' }),
      { name: 'x', watts: '', hourlyRate: '', gramsPerHour: '', swapPct: '', maintIntervalHours: '0', maintLastHours: '' });
    assert.equal('maintIntervalHours' in normalizePrinterInput({ name: 'x' }), false);
  });
});

describe('active printer line', () => {
  it('says service due and turns rust when the active printer is due', () => {
    setPrinters([{ id: 1, name: 'Mk4', watts: '120', maintIntervalHours: '10', maintLastHours: '0' }]);
    setHistory([{ id: 1, printerId: 1, hours: 12 }]);
    updateActivePrinterDisplay();
    assert.equal(el('active-printer-meta').textContent, '120 W · service due');
    assert.ok(el('active-printer-meta').classList.contains('is-due'));
  });

  it('says nothing while service is not due', () => {
    setPrinters([{ id: 1, name: 'Mk4', watts: '120', maintIntervalHours: '10', maintLastHours: '0' }]);
    setHistory([{ id: 1, printerId: 1, hours: 2 }]);
    updateActivePrinterDisplay();
    assert.equal(el('active-printer-meta').textContent, '120 W');
    assert.ok(!el('active-printer-meta').classList.contains('is-due'));
  });
});
