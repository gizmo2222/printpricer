import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp } from './helpers/reset.js';
import { el } from './helpers/env.js';
import { HISTORY_KEY, SPOOLS_KEY } from '../printpricer/js/state.js';
import { forecastSpoolDays, normalizeSpoolInput, renderSpools, getEditingSpoolId, weighSpool } from '../printpricer/js/spools.js';

const DAY = 86400000;
// History entries use their creation timestamp as the id.
function setHistory(entries) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(entries));
}
const used = (daysAgo, spoolId, grams) => ({
  id: Date.now() - daysAgo * DAY,
  filaments: [{ spoolId, grams: String(grams) }],
});

beforeEach(resetApp);

describe('forecastSpoolDays', () => {
  const spool = { id: 's1', remainingGrams: 500 };

  it('returns null with no history', () => {
    assert.equal(forecastSpoolDays(spool), null);
  });

  it('returns null for an empty spool', () => {
    setHistory([used(1, 's1', 100)]);
    assert.equal(forecastSpoolDays({ id: 's1', remainingGrams: 0 }), null);
  });

  it('projects days left from the last 30 days of use', () => {
    // 100 g over 10 days = 10 g/day; 500 g left = 50 days.
    setHistory([used(10, 's1', 60), used(2, 's1', 40)]);
    assert.equal(forecastSpoolDays(spool), '· ~50d at current use');
  });

  it('measures the span from the oldest print of any spool', () => {
    // The other spool's print 20 days ago stretches the window: 100 g / 20 d = 5 g/day.
    setHistory([used(20, 'other', 10), used(5, 's1', 100)]);
    assert.equal(forecastSpoolDays(spool), '· ~100d at current use');
  });

  it('treats a span under one day as one day', () => {
    setHistory([used(0, 's1', 250)]);
    assert.equal(forecastSpoolDays(spool), '· ~2d at current use');
  });

  it('ignores prints older than 30 days', () => {
    setHistory([used(45, 's1', 1000)]);
    assert.equal(forecastSpoolDays(spool), null);
  });

  it('says it runs out today when less than half a day is left', () => {
    setHistory([used(0, 's1', 1000)]);
    assert.equal(forecastSpoolDays({ id: 's1', remainingGrams: 100 }), '· runs out today');
  });

  it('returns null for under 1 g of use or a negligible rate', () => {
    setHistory([used(1, 's1', 0.5)]);
    assert.equal(forecastSpoolDays(spool), null);
    setHistory([used(29, 's1', 2)]); // 0.07 g/day
    assert.equal(forecastSpoolDays(spool), null);
  });

  it('returns null when it would last a year or more', () => {
    setHistory([used(29, 's1', 29)]); // 1 g/day
    assert.equal(forecastSpoolDays({ id: 's1', remainingGrams: 400 }), null);
  });

  it('skips entries without filaments and non-numeric grams', () => {
    setHistory([{ id: Date.now() - 10 * DAY }, { id: Date.now() - DAY, filaments: [{ spoolId: 's1', grams: 'n/a' }, { spoolId: 's1', grams: '100' }] }]);
    assert.equal(forecastSpoolDays(spool), '· ~50d at current use');
  });

  it('does not throw on corrupt history JSON', () => {
    localStorage.setItem(HISTORY_KEY, '[{bad');
    assert.equal(forecastSpoolDays(spool), null);
  });
});

describe('normalizeSpoolInput', () => {
  it('clamps negative cost and remaining grams to 0', () => {
    const n = normalizeSpoolInput({ costPerKg: '-20', spoolGrams: '750', remainingGrams: '-5' });
    assert.deepEqual(n, { costPerKg: 0, spoolGrams: 750, remainingGrams: 0 });
  });

  it('falls back to 1000 g for a zero or negative spool weight', () => {
    assert.equal(normalizeSpoolInput({ spoolGrams: '-300' }).spoolGrams, 1000);
    assert.equal(normalizeSpoolInput({ spoolGrams: '' }).spoolGrams, 1000);
  });
});

