import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, resetElListeners } from './helpers/env.js';
import { resetApp } from './helpers/reset.js';
import { filaments, settings, addons, SPOOLS_KEY } from '../printpricer/js/state.js';
import { renderFilaments, setFilaments, initFilamentsUI, spoolShortfalls } from '../printpricer/js/filaments.js';
import { recalc } from '../printpricer/js/calc.js';
import { setCurrencySymbol } from '../printpricer/js/utils.js';

const realCreate = document.createElement;
const tick = () => new Promise(r => setTimeout(r, 5));

let made;      // every element created via document.createElement, in order
let pickerEls; // children appended to #picker-list
let wired;     // fake controls handed to renderFilaments' querySelectorAll

const SPOOLS = [
  { id: 's1', name: 'Red PLA', material: 'PLA', costPerKg: 22.5, remainingGrams: 800, color: '#ff0000' },
  { id: 's2', name: 'Nearly Empty', material: 'PETG', costPerKg: 30, remainingGrams: 20 },
  { id: 's3', name: 'Edge <b>', costPerKg: 18, remainingGrams: 50, color: '#00f' },
];

function fakeCtl(attrs) {
  const handlers = {};
  return { dataset: { ...attrs }, handlers, value: '', addEventListener: (ev, fn) => { handlers[ev] = fn; } };
}

// Make #filaments.querySelectorAll hand back controls for the current rows.
function wireContainer() {
  wired = { inputs: [], picks: [], removes: [] };
  el('filaments').querySelectorAll = sel => {
    if (sel === 'input') {
      wired.inputs = [];
      filaments.forEach((_, i) => ['name', 'grams', 'costPerKg'].forEach(k =>
        wired.inputs.push(fakeCtl({ i: String(i), k }))));
      return wired.inputs;
    }
    if (sel === '[data-pick]') {
      wired.picks = filaments.map((_, i) => fakeCtl({ pick: String(i) }));
      return wired.picks;
    }
    if (sel === '[data-remove]') {
      wired.removes = filaments.map((_, i) => fakeCtl({ remove: String(i) }));
      return wired.removes;
    }
    return [];
  };
}

// A row on the page as the in-place update sees it: its parts, kept by the selector asked for.
function liveRow() {
  const parts = {};
  const on = new Set();
  const row = {
    parts,
    classList: {
      add: c => on.add(c), remove: c => on.delete(c), contains: c => on.has(c),
      toggle: (c, yes) => (yes ? on.add(c) : on.delete(c)),
    },
    querySelector: sel => (parts[sel] ??= {
      innerHTML: '', value: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; },
    }),
  };
  return row;
}
const typed = (ctl, value, rowEl) => ({
  target: { dataset: ctl.dataset, value, closest: s => (s === '.filament-row' ? rowEl : null) },
});

function seedSpools(list = SPOOLS) { localStorage.setItem(SPOOLS_KEY, JSON.stringify(list)); }
const rows = () => made.filter(e => e.className === 'filament-row');
const row = (n = 0) => rows()[n];
const lastRow = () => rows().at(-1);

beforeEach(() => {
  resetApp();
  resetElListeners();
  made = [];
  pickerEls = [];
  document.createElement = tag => {
    const e = realCreate(tag);
    e.tag = tag;
    e.className = '';
    const kids = {};
    e.querySelector = sel => (kids[sel] ??= { textContent: '' });
    e.kids = kids;
    const handlers = [];
    e.clickHandlers = handlers;
    e.addEventListener = (ev, fn) => { if (ev === 'click') handlers.push(fn); };
    made.push(e);
    return e;
  };
  el('picker-list').appendChild = c => pickerEls.push(c);
  wireContainer();
  filaments.push({ name: '', grams: '', costPerKg: '', spoolId: null });
});
afterEach(() => { document.createElement = realCreate; });

