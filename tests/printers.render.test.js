import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, resetElListeners } from './helpers/env.js';
import { resetApp, setPrinters, enterCloudMode } from './helpers/reset.js';
import { PRINTERS_KEY, ACTIVE_PRINTER_KEY, PRINTER_PRESETS, settings, HISTORY_KEY } from '../printpricer/js/state.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { renderPrinters, initPrintersUI, getEditingPrinterId, depreciationRate } from '../printpricer/js/printers.js';
import { setCurrencySymbol } from '../printpricer/js/utils.js';

// firebase.js loads the SDK lazily (B23); load it so `fb` is set.
await loadFirebase();

// ---- tiny element fake that understands the ids/classes/data-attrs in innerHTML ----
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const camel = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
function makeFake(tag) {
  const L = {};
  const o = {
    tag, className: '', style: {}, dataset: {}, value: '', textContent: '', kids: [], firstChild: null,
    byId: {}, byClass: {}, byAttr: [], options: [], _html: '',
    get innerHTML() { return o._html; },
    set innerHTML(v) {
      o._html = v; o.kids.length = 0; o.firstChild = null; o.byId = {}; o.byClass = {}; o.byAttr = [];
      for (const m of v.matchAll(/<(\w+)([^>]*)>/g)) {
        const attrs = m[2];
        const id = /\sid="([^"]+)"/.exec(attrs)?.[1];
        const cls = /\sclass="([^"]+)"/.exec(attrs)?.[1];
        const data = [...attrs.matchAll(/\sdata-([a-z-]+)="([^"]*)"/g)];
        if (!id && !cls && !data.length) continue;
        const c = makeFake(m[1]);
        const val = /\svalue="([^"]*)"/.exec(attrs)?.[1];
        if (val !== undefined) c.value = unesc(val);
        if (id) o.byId[id] = c;
        if (cls) for (const t of cls.split(/\s+/)) o.byClass[t] ??= c;
        for (const [, k, dv] of data) { c.dataset[camel(k)] = unesc(dv); if (!id) o.byAttr.push({ attr: k, el: c }); }
      }
      const ps = /<select[^>]*id="pf-preset"[^>]*>([\s\S]*?)<\/select>/.exec(v);
      if (ps) {
        const f = o.byId['pf-preset'];
        f.options = [...ps[1].matchAll(/<option value="([^"]*)"([^>]*)>/g)]
          .map(m => ({ value: unesc(m[1]), dataset: { watts: /data-watts="([^"]*)"/.exec(m[2])?.[1] }, selected: /selected/.test(m[2]) }));
        f.value = f.options.find(x => x.selected)?.value ?? '';
      }
    },
    addEventListener(t, f) { (L[t] ||= []).push(f); },
    fire(t, ev = {}) { return Promise.all((L[t] || []).map(f => f({ target: o, ...ev }))); },
    appendChild(c) { o.kids.push(c); o.firstChild = o.kids[0]; },
    querySelector(s) { return s[0] === '#' ? o.byId[s.slice(1)] || null : s[0] === '.' ? o.byClass[s.slice(1)] || null : null; },
    querySelectorAll(s) {
      const a = /^\[data-([a-z-]+)\]$/.exec(s)?.[1];
      if (!a) return [];
      return [...o.byAttr.filter(x => x.attr === a).map(x => x.el), ...o.kids.flatMap(k => k.querySelectorAll(s))];
    },
  };
  return o;
}

let grid, formBox, pickList, origGet, origCreate, origConfirm, saved, confirmAnswer, activity;
const printers = () => JSON.parse(localStorage.getItem(PRINTERS_KEY) || '[]');
const active = () => localStorage.getItem(ACTIVE_PRINTER_KEY);
const card = i => grid.kids[i];
const btn = (attr, id) => grid.querySelectorAll(`[data-${attr}]`).find(b => b.dataset[camel(attr)] === String(id));
const form = () => formBox.firstChild;
const P = (over = {}) => ({ id: 1, name: 'X1C', preset: 'Bambu Lab|X1 Carbon', watts: '150', hourlyRate: '2', gramsPerHour: '20', swapPct: '25', ...over });