describe('weighSpool (B50)', () => {
  const w = (scale, tare, more = {}) => weighSpool({ scale, tare, full: 1000, counted: 460, ...more });

  it('takes the empty spool off the reading and compares with the count', () => {
    assert.deepEqual(w('612', '190'), {
      left: 422, tare: 190, note: 'scale 612 g, empty 190 g', text: '422 g left, 38 g less than the count.',
    });
    assert.equal(w('700', '190').text, '510 g left, 50 g more than the count.');
    assert.equal(w('650', '190').text, '460 g left, the same as the count.');
    assert.equal(w('649.96', '190').text, '460 g left, the same as the count.');
    assert.equal(w('612.5', '190.2').left, 422.3);
    assert.equal(w('612.5', '190.2').note, 'scale 612.5 g, empty 190.2 g');
    assert.equal(w('612', '190', { counted: null }).text, '422 g left.');
  });

  it('an empty weight of 0 is a scale that was set to zero with the empty spool on it', () => {
    assert.equal(w('422', '0').left, 422);
    assert.equal(w('0', '0').left, 0);
    assert.equal(w('190', '190').left, 0);
  });

  it('is not a weighing while the scale field is blank', () => {
    for (const blank of ['', '  ', null, undefined]) {
      for (const tare of ['', '190', 'abc']) {
        const r = w(blank, tare);
        assert.equal(r.left, null);
        assert.equal(r.error, undefined);
        assert.match(r.text, /^Optional\. /);
      }
    }
  });

  it('refuses what cannot be right, with the reason', () => {
    const cases = [
      ['612', '', /what the empty spool weighs too/],
      ['612', '-5', /what the empty spool weighs too/],
      ['100', '190', /less than the empty spool weighs/],
      ['-5', '0', /less than the empty spool weighs/],
      ['abc', '190', /plain numbers/],
      ['612', 'abc', /plain numbers/],
      ['612,5', '190', /plain numbers/],
    ];
    for (const [scale, tare, why] of cases) {
      const r = w(scale, tare);
      assert.equal(r.left, null, `${scale} / ${tare}`);
      assert.equal(r.error, true);
      assert.match(r.text, why);
    }
  });

  it('warns above a full spool, but counts it', () => {
    const r = w('1230', '190');
    assert.equal(r.left, 1040);
    assert.equal(r.over, true);
    assert.equal(r.error, undefined);
    assert.equal(r.text, '1040 g left is more than a full spool holds (1000 g). Check the numbers.');
    assert.equal(w('1190', '190').over, undefined);
    assert.equal(w('1230', '190', { full: 0 }).over, undefined);
  });
});

describe('renderSpools form lifecycle', () => {
  const realCreate = document.createElement;
  let built, handlers;

  function genericStub() {
    const s = realCreate('x');
    s.querySelector = () => genericStub();
    s.querySelectorAll = () => [];
    return s;
  }
  function setup() {
    built = 0;
    handlers = {};
    document.createElement = tag => genericStub();
    const fc = el('spool-form-container');
    let child = null;
    Object.defineProperty(fc, 'firstChild', { get: () => child });
    Object.defineProperty(fc, 'innerHTML', { get: () => '', set: () => { child = null; } });
    fc.appendChild = c => { built++; child = c; };
    el('spools-grid').querySelectorAll = sel => {
      const b = { addEventListener: (ev, fn) => { handlers[sel] = fn; } };
      return sel === '[data-edit]' ? [b] : [];
    };
  }
  beforeEach(() => { resetApp(); setup(); });
  afterEach(() => {
    // a missing edited record closes the form, so module state does not leak
    localStorage.setItem(SPOOLS_KEY, '[]');
    renderSpools();
    document.createElement = realCreate;
  });

  it('does not rebuild an open edit form on a repeat render', () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 5, name: 'A', costPerKg: 20, remainingGrams: 100, spoolGrams: 1000 }]));
    renderSpools();
    handlers['[data-edit]']({ target: { dataset: { edit: '5' } } });
    assert.equal(built, 1);
    renderSpools();
    renderSpools();
    assert.equal(built, 1);
  });

  it('closes the form when the edited spool is deleted', () => {
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 5, name: 'A', costPerKg: 20, remainingGrams: 100, spoolGrams: 1000 }]));
    renderSpools();
    handlers['[data-edit]']({ target: { dataset: { edit: '5' } } });
    assert.equal(getEditingSpoolId(), 5);
    localStorage.setItem(SPOOLS_KEY, '[]');
    const before = built;
    renderSpools();
    assert.equal(getEditingSpoolId(), null);
    assert.equal(built, before);
    assert.match(el('spools-grid').innerHTML, /Empty inventory/);
  });
});