describe('spool shortage warning (B9)', () => {
  it('warns on one row whose grams exceed the spool stock', () => {
    seedSpools();
    filaments[0] = { name: 'Nearly Empty', grams: '120', costPerKg: '30', spoolId: 's2' };
    renderFilaments();
    assert.match(row().innerHTML, /data-short-i="0">Only 20 g left on this spool</);
    assert.ok(row().classList.contains('is-short'));
  });

  it('sums two rows on one spool', () => {
    seedSpools();
    filaments[0] = { name: 'Red PLA', grams: '500', costPerKg: '22.5', spoolId: 's1' };
    filaments.push({ name: 'Red PLA', grams: '400', costPerKg: '22.5', spoolId: 's1' });
    renderFilaments();
    assert.match(row(0).innerHTML, /Only 800 g left/);
    assert.match(row(1).innerHTML, /Only 800 g left/);
    assert.ok(row(0).classList.contains('is-short') && row(1).classList.contains('is-short'));
  });

  it('shows no warning within stock, at exact stock, or when unlinked', () => {
    seedSpools();
    filaments[0] = { name: 'Red PLA', grams: '800', costPerKg: '22.5', spoolId: 's1' };
    filaments.push({ name: 'x', grams: '9999', costPerKg: '1', spoolId: null });
    renderFilaments();
    assert.ok(!row(0).innerHTML.includes('Only'));
    assert.ok(!row(0).classList.contains('is-short'));
    assert.ok(!row(1).innerHTML.includes('spool-short-tag'));
    assert.deepEqual(spoolShortfalls(), []);
  });

  it('B7: counts grams for every unit in the order', () => {
    seedSpools();
    filaments[0] = { name: 'Red PLA', grams: '500', costPerKg: '22.5', spoolId: 's1' };
    assert.deepEqual(spoolShortfalls(), []);
    addons.quantity = 2;
    const [s] = spoolShortfalls();
    assert.equal(s.need, 1000);
    assert.equal(s.short, 200);
    addons.quantity = 1;
  });

  it('re-checks in place when grams change, without re-rendering', () => {
    seedSpools();
    filaments[0] = { name: 'Red PLA', grams: '10', costPerKg: '22.5', spoolId: 's1' };
    renderFilaments();
    const tag = { dataset: { shortI: '0' }, textContent: '', closest: () => rowEl };
    const flags = {};
    const rowEl = { classList: { toggle: (c, on) => { flags[c] = on; } } };
    const base = el('filaments').querySelectorAll;
    el('filaments').querySelectorAll = sel => (sel === '[data-short-i]' ? [tag] : base(sel));
    const made0 = made.length;
    filaments[0].grams = '900';
    wired.inputs.find(i => i.dataset.k === 'grams').handlers.input({ target: { dataset: { i: '0', k: 'grams' }, value: '900' } });
    assert.equal(tag.textContent, 'Only 800 g left on this spool');
    assert.equal(flags['is-short'], true);
    assert.equal(made.length, made0);
  });
});

