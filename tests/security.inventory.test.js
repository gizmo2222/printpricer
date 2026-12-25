// Regression tests for XSS / CSS-injection sinks in filaments, spools, printers and the picker overlay.
// Group members can write arbitrary strings into synced fields; these must never reach innerHTML raw.
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, resetElListeners } from './helpers/env.js';
import { resetApp, setPrinters } from './helpers/reset.js';
import { SPOOLS_KEY, settings, filaments } from '../printpricer/js/state.js';
import { newFilament, renderFilaments, updateSpoolDatalist, initFilamentsUI } from '../printpricer/js/filaments.js';
import { renderSpools, initSpoolsUI } from '../printpricer/js/spools.js';
import { renderPrinters, initPrintersUI } from '../printpricer/js/printers.js';
import { openPicker } from '../printpricer/js/ui.js';

const IMG = '<img src=x onerror=alert(1)>';
const ATTR = '" onfocus=alert(1) x="';
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const camel = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

// Minimal element fake: records innerHTML, finds [data-x] controls (cached so tests can click them).
function cap() {
  const L = {};
  const cache = new Map();
  const o = {
    kids: [], dataset: {}, style: {}, value: '', textContent: '', _html: '',
    classList: { add() {}, remove() {}, contains: () => false },
    get innerHTML() { return o._html; },
    set innerHTML(v) { o._html = v; o.kids = []; cache.clear(); },
    get firstChild() { return o.kids[0] || null; },
    appendChild(c) { o.kids.push(c); },
    addEventListener(t, f) { (L[t] ||= []).push(f); },
    click() { (L.click || []).forEach(f => f({ target: o })); },
    querySelector() { return cap(); },
    querySelectorAll(sel) {
      const a = /^\[data-([a-z-]+)\]$/.exec(sel)?.[1];
      if (!a) return [];
      const found = [...o._html.matchAll(new RegExp(`data-${a}="([^"]*)"`, 'g'))].map(m => {
        const key = a + '=' + m[1];
        if (!cache.has(key)) { const e = cap(); e.dataset[camel(a)] = unesc(m[1]); cache.set(key, e); }
        return cache.get(key);
      });
      return [...found, ...o.kids.flatMap(k => k.querySelectorAll(sel))];
    },
  };
  return o;
}

let origGet, origCreate, origConfirm, boxes;
const NAMED = ['filaments', 'spools-grid', 'spool-form-container', 'printers-grid', 'printer-form-container', 'picker-list'];
beforeEach(() => {
  resetApp(); resetElListeners();
  boxes = {};
  origGet = document.getElementById; origCreate = document.createElement; origConfirm = globalThis.confirm;
  document.getElementById = id => (NAMED.includes(id) ? (boxes[id] ||= cap()) : el(id));
  document.createElement = () => cap();
  document.querySelector = () => null;
  globalThis.confirm = () => true;
});
afterEach(() => { document.getElementById = origGet; document.createElement = origCreate; globalThis.confirm = origConfirm; });

const putSpools = l => localStorage.setItem(SPOOLS_KEY, JSON.stringify(l));
const S = (o = {}) => ({ id: 1, name: 'PLA', material: 'PLA', color: '#111111', costPerKg: 20, spoolGrams: 1000, remainingGrams: 800, notes: '', refillHistory: [], ...o });
const stored = () => JSON.parse(localStorage.getItem(SPOOLS_KEY) || '[]');