beforeEach(() => {
  resetApp();
  resetElListeners();
  grid = makeFake('div'); formBox = makeFake('div'); pickList = makeFake('div');
  origGet = document.getElementById; origCreate = document.createElement; origConfirm = globalThis.confirm;
  document.getElementById = id => (id === 'printers-grid' ? grid : id === 'printer-form-container' ? formBox : id === 'picker-list' ? pickList : el(id));
  document.createElement = makeFake;
  confirmAnswer = true;
  globalThis.confirm = () => confirmAnswer;
  saved = { ...fb };
  activity = [];
  fb.collection = (_d, ...p) => p.join('/');
  fb.doc = (_d, ...p) => p.join('/');
  fb.setDoc = async () => {};
  fb.deleteDoc = async () => {};
  fb.addDoc = async (_ref, data) => { activity.push(data.action); };
  initPrintersUI();
});
afterEach(async () => {
  if (form()) await form().byId['pf-cancel'].fire('click');
  document.getElementById = origGet; document.createElement = origCreate; globalThis.confirm = origConfirm;
  Object.assign(fb, saved);
});

describe('renderPrinters cards', () => {
  it('shows the empty state and plain callout with no printers', () => {
    renderPrinters();
    assert.equal(el('printer-count').innerHTML, 'No printers configured yet');
    assert.match(grid.innerHTML, /No printers yet/);
    assert.match(el('block-detail-printers').innerHTML, /Workshop fleet/);
    assert.equal(el('block-detail-printers').classList.contains('active-info'), false);
  });

  it('counts printers and names the active one (uppercased, escaped) in the callout', () => {
    setPrinters([P({ id: 1, name: 'a<b' }), P({ id: 2, name: 'Two' })], 1);
    renderPrinters();
    assert.match(el('printer-count').innerHTML, /<strong>2<\/strong> printers in workshop/);
    assert.equal(el('block-detail-printers').innerHTML, 'A&lt;B ACTIVE<span class="id">A</span>');
    assert.ok(el('block-detail-printers').classList.contains('active-info'));
  });

  it('callout says NONE ACTIVE when the active id matches nothing; singular count', () => {
    setPrinters([P()], 99);
    renderPrinters();
    assert.equal(el('block-detail-printers').innerHTML, '1 · NONE ACTIVE<span class="id">A</span>');
    assert.match(el('printer-count').innerHTML, /<strong>1<\/strong> printer in workshop/);
  });

  it('marks the active card and offers Set active only on the others', () => {
    setPrinters([P({ id: 1 }), P({ id: 2, name: 'Two' })], 1);
    renderPrinters();
    assert.match(card(0).byClass['spool-name'].innerHTML, /X1C<span[^>]*>· ACTIVE<\/span>/);
    assert.match(card(0).innerHTML, /var\(--blueprint\)/);
    assert.equal(btn('set-active', 1), undefined);
    assert.ok(btn('set-active', 2));
    assert.doesNotMatch(card(1).byClass['spool-name'].innerHTML, /ACTIVE/);
    assert.match(card(1).innerHTML, /var\(--paper-dim\)/);
  });

  it('shows rates, preset badge and escapes the name', () => {
    setPrinters([P({ name: '<img onerror=x>' })]);
    renderPrinters();
    const c = card(0);
    assert.match(c.innerHTML, /150 W/);
    assert.match(c.innerHTML, /\$2\.00\/hr/);
    assert.match(c.innerHTML, /20 g\/hr/);
    assert.match(c.innerHTML, /25%\/color/);
    assert.equal(c.byClass['material-badge'].textContent, 'Bambu Lab X1 Carbon');
    assert.match(c.byClass['spool-name'].innerHTML, /^&lt;img onerror=x&gt;/);
  });

  it('omits empty rates and the preset badge', () => {
    setPrinters([P({ preset: '', watts: '', hourlyRate: '', gramsPerHour: '', swapPct: '' })]);
    renderPrinters();
    assert.doesNotMatch(card(0).innerHTML, /material-badge| W<|\/hr|g\/hr|%\/color/);
  });
});