describe('renderFilaments markup', () => {
  it('shows swatch and linked tag for a linked spool, escaping the name', () => {
    seedSpools();
    filaments[0] = { name: 'Edge <b>', grams: '10', costPerKg: '18', spoolId: 's3' };
    renderFilaments();
    const html = row().innerHTML;
    assert.match(html, /class="filament-swatch" style="background:#00f"/);
    assert.match(html, /linked: Edge &lt;b&gt;/);
    assert.ok(!html.includes('<b>'));
  });

  it('omits swatch when the linked spool has no color, and tag when unlinked', () => {
    seedSpools();
    filaments[0] = { name: 'Nearly Empty', grams: '1', costPerKg: '30', spoolId: 's2' };
    renderFilaments();
    assert.ok(!row().innerHTML.includes('filament-swatch'));
    assert.match(row().innerHTML, /linked: Nearly Empty/);
    filaments[0].spoolId = 'gone';
    renderFilaments();
    assert.ok(!lastRow().innerHTML.includes('spool-link-tag'));
  });

  it('labels only the first row and hides remove when there is one row', () => {
    renderFilaments();
    assert.match(row().innerHTML, /<label>Type \/ color<\/label>/);
    assert.match(row().innerHTML, /style="visibility:hidden"/);
    filaments.push({ name: 'B', grams: '2', costPerKg: '9', spoolId: null });
    made.length = 0;
    renderFilaments();
    assert.match(row(0).innerHTML, /<label>Grams<\/label>/);
    assert.ok(!row(1).innerHTML.includes('<label>'));
    assert.ok(!row(0).innerHTML.includes('visibility:hidden'));
    assert.match(row(1).innerHTML, /data-remove="1"/);
    assert.match(row(1).innerHTML, /value="B"/);
  });

  it('does not show the default cost in grey in a field emptied by hand, which counts as 0', () => {
    settings.filamentCost = 31;
    setFilaments([{ name: 'A', grams: '100', costPerKg: '', spoolId: null }]);
    renderFilaments();
    assert.match(row().innerHTML, /placeholder="e\.g\. 25" value="" data-i="0" data-k="costPerKg"/);
    assert.equal(recalc().filamentCost, 0);
  });

  it('names the chosen currency above the cost column', t => {
    setCurrencySymbol('€');
    t.after(() => setCurrencySymbol(''));
    renderFilaments();
    assert.match(row().innerHTML, /<label><span class="cur">€<\/span>\/kg<\/label>/);
    assert.match(row().innerHTML, /aria-label="Filament 1 cost per kg"/);
    assert.doesNotMatch(row().innerHTML, /\$/);
  });

  it('fills the datalist with one option per spool', () => {
    seedSpools();
    renderFilaments();
    const html = el('spool-list').innerHTML;
    assert.equal((html.match(/<option /g) || []).length, 3);
    assert.match(html, /<option value="Red PLA">PLA · \$22\.50\/kg · 800g left<\/option>/);
    assert.match(html, /value="Edge &lt;b&gt;"/);
  });
});

