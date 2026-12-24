import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp } from './helpers/reset.js';
import { filaments } from '../printpricer/js/state.js';
import { saveSpools } from '../printpricer/js/storage.js';
import { renderFilaments, newFilament } from '../printpricer/js/filaments.js';

const realCreate = document.createElement;
let renders;
let inputs;

function stubContainer() {
  renders = 0;
  inputs = [];
  el('filaments').querySelectorAll = sel => {
    if (sel === 'input') {
      renders++;
      inputs = [0, 1, 2].slice(0, filaments.length * 3).map(n => {
        const h = {};
        return {
          dataset: { i: String(Math.floor(n / 3)), k: ['name', 'grams', 'costPerKg'][n % 3] },
          handlers: h,
          value: '',
          addEventListener: (ev, fn) => { h[ev] = fn; },
        };
      });
      inputs = [];
      filaments.forEach((_, i) => ['name', 'grams', 'costPerKg'].forEach(k => {
        const h = {};
        inputs.push({ dataset: { i: String(i), k }, handlers: h, value: '', addEventListener: (ev, fn) => { h[ev] = fn; } });
      }));
      return inputs;
    }
    return [];
  };
}

beforeEach(() => {
  resetApp();
  stubContainer();
});
afterEach(() => { document.createElement = realCreate; });

describe('filament name input', () => {
  it('matches a saved spool without re-rendering mid-keystroke', () => {
    saveSpools([{ id: 7, name: 'PLA', costPerKg: 22, remainingGrams: 500 }]);
    filaments.push(newFilament());
    renderFilaments();
    assert.equal(renders, 1);
    const name = inputs.find(i => i.dataset.k === 'name');
    name.handlers.input({ target: { dataset: name.dataset, value: 'PLA' } });
    assert.equal(filaments[0].spoolId, 7);
    assert.equal(filaments[0].costPerKg, '22');
    assert.equal(renders, 1, 'input handler must not call renderFilaments');
  });

  it('links on change too, and does not re-render the rows', () => {
    saveSpools([{ id: 7, name: 'PLA', costPerKg: 22, remainingGrams: 500 }]);
    filaments.push(newFilament());
    renderFilaments();
    const name = inputs.find(i => i.dataset.k === 'name');
    name.handlers.change({ target: { dataset: name.dataset, value: 'PLA' } });
    assert.equal(filaments[0].spoolId, 7);
    assert.equal(renders, 1);
  });
});

describe('removeFilamentWithUndo', () => {
  it('undo does not remove a row the user filled in after the auto-added one', () => {
    const undoBtns = [];
    document.createElement = tag => {
      const e = realCreate(tag);
      if (tag === 'button') {
        e.addEventListener = (ev, fn) => { if (ev === 'click') undoBtns.push(fn); };
      }
      return e;
    };
    const only = { name: 'Red', grams: '10', costPerKg: '20', spoolId: null };
    filaments.push(only);
    renderFilaments();
    // trigger removal through the remove-button handler
    const removeBtns = [];
    el('filaments').querySelectorAll = sel => {
      if (sel === '[data-remove]') return [{ dataset: { remove: '0' }, addEventListener: (ev, fn) => removeBtns.push(fn) }];
      return [];
    };
    renderFilaments();
    removeBtns[0]({ target: { dataset: {} } });
    assert.equal(filaments.length, 1);
    const auto = filaments[0];
    assert.notEqual(auto, only);
    // the user adds and fills a further row while the toast is open
    filaments.push({ name: 'Green', grams: '7', costPerKg: '20', spoolId: null });
    undoBtns[0]({ stopPropagation() {} });
    assert.ok(filaments.includes(only), 'removed row restored');
    assert.ok(filaments.some(f => f.name === 'Green'), 'new row kept');
    assert.ok(!filaments.includes(auto), 'auto-added empty row is dropped by identity');
    assert.equal(filaments.length, 2);
  });
});
