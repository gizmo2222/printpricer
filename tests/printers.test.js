import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp, setPrinters } from './helpers/reset.js';
import { settings, PRINTERS_KEY, ACTIVE_PRINTER_KEY } from '../printpricer/js/state.js';
import { migrateLegacySinglePrinter, updateActivePrinterDisplay, normalizePrinterInput, activateIfNoneActive, renderPrinters, getEditingPrinterId } from '../printpricer/js/printers.js';
import { loadPrinters, savePrinters, loadActivePrinterId, saveActivePrinterId } from '../printpricer/js/storage.js';

const stored = () => JSON.parse(localStorage.getItem(PRINTERS_KEY) || 'null');

beforeEach(resetApp);

describe('migrateLegacySinglePrinter', () => {
  it('does nothing without legacy settings', () => {
    migrateLegacySinglePrinter();
    assert.equal(stored(), null);
    assert.equal(localStorage.getItem(ACTIVE_PRINTER_KEY), null);
  });

  it('turns the old single-printer settings into one active printer', () => {
    Object.assign(settings, { watts: '120', hourlyRate: '0.8', estGramsPerHour: '15', estSwapPct: '20', printerPreset: 'mk4' });
    migrateLegacySinglePrinter();
    const [p, ...rest] = stored();
    assert.equal(rest.length, 0);
    assert.deepEqual({ ...p, id: 0 }, {
      id: 0, name: 'My Printer', preset: 'mk4', watts: '120', hourlyRate: '0.8', gramsPerHour: '15', swapPct: '20',
    });
    assert.equal(typeof p.id, 'number');
    assert.equal(localStorage.getItem(ACTIVE_PRINTER_KEY), String(p.id));
  });

  it('migrates when only one legacy field is set, blanking the rest', () => {
    settings.watts = '90';
    migrateLegacySinglePrinter();
    const [p] = stored();
    assert.equal(p.watts, '90');
    assert.equal(p.hourlyRate, '');
    assert.equal(p.preset, '');
  });

  it('never runs once printers exist', () => {
    setPrinters([{ id: 1, name: 'Existing' }]);
    settings.watts = '120';
    migrateLegacySinglePrinter();
    assert.deepEqual(stored(), [{ id: 1, name: 'Existing' }]);
  });
});

describe('updateActivePrinterDisplay', () => {
  it('shows the active printer and its rates', () => {
    setPrinters([{ id: 1, name: 'Mk4', watts: '120', hourlyRate: '1', gramsPerHour: '15', swapPct: '' }]);
    updateActivePrinterDisplay();
    assert.equal(el('active-printer-display').textContent, 'Mk4');
    assert.equal(el('active-printer-meta').textContent, '120 W · $1.00/hr · 15 g/hr');
    assert.ok(!el('active-printer-display').classList.contains('empty'));
  });

  it('asks you to add a printer when there are none', () => {
    updateActivePrinterDisplay();
    assert.equal(el('active-printer-display').textContent, '— none selected —');
    assert.equal(el('active-printer-meta').textContent, 'Add a printer in layer 03 first.');
  });

  it('asks you to pick one when none is active', () => {
    setPrinters([{ id: 1, name: 'Mk4' }], null);
    updateActivePrinterDisplay();
    assert.equal(el('active-printer-meta').textContent, 'Pick a printer to use its rates.');
  });
});

describe('migration does not resurrect a deleted printer', () => {
  it('stays empty after the last printer is deleted', () => {
    Object.assign(settings, { watts: '120', hourlyRate: '0.8' });
    migrateLegacySinglePrinter();
    assert.equal(loadPrinters().length, 1);
    savePrinters([]);
    saveActivePrinterId(null);
    migrateLegacySinglePrinter();
    assert.deepEqual(loadPrinters(), []);
  });
});

describe('activateIfNoneActive', () => {
  it('activates the new printer when the stored active id is stale', () => {
    setPrinters([{ id: 1 }, { id: 2 }], 1);
    savePrinters([{ id: 2 }]);
    saveActivePrinterId('1');
    activateIfNoneActive({ id: 3 });
    assert.equal(loadActivePrinterId(), '3');
  });

  it('keeps a valid active printer', () => {
    setPrinters([{ id: 2 }], 2);
    activateIfNoneActive({ id: 3 });
    assert.equal(loadActivePrinterId(), '2');
  });
});

describe('normalizePrinterInput', () => {
  it('clamps negatives to 0 and keeps blanks blank', () => {
    const n = normalizePrinterInput({ name: 'x', watts: '-50', hourlyRate: '-1.5', gramsPerHour: '', swapPct: '-10' });
    assert.deepEqual(n, { name: 'x', watts: '0', hourlyRate: '0', gramsPerHour: '', swapPct: '0' });
  });
});

describe('renderPrinters form lifecycle', () => {
  const realCreate = document.createElement;
  let built, handlers;
  const P = { id: 5, name: 'A', watts: '100', hourlyRate: '1', gramsPerHour: '10', swapPct: '' };

  function genericStub() {
    const s = realCreate('x');
    s.querySelector = () => genericStub();
    s.querySelectorAll = () => [];
    return s;
  }
  beforeEach(() => {
    resetApp();
    built = 0;
    handlers = {};
    document.createElement = () => genericStub();
    const fc = el('printer-form-container');
    let child = null;
    Object.defineProperty(fc, 'firstChild', { get: () => child });
    Object.defineProperty(fc, 'innerHTML', { get: () => '', set: () => { child = null; } });
    fc.appendChild = c => { built++; child = c; };
    el('printers-grid').querySelectorAll = sel => [{ addEventListener: (ev, fn) => { handlers[sel] = fn; } }];
  });
  afterEach(() => {
    localStorage.setItem(PRINTERS_KEY, '[]');
    renderPrinters();
    document.createElement = realCreate;
  });

  it('does not rebuild an open edit form on a repeat render', () => {
    setPrinters([P]);
    renderPrinters();
    handlers['[data-edit-printer]']({ target: { dataset: { editPrinter: '5' } } });
    assert.equal(built, 1);
    renderPrinters();
    renderPrinters();
    assert.equal(built, 1);
  });

  it('closes the form when the edited printer is deleted', () => {
    setPrinters([P]);
    renderPrinters();
    handlers['[data-edit-printer]']({ target: { dataset: { editPrinter: '5' } } });
    assert.equal(getEditingPrinterId(), '5');
    localStorage.setItem(PRINTERS_KEY, '[]');
    const before = built;
    renderPrinters();
    assert.equal(getEditingPrinterId(), null);
    assert.equal(built, before);
    assert.match(el('printers-grid').innerHTML, /No printers yet/);
  });
});