describe('name input handler', () => {
  it('clears spoolId when the typed name matches no spool', () => {
    seedSpools();
    filaments[0].spoolId = 's1';
    renderFilaments();
    const name = wired.inputs[0];
    name.handlers.input({ target: { dataset: name.dataset, value: 'Mystery' } });
    assert.equal(filaments[0].name, 'Mystery');
    assert.equal(filaments[0].spoolId, null);
  });

  it('matches case-insensitively, copies cost and updates the cost input in place', () => {
    seedSpools();
    renderFilaments();
    const live = liveRow();
    const name = wired.inputs[0];
    name.handlers.input(typed(name, ' red pla ', live));
    assert.equal(filaments[0].spoolId, 's1');
    assert.equal(filaments[0].costPerKg, '22.5');
    assert.equal(live.parts['[data-k="costPerKg"]'].value, '22.5');
  });

  it('grams input only writes the model and leaves spoolId alone', () => {
    seedSpools();
    filaments[0].spoolId = 's1';
    renderFilaments();
    const g = wired.inputs[1];
    g.handlers.input({ target: { dataset: g.dataset, value: '42' } });
    assert.equal(filaments[0].grams, '42');
    assert.equal(filaments[0].spoolId, 's1');
  });

  it('change on an unmatched name keeps the row data', () => {
    seedSpools();
    filaments[0] = { name: 'x', grams: '5', costPerKg: '7', spoolId: null };
    renderFilaments();
    const name = wired.inputs[0];
    name.handlers.change({ target: { dataset: name.dataset, value: 'nothing' } });
    assert.equal(filaments[0].name, 'nothing');
    assert.equal(filaments[0].costPerKg, '7');
    assert.equal(filaments[0].spoolId, null);
  });

  // A rebuild took the focus from the next field and swallowed the click that left this one.
  it('typing a name and leaving its field never rebuild the rows', () => {
    seedSpools();
    filaments.push({ name: 'B', grams: '2', costPerKg: '2', spoolId: null });
    renderFilaments();
    const before = rows().length;
    const name = wired.inputs[0];
    for (const value of ['gre', 'grey', 'Red PLA']) {
      name.handlers.input(typed(name, value, liveRow()));
      name.handlers.change(typed(name, value, liveRow()));
    }
    assert.equal(rows().length, before);
    assert.equal(wired.inputs[0], name, 'the same field is still there');
    assert.equal(filaments[0].name, 'Red PLA');
    assert.equal(filaments[0].spoolId, 's1');
  });

  for (const event of ['input', 'change']) {
    it(`${event}: the swatch, link tag, cost and x label follow the name where they stand`, () => {
      seedSpools();
      renderFilaments();
      const name = wired.inputs[0];
      const live = liveRow();
      name.handlers[event](typed(name, 'edge <b>', live));
      assert.match(live.parts['.filament-chip'].innerHTML, /class="filament-swatch" style="background:#00f"/);
      assert.match(live.parts['.filament-tags'].innerHTML, /spool-link-tag">linked: Edge &lt;b&gt;</);
      assert.equal(live.parts['[data-k="costPerKg"]'].value, '18');
      assert.equal(live.parts['[data-remove]'].attrs['aria-label'], 'Remove filament 1 (edge <b>)');

      name.handlers[event](typed(name, 'edge', live));
      assert.equal(live.parts['.filament-chip'].innerHTML, '');
      assert.equal(live.parts['.filament-tags'].innerHTML, '');
      assert.equal(live.parts['[data-k="costPerKg"]'].value, '18', 'the cost stays when the link goes');
      assert.equal(live.parts['[data-remove]'].attrs['aria-label'], 'Remove filament 1 (edge)');
    });
  }

  it('a name that links or unlinks a spool rechecks the shortage of every row', () => {
    seedSpools(); // Nearly Empty has 20 g left
    filaments[0] = { name: '', grams: '15', costPerKg: '', spoolId: null };
    filaments.push({ name: 'Nearly Empty', grams: '15', costPerKg: '30', spoolId: 's2' });
    renderFilaments();
    const live = [liveRow(), liveRow()];
    const tags = live.map((r, i) => ({ dataset: { shortI: String(i) }, textContent: '', closest: () => r }));
    const plain = el('filaments').querySelectorAll;
    el('filaments').querySelectorAll = sel => (sel === '[data-short-i]'
      ? tags.filter((_, i) => filaments[i].spoolId) // an unlinked row has no such tag
      : plain(sel));
    const name = wired.inputs[0];
    name.handlers.input(typed(name, 'Nearly Empty', live[0]));
    assert.match(tags[0].textContent, /Only 20 g left/);
    assert.match(tags[1].textContent, /Only 20 g left/, '15 g + 15 g is more than 20 g');
    assert.ok(live[0].classList.contains('is-short') && live[1].classList.contains('is-short'));

    name.handlers.input(typed(name, 'Nearly', live[0]));
    assert.equal(tags[1].textContent, '');
    assert.ok(!live[0].classList.contains('is-short'), 'the unlinked row loses its mark');
    assert.ok(!live[1].classList.contains('is-short'));
  });

  it('only name inputs get a change handler', () => {
    renderFilaments();
    assert.equal(typeof wired.inputs[0].handlers.change, 'function');
    assert.equal(wired.inputs[1].handlers.change, undefined);
    assert.equal(wired.inputs[2].handlers.change, undefined);
  });
});

describe('openSpoolPicker via the PICK button', () => {
  it('lists every spool with low-stock flag, cost label and swatch fallback', () => {
    seedSpools();
    renderFilaments();
    wired.picks[0].handlers.click({ target: wired.picks[0] });
    assert.equal(pickerEls.length, 3);
    const [a, b, c] = pickerEls;
    assert.equal(a.kids['.picker-name'].textContent, 'Red PLA');
    assert.equal(a.kids['.picker-meta'].textContent, 'PLA · 800g left');
    assert.equal(a.kids['.picker-cost'].textContent, '$22.50/kg');
    assert.match(a.innerHTML, /background:#ff0000/);
    assert.match(b.innerHTML, /background:var\(--paper-dim\)/);
    assert.equal(b.kids['.picker-meta'].textContent, 'PETG · 20g left · low');
    assert.equal(c.kids['.picker-meta'].textContent, 'Other · 50g left');
    assert.ok(el('picker-overlay').classList.contains('show'));
  });

  it('fills the row of the clicked button, whatever inside it was hit', () => {
    seedSpools();
    filaments.push({ name: '', grams: '', costPerKg: '', spoolId: null });
    renderFilaments();
    wired.picks[1].handlers.click({ target: { dataset: {} } });
    pickerEls[0].clickHandlers[0]();
    assert.deepEqual(filaments.map(f => f.spoolId), [null, 's1']);
  });

  it('shows the empty message when there are no spools', () => {
    renderFilaments();
    wired.picks[0].handlers.click({ target: wired.picks[0] });
    assert.equal(pickerEls.length, 1);
    assert.equal(pickerEls[0].className, 'picker-empty');
    assert.match(pickerEls[0].textContent, /No spools yet/);
  });

  it('choosing a spool fills the targeted row, links it and re-renders', () => {
    seedSpools();
    filaments.push({ name: '', grams: '', costPerKg: '', spoolId: null });
    renderFilaments();
    wired.picks[1].handlers.click({ target: wired.picks[1] });
    assert.ok(el('picker-overlay').classList.contains('show'));
    pickerEls[1].clickHandlers[0]();
    assert.equal(filaments[1].spoolId, 's2');
    assert.equal(filaments[1].name, 'Nearly Empty');
    assert.equal(filaments[1].costPerKg, '30');
    assert.equal(filaments[0].spoolId, null, 'other row untouched');
    assert.ok(!el('picker-overlay').classList.contains('show'), 'picker closed');
    assert.match(lastRow().innerHTML, /linked: Nearly Empty/);
  });
});

describe('removeFilamentWithUndo via the x button', () => {
  const undoBtn = () => made.filter(e => e.tag === 'button' && e.textContent === 'Undo').at(-1);
  const toastText = () => made.filter(e => e.tag === 'span').at(-1).textContent;

  // With the mouse the event's target is the glyph inside the button, which has no data-remove.
  it('a click on the glyph inside the x removes that row and offers Undo', () => {
    filaments[0] = { name: 'A', grams: '1', costPerKg: '1', spoolId: null };
    filaments.push({ name: 'B', grams: '2', costPerKg: '2', spoolId: null });
    filaments.push({ name: 'C', grams: '3', costPerKg: '3', spoolId: null });
    renderFilaments();
    wired.removes[1].handlers.click({ target: { dataset: {} } });
    assert.deepEqual(filaments.map(f => f.name), ['A', 'C']);
    assert.equal(toastText(), 'Removed filament row: B');
    undoBtn().clickHandlers[0]({ stopPropagation() {} });
    assert.deepEqual(filaments.map(f => f.name), ['A', 'B', 'C']);
  });

  it('removes the clicked row and toasts its name', () => {
    filaments[0] = { name: 'A', grams: '1', costPerKg: '1', spoolId: null };
    filaments.push({ name: 'B', grams: '2', costPerKg: '2', spoolId: null });
    renderFilaments();
    wired.removes[0].handlers.click({ target: wired.removes[0] });
    assert.deepEqual(filaments.map(f => f.name), ['B']);
    assert.equal(toastText(), 'Removed filament row: A');
    assert.ok(el('toast').classList.contains('undo'));
  });

  it('toast omits the name for an unnamed row', () => {
    filaments.push({ name: 'B', grams: '2', costPerKg: '2', spoolId: null });
    renderFilaments();
    wired.removes[0].handlers.click({ target: wired.removes[0] });
    assert.equal(toastText(), 'Removed filament row');
  });

  it('undo reinserts the row at its old index', () => {
    filaments[0] = { name: 'A', grams: '1', costPerKg: '1', spoolId: null };
    filaments.push({ name: 'B', grams: '2', costPerKg: '2', spoolId: null });
    filaments.push({ name: 'C', grams: '3', costPerKg: '3', spoolId: null });
    renderFilaments();
    wired.removes[1].handlers.click({ target: wired.removes[1] });
    assert.deepEqual(filaments.map(f => f.name), ['A', 'C']);
    undoBtn().clickHandlers[0]({ stopPropagation() {} });
    assert.deepEqual(filaments.map(f => f.name), ['A', 'B', 'C']);
  });

  it('removing the last row leaves one fresh row seeded with the default cost', () => {
    settings.filamentCost = 27;
    filaments[0] = { name: 'Only', grams: '9', costPerKg: '5', spoolId: 's1' };
    renderFilaments();
    wired.removes[0].handlers.click({ target: wired.removes[0] });
    assert.equal(filaments.length, 1);
    assert.deepEqual({ ...filaments[0] }, { name: '', grams: '', costPerKg: 27, spoolId: null });
  });

  it('undo after removing the only row restores it and drops the placeholder', () => {
    const only = { name: 'Only', grams: '9', costPerKg: '5', spoolId: null };
    filaments[0] = only;
    renderFilaments();
    wired.removes[0].handlers.click({ target: wired.removes[0] });
    undoBtn().clickHandlers[0]({ stopPropagation() {} });
    assert.equal(filaments.length, 1);
    assert.equal(filaments[0], only);
  });
});

describe('initFilamentsUI', () => {
  it('Add filament appends a blank row with the default cost and re-renders', async () => {
    settings.filamentCost = 24;
    initFilamentsUI();
    renderFilaments();
    made.length = 0;
    await fire('add-filament', 'click');
    await tick();
    assert.equal(filaments.length, 2);
    assert.deepEqual({ ...filaments[1] }, { name: '', grams: '', costPerKg: 24, spoolId: null });
    assert.equal(rows().length, 2);
    await fire('add-filament', 'click');
    assert.equal(filaments.length, 3);
  });
});

describe('mutation-pass additions', () => {
  it('escapes a hostile spool color in the swatch style', () => {
    seedSpools([{ id: 'x', name: 'Hot', costPerKg: 1, remainingGrams: 100, color: '"><i>' }]);
    filaments[0] = { name: 'Hot', grams: '1', costPerKg: '1', spoolId: 'x' };
    renderFilaments();
    const html = row().innerHTML;
    assert.ok(!html.includes('"><i>'), 'raw color must not appear');
    assert.ok(!html.includes('filament-swatch'), 'invalid colour gives no swatch');
  });

  it('escapes the spool material in the datalist option text', () => {
    seedSpools([{ id: 'x', name: 'Hot', material: '<u>M</u>', costPerKg: 1, remainingGrams: 5 }]);
    renderFilaments();
    const html = el('spool-list').innerHTML;
    assert.ok(!html.includes('<u>'));
    assert.match(html, />&lt;u&gt;M&lt;\/u&gt; · /);
  });

  it('change on a matched name links the spool and copies the name and cost', () => {
    seedSpools();
    filaments[0] = { name: 'red', grams: '5', costPerKg: '7', spoolId: null };
    renderFilaments();
    const name = wired.inputs[0];
    name.handlers.change({ target: { dataset: name.dataset, value: 'Red PLA' } });
    assert.equal(filaments[0].name, 'Red PLA');
    assert.equal(filaments[0].spoolId, 's1');
    assert.equal(filaments[0].costPerKg, '22.5');
  });
});