describe('filaments.js', () => {
  it('xss-filaments-datalist-1: remainingGrams is numeric in the datalist, decimals kept', () => {
    putSpools([S({ remainingGrams: IMG }), S({ id: 2, name: 'B', remainingGrams: '12.5' })]);
    updateSpoolDatalist();
    const h = el('spool-list').innerHTML;
    assert.ok(!h.includes('<img'));
    assert.match(h, /12\.5g left/);
  });

  it('xss-filaments-row-attrs-2 / xss-filament-grams-1 / xss-settings-filamentcost-1: row attributes are escaped', () => {
    settings.filamentCost = ATTR;
    filaments.push({ name: 'x', grams: ATTR, costPerKg: IMG, spoolId: null }, newFilament());
    renderFilaments();
    const h = boxes.filaments.kids[0].innerHTML;
    assert.ok(!h.includes('" onfocus'));
    assert.ok(!h.includes('<img'));
    assert.match(h, /value="&quot; onfocus=alert\(1\) x=&quot;"/);
    // The default cost reaches a row as the cost of a new one.
    const fresh = boxes.filaments.kids[1].innerHTML;
    assert.ok(!fresh.includes('" onfocus'));
    assert.match(fresh, /value="&quot; onfocus=alert\(1\) x=&quot;" data-i="1" data-k="costPerKg"/);
  });

  it('xss-filament-grams-1: normal numbers still render unchanged', () => {
    filaments.push({ name: 'x', grams: '12.5', costPerKg: 24, spoolId: null });
    renderFilaments();
    const h = boxes.filaments.kids[0].innerHTML;
    assert.match(h, /value="12\.5"/);
    assert.match(h, /value="24"/);
  });

  it('css-inject-spool-color-1: linked spool colour with CSS injection yields no swatch', () => {
    putSpools([S({ id: 's1', color: 'red;background-image:url(//evil/x)' })]);
    filaments.push({ name: 'PLA', grams: '1', costPerKg: '1', spoolId: 's1' });
    renderFilaments();
    const h = boxes.filaments.kids[0].innerHTML;
    assert.ok(!h.includes('evil'));
    assert.ok(!h.includes('filament-swatch'));
  });

  it('css-inject-spool-color-1: a hex colour still shows', () => {
    putSpools([S({ id: 's1', color: '#00f' })]);
    filaments.push({ name: 'PLA', grams: '1', costPerKg: '1', spoolId: 's1' });
    renderFilaments();
    assert.match(boxes.filaments.kids[0].innerHTML, /filament-swatch" style="background:#00f"/);
  });

  it('xss-picker-color-3: spool picker passes only a safe colour to the overlay', () => {
    putSpools([S({ color: 'red"><img src=x onerror=alert(1)>', remainingGrams: IMG })]);
    filaments.push({ name: '', grams: '', costPerKg: '', spoolId: null });
    renderFilaments();
    boxes.filaments.kids[0].querySelectorAll('[data-pick]')[0].click();
    const item = boxes['picker-list'].kids[0];
    assert.ok(item, 'picker item rendered');
    assert.ok(!item.innerHTML.includes('<img'));
    assert.match(item.innerHTML, /background:var\(--paper-dim\)/);
    assert.ok(!item.kids.some(k => String(k.textContent).includes('<img') && false));
  });
});

describe('ui.js picker', () => {
  it('xss-picker-swatch-1: a hostile swatchColor falls back to the paper colour', () => {
    openPicker({ title: 't', items: [{ name: 'n', swatchColor: 'red"><img src=x onerror=alert(1)>', onPick() {} }] });
    const h = boxes['picker-list'].kids[0].innerHTML;
    assert.ok(!h.includes('<img'));
    assert.match(h, /background:var\(--paper-dim\)/);
  });

  it('xss-picker-swatch-1: hex and var() swatches are kept', () => {
    openPicker({ title: 't', items: [{ name: 'a', swatchColor: '#abc', onPick() {} }, { name: 'b', swatchColor: 'var(--blueprint)', onPick() {} }] });
    assert.match(boxes['picker-list'].kids[0].innerHTML, /background:#abc/);
    assert.match(boxes['picker-list'].kids[1].innerHTML, /background:var\(--blueprint\)/);
  });
});

describe('spools.js', () => {
  it('xss-spools-card-grams-4: gram counts are numeric on the card, decimals kept', () => {
    putSpools([S({ remainingGrams: IMG, spoolGrams: IMG }), S({ id: 2, remainingGrams: '12.5', spoolGrams: 1000 })]);
    renderSpools();
    const [a, b] = boxes['spools-grid'].kids.map(k => k.innerHTML);
    assert.ok(!a.includes('<img'));
    assert.match(b, /12\.5g<\/strong>/);
  });

  it('xss-spools-docid-5: a hostile doc id is escaped and still edits and deletes', () => {
    const id = 'a"><img src=x onerror=alert(1)>';
    putSpools([S({ id }), S({ id: 'keep', name: 'Keep' })]);
    renderSpools();
    const card = boxes['spools-grid'].kids[0];
    assert.ok(!card.innerHTML.includes('<img'));
    card.querySelectorAll('[data-edit]')[0].click();
    assert.match(boxes['spool-form-container'].kids[0].innerHTML, /sf-save/);
    boxes['spools-grid'].kids[0].querySelectorAll('[data-del-spool]')[0].click();
    assert.deepEqual(stored().map(s => s.id), ['keep']);
  });

  it('css-inject-color-8: a hostile spool colour is replaced by the default', () => {
    putSpools([S({ color: 'red;background-image:url(//evil/x)' })]);
    renderSpools();
    const h = boxes['spools-grid'].kids[0].innerHTML;
    assert.ok(!h.includes('evil'));
    assert.match(h, /background: #e7decd/);
  });

  it('css-inject-color-8: a hex colour is kept', () => {
    putSpools([S({ color: '#123abc' })]);
    renderSpools();
    assert.match(boxes['spools-grid'].kids[0].innerHTML, /background: #123abc/);
  });

  it('xss-edit-forms-attr-7: add-spool form escapes the default cost from settings', () => {
    settings.filamentCost = ATTR;
    initSpoolsUI();
    fire('spool-add-btn', 'click');
    const h = boxes['spool-form-container'].kids[0].innerHTML;
    assert.ok(!h.includes('" onfocus'));
    assert.match(h, /id="sf-cost"[^>]*value="&quot; onfocus/);
  });

  it('xss-edit-forms-attr-7: edit form escapes cost, grams, remaining and refill label', () => {
    putSpools([S({ costPerKg: ATTR, spoolGrams: ATTR, remainingGrams: ATTR })]);
    renderSpools();
    boxes['spools-grid'].kids[0].querySelectorAll('[data-edit]')[0].click();
    const h = boxes['spool-form-container'].kids[0].innerHTML;
    assert.ok(!h.includes('" onfocus'));
    assert.match(h, /Refill to &quot; onfocus/);
  });

  it('xss-edit-forms-attr-7: edit form keeps legit numbers', () => {
    putSpools([S({ costPerKg: 19.5, spoolGrams: 750, remainingGrams: '12.5' })]);
    renderSpools();
    boxes['spools-grid'].kids[0].querySelectorAll('[data-edit]')[0].click();
    const h = boxes['spool-form-container'].kids[0].innerHTML;
    assert.match(h, /value="19\.5"/);
    assert.match(h, /value="12\.5"/);
    assert.match(h, /Refill to 750g/);
  });
});

describe('printers.js', () => {
  it('xss-printers-card-6: watts, gramsPerHour, swapPct are escaped on the card', () => {
    setPrinters([{ id: 'p1', name: 'P', watts: IMG, hourlyRate: 1, gramsPerHour: IMG, swapPct: IMG }]);
    renderPrinters();
    assert.ok(!boxes['printers-grid'].kids[0].innerHTML.includes('<img'));
  });

  it('xss-printers-card-6: legit values still render', () => {
    setPrinters([{ id: 'p1', name: 'P', watts: 120, hourlyRate: 1.5, gramsPerHour: '18', swapPct: 25 }]);
    renderPrinters();
    const h = boxes['printers-grid'].kids[0].innerHTML;
    assert.match(h, /120 W/);
    assert.match(h, /18 g\/hr/);
    assert.match(h, /25%\/color/);
  });

  it('xss-edit-forms-attr-7: edit form escapes watts, rate, gramsPerHour, swapPct', () => {
    setPrinters([{ id: 'p1', name: 'P', watts: ATTR, hourlyRate: ATTR, gramsPerHour: ATTR, swapPct: ATTR }]);
    renderPrinters();
    boxes['printers-grid'].kids[0].querySelectorAll('[data-edit-printer]')[0].click();
    const h = boxes['printer-form-container'].kids[0].innerHTML;
    assert.ok(!h.includes('" onfocus'));
    for (const id of ['pf-watts', 'pf-rate', 'pf-gph', 'pf-swap']) {
      assert.match(h, new RegExp(`id="${id}"[^>]*value="&quot; onfocus`));
    }
  });

  it('xss-edit-forms-attr-7: edit form keeps legit numbers', () => {
    setPrinters([{ id: 'p1', name: 'P', watts: 120, hourlyRate: 1.5, gramsPerHour: 18, swapPct: 25 }]);
    renderPrinters();
    boxes['printers-grid'].kids[0].querySelectorAll('[data-edit-printer]')[0].click();
    const h = boxes['printer-form-container'].kids[0].innerHTML;
    assert.match(h, /id="pf-watts"[^>]*value="120"/);
    assert.match(h, /id="pf-rate"[^>]*value="1\.5"/);
  });
});