describe('set active / delete handlers', () => {
  it('Set active recalculates the estimate for the new printer', async () => {
    setPrinters([P({ id: 1, watts: '0' }), P({ id: 2, name: 'Two', watts: '100' })], 1);
    settings.kwh = 0.5;
    el('time-h').value = '2';
    renderPrinters();
    await btn('set-active', 2).fire('click');
    assert.equal(el('bd-power').textContent, '$0.10');
  });

  it('Set active stores the id, re-renders, updates the display and toasts', async () => {
    setPrinters([P({ id: 1 }), P({ id: 2, name: 'Two', watts: '90' })], 1);
    renderPrinters();
    await btn('set-active', 2).fire('click');
    assert.equal(active(), '2');
    assert.equal(el('active-printer-display').textContent, 'Two');
    assert.match(el('active-printer-meta').textContent, /90 W/);
    assert.equal(el('toast').textContent, 'Active printer set');
    assert.equal(btn('set-active', 2), undefined);
    assert.ok(btn('set-active', 1));
  });

  it('keeps the printer when confirm is declined', async () => {
    setPrinters([P()]);
    renderPrinters();
    confirmAnswer = false;
    await btn('del-printer', 1).fire('click');
    assert.equal(printers().length, 1);
  });

  it('deleting a non-active printer leaves the active one and logs activity', async () => {
    enterCloudMode();
    setPrinters([P({ id: 1 }), P({ id: 2, name: 'Two' })], 1);
    renderPrinters();
    let asked = '';
    globalThis.confirm = m => { asked = m; return true; };
    await btn('del-printer', 2).fire('click');
    assert.equal(asked, 'Delete printer "Two"?');
    assert.deepEqual(printers().map(p => p.id), [1]);
    assert.equal(active(), '1');
    assert.equal(grid.kids.length, 1);
    assert.deepEqual(activity, ['deleted printer "Two"']);
  });

  it('deleting the active printer activates the next and says so', async () => {
    setPrinters([P({ id: 1 }), P({ id: 2, name: 'Two' })], 1);
    renderPrinters();
    await btn('del-printer', 1).fire('click');
    assert.equal(active(), '2');
    assert.equal(el('toast').textContent, 'Active printer changed to Two');
    assert.equal(el('active-printer-display').textContent, 'Two');
  });

  it('deleting the last printer clears the active id', async () => {
    setPrinters([P()]);
    renderPrinters();
    await btn('del-printer', 1).fire('click');
    assert.deepEqual(printers(), []);
    assert.equal(active(), null);
    assert.equal(el('active-printer-display').textContent, '— none selected —');
    assert.match(el('active-printer-meta').textContent, /Add a printer/);
    assert.match(grid.innerHTML, /No printers yet/);
  });

  it('deleting the printer being edited closes its form', async () => {
    setPrinters([P()]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    assert.equal(getEditingPrinterId(), '1');
    await btn('del-printer', 1).fire('click');
    assert.equal(getEditingPrinterId(), null);
    assert.equal(formBox.firstChild, null);
  });
});

// Ids of the fields in a form that no <label for> names.
const unnamed = html => [...html.matchAll(/<(?:input|select|textarea)\b[^>]*\bid="([^"]+)"/g)]
  .map(m => m[1]).filter(id => !new RegExp(`<label\\b[^>]*\\bfor="${id}"`).test(html));

describe('edit form', () => {
  it('opens prefilled with the preset selected', async () => {
    setPrinters([P({ name: 'Q "x"' })]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    const f = form();
    assert.match(card(0).className, /editing/);
    assert.equal(f.byId['pf-name'].value, 'Q "x"');
    assert.match(f.innerHTML, /value="Q &quot;x&quot;"/);
    assert.equal(f.byId['pf-preset'].value, 'Bambu Lab|X1 Carbon');
    assert.equal(f.byId['pf-watts'].value, '150');
    assert.equal(f.byId['pf-rate'].value, '2');
    assert.equal(f.byId['pf-gph'].value, '20');
    assert.equal(f.byId['pf-swap'].value, '25');
    assert.match(f.innerHTML, /Save changes/);
    assert.doesNotMatch(f.className, /adding/);
  });

  it('names the chosen currency beside the rate, the price and the repairs', async t => {
    setCurrencySymbol('€');
    t.after(() => setCurrencySymbol(''));
    setPrinters([P()]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    const h = form().innerHTML;
    assert.match(h, /id="pf-rate"[^>]*>\s*<span class="suffix"><span class="cur">€<\/span> \/ hr<\/span>/);
    assert.match(h, /id="pf-dep-price"[^>]*><span class="suffix cur">€<\/span>/);
    assert.match(h, /id="pf-dep-repairs"[^>]*><span class="suffix"><span class="cur">€<\/span> \/ yr<\/span>/);
    assert.doesNotMatch(h, /\$/);
  });

  it('lists every preset item as an option', async () => {
    await fire('printer-add-btn', 'click');
    const opts = form().byId['pf-preset'].options;
    const n = PRINTER_PRESETS.reduce((s, g) => s + g.items.length, 0);
    assert.equal(opts.length, n + 1);
    assert.equal(opts[0].value, '');
    assert.ok(opts.some(o => o.value === 'Prusa|MK3S+' && o.dataset.watts === '120'));
  });

  it('choosing a preset fills wattage; a zero-watt or blank preset leaves it alone', async () => {
    await fire('printer-add-btn', 'click');
    const f = form();
    const pick = v => f.byId['pf-preset'].options.find(o => o.value === v);
    await f.byId['pf-preset'].fire('change', { target: { selectedOptions: [pick('Bambu Lab|P1S')] } });
    assert.equal(f.byId['pf-watts'].value, 120);
    await f.byId['pf-preset'].fire('change', { target: { selectedOptions: [pick('Other|Custom / not listed')] } });
    assert.equal(f.byId['pf-watts'].value, 120);
    await f.byId['pf-preset'].fire('change', { target: { selectedOptions: [pick('')] } });
    assert.equal(f.byId['pf-watts'].value, 120);
  });

  it('save updates the printer in place, clamping negatives, keeping blanks', async () => {
    enterCloudMode();
    setPrinters([P({ id: 1 }), P({ id: 2, name: 'Other' })], 1);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    const f = form();
    f.byId['pf-name'].value = '  Renamed ';
    f.byId['pf-preset'].value = '';
    f.byId['pf-watts'].value = '-10';
    f.byId['pf-rate'].value = '3.5';
    f.byId['pf-gph'].value = '';
    f.byId['pf-swap'].value = '30';
    await f.byId['pf-save'].fire('click');
    const [a, b] = printers();
    assert.deepEqual(a, { id: 1, name: 'Renamed', preset: '', watts: '0', hourlyRate: '3.5', gramsPerHour: '', swapPct: '30' });
    assert.equal(b.name, 'Other');
    assert.equal(el('toast').textContent, 'Printer updated');
    assert.equal(getEditingPrinterId(), null);
    assert.equal(formBox.firstChild, null);
    assert.equal(el('active-printer-display').textContent, 'Renamed');
    assert.deepEqual(activity, ['updated printer "Renamed"']);
  });

  it('save without a name toasts an error and writes nothing', async () => {
    setPrinters([P()]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    form().byId['pf-name'].value = ' ';
    await form().byId['pf-save'].fire('click');
    assert.equal(el('toast').textContent, 'Printer name required');
    assert.ok(el('toast').classList.contains('error'));
    assert.equal(printers()[0].name, 'X1C');
    assert.ok(form());
  });

  it('cancel closes the form without saving', async () => {
    setPrinters([P()]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    form().byId['pf-name'].value = 'changed';
    await form().byId['pf-cancel'].fire('click');
    assert.equal(getEditingPrinterId(), null);
    assert.equal(formBox.firstChild, null);
    assert.equal(printers()[0].name, 'X1C');
  });

  it('keeps the open form across a re-render', async () => {
    setPrinters([P()]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    const f = form();
    f.byId['pf-name'].value = 'typed';
    renderPrinters();
    assert.equal(form(), f);
    assert.equal(form().byId['pf-name'].value, 'typed');
  });
});

describe('add form and initPrintersUI', () => {
  it('names every field, adding and editing (B47)', async () => {
    setPrinters([P({})]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    assert.ok(form().innerHTML.includes('id="pf-name"'));
    assert.deepEqual(unnamed(form().innerHTML), []);
    await form().byId['pf-cancel'].fire('click');
    await fire('printer-add-btn', 'click');
    assert.ok(form().innerHTML.includes('id="pf-name"'));
    assert.deepEqual(unnamed(form().innerHTML), []);
  });
  it('add button opens a blank form', async () => {
    await fire('printer-add-btn', 'click');
    const f = form();
    assert.match(f.className, /adding/);
    assert.match(f.innerHTML, /Add printer/);
    assert.equal(f.byId['pf-name'].value, '');
    assert.equal(f.byId['pf-watts'].value, '');
    assert.doesNotMatch(grid.innerHTML, /No printers yet/);
  });

  it('a second click while adding keeps the same form', async () => {
    await fire('printer-add-btn', 'click');
    const f = form();
    f.byId['pf-name'].value = 'half';
    await fire('printer-add-btn', 'click');
    assert.equal(form(), f);
    assert.equal(form().byId['pf-name'].value, 'half');
  });

  it('add button while editing switches to the add form', async () => {
    setPrinters([P()]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    await fire('printer-add-btn', 'click');
    assert.equal(getEditingPrinterId(), null);
    assert.match(form().className, /adding/);
  });

  it('the first printer added becomes active', async () => {
    enterCloudMode();
    await fire('printer-add-btn', 'click');
    const f = form();
    f.byId['pf-name'].value = 'Mine';
    f.byId['pf-preset'].value = 'Prusa|MK4 / MK4S';
    f.byId['pf-watts'].value = '80';
    f.byId['pf-rate'].value = '';
    await f.byId['pf-save'].fire('click');
    const [p] = printers();
    assert.equal(p.name, 'Mine');
    assert.equal(p.preset, 'Prusa|MK4 / MK4S');
    assert.equal(p.watts, '80');
    assert.equal(p.hourlyRate, '');
    assert.equal(typeof p.id, 'number');
    assert.equal(active(), String(p.id));
    assert.equal(el('toast').textContent, 'Printer added');
    assert.equal(el('active-printer-display').textContent, 'Mine');
    assert.equal(formBox.firstChild, null);
    assert.equal(grid.kids.length, 1);
    assert.deepEqual(activity, ['added printer "Mine"']);
  });

  it('a later printer does not steal the active slot', async () => {
    setPrinters([P({ id: 1 })], 1);
    await fire('printer-add-btn', 'click');
    form().byId['pf-name'].value = 'Second';
    await form().byId['pf-save'].fire('click');
    assert.deepEqual(printers().map(p => p.name), ['X1C', 'Second']);
    assert.equal(active(), '1');
  });

  it('cancel on the add form closes it and shows the empty state', async () => {
    await fire('printer-add-btn', 'click');
    await form().byId['pf-cancel'].fire('click');
    assert.equal(formBox.firstChild, null);
    assert.match(grid.innerHTML, /No printers yet/);
    assert.deepEqual(printers(), []);
  });
});

describe('pick-printer button', () => {
  it('opens the picker with one item per printer and the active one ticked', async () => {
    setPrinters([P({ id: 1 }), P({ id: 2, name: 'Bare', watts: '', hourlyRate: '', gramsPerHour: '' })], 1);
    await fire('pick-printer-btn', 'click');
    assert.ok(el('picker-overlay').classList.contains('show'));
    assert.equal(pickList.kids.length, 2);
    const [a, b] = pickList.kids;
    assert.equal(a.byClass['picker-name'].textContent, 'X1C');
    assert.equal(a.byClass['picker-meta'].textContent, '150 W · $2.00/hr · 20 g/hr');
    assert.equal(a.byClass['picker-cost'].textContent, '✓');
    assert.equal(b.byClass['picker-meta'].textContent, 'no rates set');
    assert.equal(b.byClass['picker-cost'].textContent, '');
  });

  it('picking an item makes it active, closes the picker and toasts', async () => {
    setPrinters([P({ id: 1 }), P({ id: 2, name: 'Two', watts: '90' })], 1);
    await fire('pick-printer-btn', 'click');
    await pickList.kids[1].fire('click');
    assert.equal(active(), '2');
    assert.equal(el('active-printer-display').textContent, 'Two');
    assert.equal(el('toast').textContent, 'Active: Two');
    assert.equal(el('picker-overlay').classList.contains('show'), false);
  });

  it('with no printers it shows the empty message', async () => {
    await fire('pick-printer-btn', 'click');
    assert.equal(pickList.kids.length, 1);
    assert.equal(pickList.kids[0].textContent, 'Add a printer in layer 03 first.');
  });
});

describe('depreciation helper (B12)', () => {
  it('depreciationRate: price over lifetime plus repairs over yearly hours', () => {
    assert.equal(depreciationRate({ price: 1200, lifetimeHours: 5000, repairsPerYear: 100, hoursPerYear: 1000 }), 0.34);
    assert.equal(depreciationRate({ price: '800', lifetimeHours: '4000' }), 0.2);
    assert.equal(depreciationRate({ repairsPerYear: 50, hoursPerYear: 500 }), 0.1);
  });

  it('depreciationRate: null without a usable pair, negatives clamped', () => {
    assert.equal(depreciationRate(), null);
    assert.equal(depreciationRate({ price: 1200 }), null);
    assert.equal(depreciationRate({ price: 1200, lifetimeHours: 0 }), null);
    assert.equal(depreciationRate({ price: -5, lifetimeHours: 100 }), null);
    assert.equal(depreciationRate({ price: 'abc', lifetimeHours: '', repairsPerYear: 10 }), null);
    assert.equal(depreciationRate({ price: 1000, lifetimeHours: 1000, repairsPerYear: -50, hoursPerYear: 100 }), 1);
  });

  it('fills the hourly-rate input from the form and stores nothing new', async () => {
    await fire('printer-add-btn', 'click');
    const f = form();
    assert.match(f.innerHTML, /<details class="rate-helper"/);
    f.byId['pf-dep-price'].value = '1200';
    await f.byId['pf-dep-price'].fire('input');
    assert.equal(f.byId['pf-dep-use'].disabled, true);
    assert.match(f.byId['pf-dep-result'].textContent, /Enter the price/);
    f.byId['pf-dep-life'].value = '5000';
    f.byId['pf-dep-repairs'].value = '100';
    f.byId['pf-dep-yearly'].value = '1000';
    await f.byId['pf-dep-yearly'].fire('input');
    assert.equal(f.byId['pf-dep-result'].textContent, '= $0.34 / hr');
    assert.equal(f.byId['pf-dep-use'].disabled, false);
    await f.byId['pf-dep-use'].fire('click');
    assert.equal(f.byId['pf-rate'].value, '0.34');
    f.byId['pf-name'].value = 'Dep';
    await f.byId['pf-save'].fire('click');
    const saved = printers().find(p => p.name === 'Dep');
    assert.equal(String(saved.hourlyRate), '0.34');
    assert.deepEqual(Object.keys(saved).sort(), ['gramsPerHour', 'hourlyRate', 'id', 'name', 'preset', 'swapPct', 'watts']);
  });

  it('use button does nothing before a rate exists', async () => {
    await fire('printer-add-btn', 'click');
    const f = form();
    f.byId['pf-rate'].value = '3';
    await f.byId['pf-dep-use'].fire('click');
    assert.equal(f.byId['pf-rate'].value, '3');
  });
});

describe('maintenance reminders (B21)', () => {
  const setHistory = h => localStorage.setItem(HISTORY_KEY, JSON.stringify(h));

  it('cards without an interval show no reminder or Mark serviced', () => {
    setPrinters([P()]);
    renderPrinters();
    assert.doesNotMatch(card(0).innerHTML, /printer-maint|data-serviced/);
  });

  it('shows hours left, then due in rust, and Mark serviced resets it', async () => {
    enterCloudMode();
    setPrinters([P({ maintIntervalHours: '10', maintLastHours: '0' })], 1);
    setHistory([{ id: 1, printerId: 1, hours: 4 }]);
    renderPrinters();
    assert.match(card(0).innerHTML, /<div class="printer-maint">Service in 6h 0m<\/div>/);
    setHistory([{ id: 1, printerId: 1, hours: 4 }, { id: 2, printerId: 1, hours: 3, quantity: 3 }]);
    renderPrinters();
    assert.match(card(0).innerHTML, /printer-maint is-due">Service due · 13h 0m since last/);
    await btn('serviced', 1).fire('click');
    assert.equal(printers()[0].maintLastHours, '13');
    assert.match(card(0).innerHTML, /Service in 10h 0m/);
    assert.equal(el('toast').textContent, 'Service recorded');
    assert.deepEqual(activity, ['serviced printer "X1C"']);
  });

  it('form saves an interval; a blank last-service counts from hours printed so far', async () => {
    setPrinters([P()]);
    setHistory([{ id: 1, printerId: 1, hours: 2.5, quantity: 2 }]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    const f = form();
    assert.match(f.innerHTML, /archive total 5h 0m/);
    assert.equal(f.byId['pf-maint'].value, '');
    f.byId['pf-maint'].value = '200';
    await f.byId['pf-save'].fire('click');
    assert.equal(printers()[0].maintIntervalHours, '200');
    assert.equal(printers()[0].maintLastHours, '5');
  });

  it('clearing the interval overwrites it; untouched printers gain no fields', async () => {
    setPrinters([P({ maintIntervalHours: '50', maintLastHours: '1' }), P({ id: 2, name: 'Two' })]);
    renderPrinters();
    await btn('edit-printer', 1).fire('click');
    assert.equal(form().byId['pf-maint'].value, '50');
    assert.equal(form().byId['pf-maint-last'].value, '1');
    form().byId['pf-maint'].value = '';
    form().byId['pf-maint-last'].value = '';
    await form().byId['pf-save'].fire('click');
    assert.equal(printers()[0].maintIntervalHours, '');
    assert.equal(printers()[0].maintLastHours, '');
    await btn('edit-printer', 2).fire('click');
    await form().byId['pf-save'].fire('click');
    assert.equal('maintIntervalHours' in printers()[1], false);
  });
});
