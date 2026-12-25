import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, resetElListeners } from './helpers/env.js';
import { resetApp, enterCloudMode } from './helpers/reset.js';
import { SPOOLS_KEY, HISTORY_KEY, settings } from '../printpricer/js/state.js';
import { fb, loadFirebase } from '../printpricer/js/firebase.js';
import { renderSpools, initSpoolsUI, getEditingSpoolId, daysSince } from '../printpricer/js/spools.js';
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
    byId: {}, byClass: {}, byAttr: [], options: [], selectedOptions: [], _html: '',
    attrs: {}, setAttribute(k, v) { o.attrs[k] = v; },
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
      const sel = /<select[^>]*id="sf-material"[^>]*>([\s\S]*?)<\/select>/.exec(v);
      if (sel) o.byId['sf-material'].value = /<option selected>([^<]*)</.exec(sel[1])?.[1] ?? '';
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

let grid, formBox, origGet, origCreate, origConfirm, saved, confirmAnswer, activity, pushed;
const spools = () => JSON.parse(localStorage.getItem(SPOOLS_KEY) || '[]');
const put = list => localStorage.setItem(SPOOLS_KEY, JSON.stringify(list));
const card = i => grid.kids[i];
const btn = (attr, id) => grid.querySelectorAll(`[data-${attr}]`).find(b => b.dataset[camel(attr)] === String(id));
const form = () => formBox.firstChild;
const S = (over = {}) => ({ id: 1, name: 'Black PLA', material: 'PLA', color: '#111111', costPerKg: 20, spoolGrams: 1000, remainingGrams: 800, notes: '', refillHistory: [], ...over });

beforeEach(() => {
  resetApp();
  resetElListeners();
  grid = makeFake('div'); formBox = makeFake('div');
  origGet = document.getElementById; origCreate = document.createElement; origConfirm = globalThis.confirm;
  document.getElementById = id => (id === 'spools-grid' ? grid : id === 'spool-form-container' ? formBox : el(id));
  document.createElement = makeFake;
  confirmAnswer = true;
  globalThis.confirm = () => confirmAnswer;
  saved = { ...fb };
  activity = [];
  fb.collection = (_d, ...p) => p.join('/');
  fb.doc = (_d, ...p) => p.join('/');
  pushed = [];
  fb.setDoc = async (ref) => { pushed.push(ref); };
  fb.deleteDoc = async (ref) => { pushed.push('del ' + ref); };
  fb.addDoc = async (_ref, data) => { activity.push(data.action); };
  initSpoolsUI();
});
afterEach(async () => {
  // close any open form so module state does not leak into the next test
  if (form()) await form().byId['sf-cancel'].fire('click');
  document.getElementById = origGet; document.createElement = origCreate; globalThis.confirm = origConfirm;
  Object.assign(fb, saved);
});

describe('renderSpools cards', () => {
  it('shows the empty state and plain callout with no spools', () => {
    renderSpools();
    assert.equal(el('spool-count').innerHTML, 'No spools tracked yet');
    assert.match(grid.innerHTML, /Empty inventory/);
    assert.equal(el('block-detail-spools').classList.contains('active-info'), false);
    assert.match(el('block-detail-spools').innerHTML, /Filament library/);
  });

  it('counts spools, flags low stock and totals the callout', () => {
    put([S({ id: 1, remainingGrams: 30 }), S({ id: 2, name: 'Red', remainingGrams: 500 })]);
    renderSpools();
    assert.match(el('spool-count').innerHTML, /<strong>2<\/strong> spools on hand/);
    assert.match(el('spool-count').innerHTML, /1 low/);
    assert.equal(el('block-detail-spools').innerHTML, '2 · 0.53 KG · 1 LOW<span class="id">A</span>');
    assert.ok(el('block-detail-spools').classList.contains('active-info'));
    assert.equal(grid.kids.length, 2);
  });

  it('renders low-stock card with bar, tag and "of N g"', () => {
    put([S({ remainingGrams: 30 })]);
    renderSpools();
    const h = card(0).innerHTML;
    assert.match(h, /stock-bar low/);
    assert.match(h, /low-tag/);
    assert.match(h, /30g<\/strong>/);
    assert.match(h, /of 1000g/);
    assert.match(h, /width: 3\.0%/);
    assert.match(h, /\$20\.00/);
  });

  it('full spool has no low tag and no "of" suffix; singular count', () => {
    put([S({ remainingGrams: 1000 })]);
    renderSpools();
    const h = card(0).innerHTML;
    assert.doesNotMatch(h, /low-tag/);
    assert.doesNotMatch(h, /stock-bar low/);
    assert.doesNotMatch(h, /of 1000g/);
    assert.match(el('spool-count').innerHTML, /<strong>1<\/strong> spool on hand/);
    assert.doesNotMatch(el('spool-count').innerHTML, /low/);
  });

  it('fills name, material (default Other), grams and notes as text', () => {
    put([S({ name: '<b>x</b>', material: '', notes: 'dry box' })]);
    renderSpools();
    const c = card(0);
    assert.equal(c.byClass['spool-name'].textContent, '<b>x</b>');
    assert.equal(c.byClass['material-badge'].textContent, 'Other');
    assert.equal(c.byClass['spool-meta-grams'].textContent, '1000g spool');
    assert.equal(c.byClass['spool-meta-notes'].textContent, '· dry box');
    assert.doesNotMatch(c.innerHTML, /<b>x<\/b>/);
  });

  it('escapes a hostile swatch colour', () => {
    put([S({ color: '"><script>x</script>' })]);
    renderSpools();
    assert.doesNotMatch(card(0).innerHTML, /<script>/);
    assert.match(card(0).innerHTML, /background: #e7decd/);
  });

  it('adds the forecast text from the last 30 days of archive use', () => {
    put([S({ id: 7, remainingGrams: 500 })]);
    localStorage.setItem(HISTORY_KEY, JSON.stringify([
      { id: Date.now() - 10 * 86400000, filaments: [{ spoolId: 7, grams: 100 }] },
    ]));
    renderSpools();
    assert.match(card(0).innerHTML, /<span class="forecast">· ~50d at current use<\/span>/);
  });

  it('omits forecast with no history', () => {
    put([S()]);
    renderSpools();
    assert.doesNotMatch(card(0).innerHTML, /forecast/);
  });
});

describe('mutation-hardening', () => {
  it('stock at exactly the low threshold is not low', () => {
    put([S({ remainingGrams: 50 })]);
    renderSpools();
    assert.doesNotMatch(el('spool-count').innerHTML, /low/);
    assert.doesNotMatch(card(0).innerHTML, /low-tag/);
    assert.doesNotMatch(card(0).innerHTML, /stock-bar low/);
    assert.equal(el('block-detail-spools').innerHTML, '1 · 0.05 KG<span class="id">A</span>');
  });

  it('caps the stock bar at 100% when remaining exceeds the spool weight', () => {
    put([S({ spoolGrams: 500, remainingGrams: 800 })]);
    renderSpools();
    assert.match(card(0).innerHTML, /width: 100\.0%/);
  });

  it('edit click after add mode leaves add mode and opens the edit form', async () => {
    put([S()]);
    renderSpools();
    await fire('spool-add-btn', 'click');
    assert.equal(form().byId['sf-save'] !== undefined, true);
    await btn('edit', 1).fire('click');
    assert.equal(getEditingSpoolId(), 1);
    assert.match(form().innerHTML, /Save changes/);
    // saving/cancelling the edit must not fall back to the add form
    await form().byId['sf-cancel'].fire('click');
    assert.equal(formBox.firstChild, null);
  });

  it('delete re-renders the filament rows on the Estimate sheet', async () => {
    put([S()]);
    renderSpools();
    el('filaments').innerHTML = 'stale';
    await btn('del-spool', 1).fire('click');
    assert.equal(el('filaments').innerHTML, '');
  });
});

describe('delete handler', () => {
  it('keeps the spool when confirm is declined', async () => {
    put([S()]);
    renderSpools();
    confirmAnswer = false;
    await btn('del-spool', 1).fire('click');
    assert.equal(spools().length, 1);
  });

  it('removes only that spool, re-renders and logs activity in cloud mode', async () => {
    enterCloudMode();
    put([S({ id: 1 }), S({ id: 2, name: 'Keep' })]);
    renderSpools();
    let asked = '';
    globalThis.confirm = m => { asked = m; return true; };
    await btn('del-spool', 1).fire('click');
    assert.equal(asked, 'Delete spool "Black PLA"?');
    assert.deepEqual(spools().map(s => s.id), [2]);
    assert.equal(grid.kids.length, 1);
    assert.deepEqual(activity, ['deleted spool "Black PLA"']);
  });

  it('closes the edit form of the spool being deleted', async () => {
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    assert.equal(getEditingSpoolId(), 1);
    await btn('del-spool', 1).fire('click');
    assert.equal(getEditingSpoolId(), null);
    assert.equal(formBox.firstChild, null);
  });
});

// Ids of the fields in a form that no <label for> names.
const unnamed = html => [...html.matchAll(/<(?:input|select|textarea)\b[^>]*\bid="([^"]+)"/g)]
  .map(m => m[1]).filter(id => !new RegExp(`<label\\b[^>]*\\bfor="${id}"`).test(html));

describe('edit form', () => {
  it('opens prefilled for the clicked spool', async () => {
    put([S({ id: 3, name: 'Quote "q"', material: 'PETG', color: '#ff0000', costPerKg: 31.5, spoolGrams: 750, remainingGrams: 200, notes: 'n' })]);
    renderSpools();
    await btn('edit', 3).fire('click');
    const f = form();
    assert.equal(getEditingSpoolId(), 3);
    assert.match(card(0).className, /editing/);
    assert.equal(f.byId['sf-name'].value, 'Quote "q"');
    assert.match(f.innerHTML, /value="Quote &quot;q&quot;"/);
    assert.equal(f.byId['sf-material'].value, 'PETG');
    assert.equal(f.byId['sf-color'].value, '#ff0000');
    assert.equal(f.byId['sf-cost'].value, '31.5');
    assert.equal(f.byId['sf-spool-grams'].value, '750');
    assert.equal(f.byId['sf-remaining'].value, '200');
    assert.match(f.innerHTML, /Save changes/);
    assert.match(f.innerHTML, /Refill to 750g/);
    assert.doesNotMatch(f.className, /adding/);
  });

  it('names the chosen currency beside the cost', async t => {
    setCurrencySymbol('€');
    t.after(() => setCurrencySymbol(''));
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    assert.match(form().innerHTML, /<span class="suffix"><span class="cur">€<\/span> \/ kg<\/span>/);
    assert.doesNotMatch(form().innerHTML, /\$/);
  });

  it('refill button sets remaining to the spool weight field', async () => {
    put([S({ remainingGrams: 100 })]);
    renderSpools();
    await btn('edit', 1).fire('click');
    form().byId['sf-spool-grams'].value = '900';
    await form().byId['sf-refill'].fire('click');
    assert.equal(form().byId['sf-remaining'].value, '900');
  });

  it('keeps the open form across a re-render', async () => {
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    const f = form();
    f.byId['sf-name'].value = 'typed';
    renderSpools();
    assert.equal(form(), f);
    assert.equal(form().byId['sf-name'].value, 'typed');
  });

  it('save with more remaining logs a refill entry and updates fields', async () => {
    put([S({ remainingGrams: 100, refillHistory: [] })]);
    renderSpools();
    await btn('edit', 1).fire('click');
    const f = form();
    f.byId['sf-name'].value = '  Renamed  ';
    f.byId['sf-material'].value = 'ABS';
    f.byId['sf-cost'].value = '-5';
    f.byId['sf-remaining'].value = '600';
    f.byId['sf-notes'].value = ' note ';
    await f.byId['sf-save'].fire('click');
    const [s] = spools();
    assert.equal(s.id, 1);
    assert.equal(s.name, 'Renamed');
    assert.equal(s.material, 'ABS');
    assert.equal(s.costPerKg, 0);
    assert.equal(s.remainingGrams, 600);
    assert.equal(s.notes, 'note');
    assert.equal(s.refillHistory.length, 1);
    assert.equal(s.refillHistory[0].grams, 500);
    assert.equal(s.refillHistory[0].afterGrams, 600);
    assert.equal(s.refillHistory[0].op, 'refill');
    assert.equal(el('toast').textContent, 'Spool updated');
    assert.equal(getEditingSpoolId(), null);
    assert.equal(formBox.firstChild, null);
  });

  it('a gram or less more is logged as typed, not as a refill', async () => {
    put([S({ remainingGrams: 100 })]);
    renderSpools();
    await btn('edit', 1).fire('click');
    form().byId['sf-remaining'].value = '100.5';
    await form().byId['sf-save'].fire('click');
    assert.deepEqual(spools()[0].refillHistory.map(({ date, ...line }) => line), [{ op: 'edit', grams: 0.5, afterGrams: 100.5 }]);
  });

  it('save without a name toasts an error and writes nothing', async () => {
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    form().byId['sf-name'].value = '   ';
    await form().byId['sf-save'].fire('click');
    assert.equal(el('toast').textContent, 'Spool name required');
    assert.ok(el('toast').classList.contains('error'));
    assert.equal(spools()[0].name, 'Black PLA');
    assert.ok(form());
  });

  it('an emptied Remaining is refused, and 0 is an empty spool', async () => {
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    const left = form().byId['sf-remaining'];
    for (const [value, badInput] of [['', false], ['', true]]) { // Firefox hands over '' for text too
      left.value = value;
      left.validity = { badInput };
      await left.fire('input');
      await form().byId['sf-save'].fire('click');
      assert.equal(el('toast').textContent, 'Type how much is left on the spool, or 0 if it is empty.');
      assert.ok(el('toast').classList.contains('error'));
      assert.deepEqual(spools(), [S()]);
    }
    left.value = '0';
    left.validity = { badInput: false };
    await left.fire('input');
    await form().byId['sf-save'].fire('click');
    assert.equal(spools()[0].remainingGrams, 0);
    assert.equal(form(), null);
  });

  it('a spool deleted while its form is open is not "updated"', async () => {
    enterCloudMode();
    put([S(), S({ id: 2, name: 'Other' })]);
    renderSpools();
    await btn('edit', 1).fire('click');
    put([S({ id: 2, name: 'Other' })]); // in another tab, or by a group member
    await form().byId['sf-save'].fire('click');
    assert.equal(el('toast').textContent, 'That spool was deleted in the meantime, so nothing was saved.');
    assert.ok(el('toast').classList.contains('error'));
    assert.deepEqual(spools(), [S({ id: 2, name: 'Other' })]);
    assert.equal(form(), null);
    assert.deepEqual(activity, []);
    assert.deepEqual(pushed, []);
  });

  it('logs the update to the group activity feed', async () => {
    enterCloudMode();
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    await form().byId['sf-save'].fire('click');
    assert.deepEqual(activity, ['updated spool "Black PLA"']);
  });

  it('history button toggles a reversed list panel', async () => {
    const day = new Date(2026, 0, 5).getTime();
    put([S({ refillHistory: [
      { date: day, grams: 100, afterGrams: 300, op: 'refill' },
      { date: day, grams: 50.5, afterGrams: 350.5, op: 'refill', note: '<i>x</i>' },
    ] })]);
    renderSpools();
    await btn('edit', 1).fire('click');
    const f = form();
    assert.match(f.innerHTML, /aria-expanded="false"[^>]*>History<\/button>/);
    f.byId['sf-history-panel'].style.display = 'none'; // as in the form's inline style
    await f.byId['sf-history'].fire('click');
    assert.equal(f.byId['sf-history-panel'].style.display, '');
    assert.equal(f.byId['sf-history'].attrs['aria-expanded'], 'true');
    const html = f.byId['sf-history-list'].innerHTML;
    assert.ok(html.indexOf('50.5g') < html.indexOf('100.0g'), 'newest first');
    assert.match(html, /\+100\.0g · → 300\.0g/);
    assert.match(html, /&lt;i&gt;x&lt;\/i&gt;/);
    await f.byId['sf-history'].fire('click');
    assert.equal(f.byId['sf-history-panel'].style.display, 'none');
    assert.equal(f.byId['sf-history'].attrs['aria-expanded'], 'false');
  });

  it('shows no history button when nothing was logged', async () => {
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    assert.equal(form().byId['sf-history'], undefined);
  });

  it('cancel closes the form without saving', async () => {
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    form().byId['sf-name'].value = 'changed';
    await form().byId['sf-cancel'].fire('click');
    assert.equal(getEditingSpoolId(), null);
    assert.equal(formBox.firstChild, null);
    assert.equal(spools()[0].name, 'Black PLA');
  });
});

describe('weighing a spool, and the log of its count (B50)', () => {
  const open = async (over = {}) => {
    if (form()) await form().byId['sf-cancel'].fire('click'); // an open form would be kept
    put([S(over)]);
    renderSpools();
    await btn('edit', 1).fire('click');
    return form();
  };
  const type = async (f, id, value, ev = 'input') => { f.byId[id].value = value; await f.byId[id].fire(ev); };
  const weigh = async (f, scale, tare) => { await type(f, 'sf-scale', scale); await type(f, 'sf-tare', tare); };
  const save = f => f.byId['sf-save'].fire('click');
  const remaining = f => Number(f.byId['sf-remaining'].value);
  const note = f => f.byId['sf-weigh-note'];
  const lines = (i = 0) => spools()[i].refillHistory.map(({ date, ...line }) => line);
  const print = { date: 5, op: 'print', grams: -100, afterGrams: 700, note: 'Bracket', entry: 9 };

  it('a reading fills Remaining, and saving logs it', async () => {
    const f = await open({ remainingGrams: 460 });
    assert.match(note(f).textContent, /^Optional\. /);
    await weigh(f, '612', '190');
    assert.equal(remaining(f), 422);
    assert.equal(note(f).textContent, '422 g left, 38 g less than the count.');
    assert.equal(note(f).className, 'spool-weigh-note');
    const before = Date.now();
    await save(f);
    assert.equal(spools()[0].remainingGrams, 422);
    assert.deepEqual(lines(), [{ op: 'weigh', tare: 190, note: 'scale 612 g, empty 190 g', grams: -38, afterGrams: 422 }]);
    assert.ok(spools()[0].refillHistory[0].date >= before);
    assert.equal(el('toast').textContent, 'Spool updated');
  });

  it('a weighing that finds the same count is logged too', async () => {
    const f = await open({ remainingGrams: 422 });
    await weigh(f, '612', '190');
    await save(f);
    assert.deepEqual(lines().map(l => [l.op, l.grams, l.afterGrams]), [['weigh', 0, 422]]);
  });

  it('fills in the empty weight of the last weighing', async () => {
    const at = tare => ({ date: 5, op: 'weigh', grams: 0, afterGrams: 1, tare });
    assert.equal((await open({ refillHistory: [at(250), at(190), print] })).byId['sf-tare'].value, '190');
    assert.equal((await open({ refillHistory: [at(0)] })).byId['sf-tare'].value, '0');
    assert.equal((await open({ refillHistory: [print] })).byId['sf-tare'].value, '');
    const f = await open({ refillHistory: [at('"><img src=x>')] });
    assert.equal(f.byId['sf-tare'].value, '0');
    assert.doesNotMatch(f.innerHTML, /<img/);
  });

  it('shows an error only when the entry is finished', async () => {
    const f = await open({ remainingGrams: 460 });
    await type(f, 'sf-tare', '190');
    await type(f, 'sf-scale', '6');
    assert.match(note(f).textContent, /^Optional\. /);
    assert.doesNotMatch(note(f).className, /warn/);
    assert.equal(remaining(f), 460);
    await f.byId['sf-scale'].fire('change');
    assert.match(note(f).textContent, /less than the empty spool weighs/);
    assert.match(note(f).className, /warn/);
    await type(f, 'sf-scale', '612');
    assert.equal(note(f).textContent, '422 g left, 38 g less than the count.');
    assert.doesNotMatch(note(f).className, /warn/);
  });

  it('does not save a reading that cannot be right', async () => {
    for (const [scale, tare, why] of [['100', '190', /less than the empty spool/], ['612', '', /empty spool weighs too/]]) {
      const f = await open({ remainingGrams: 460 });
      await weigh(f, scale, tare);
      await save(f);
      assert.match(el('toast').textContent, why);
      assert.ok(el('toast').classList.contains('error'));
      assert.equal(spools()[0].remainingGrams, 460);
      assert.deepEqual(lines(), []);
      assert.equal(form(), f, 'the form stays open');
    }
  });

  it('text that Firefox hands over as blank is refused, not taken as blank', async () => {
    const f = await open({ remainingGrams: 460 });
    f.byId['sf-scale'].validity = { badInput: true };
    await type(f, 'sf-scale', '');
    await save(f);
    assert.match(el('toast').textContent, /plain numbers/);
    assert.equal(spools()[0].remainingGrams, 460);
    assert.ok(form());
  });

  it('more than a full spool warns and is saved', async () => {
    const f = await open({ remainingGrams: 460 });
    await weigh(f, '1230', '190');
    assert.match(note(f).textContent, /more than a full spool holds \(1000 g\)/);
    assert.match(note(f).className, /warn/);
    await save(f);
    assert.equal(spools()[0].remainingGrams, 1040);
    assert.equal(lines()[0].grams, 580);
  });

  it('the last thing typed wins', async () => {
    let f = await open();
    await weigh(f, '612', '190');
    await type(f, 'sf-remaining', '500');
    assert.equal(f.byId['sf-scale'].value, '');
    assert.match(note(f).textContent, /^Optional\. /);
    await save(f);
    assert.deepEqual(lines(), [{ op: 'edit', grams: -300, afterGrams: 500 }]);

    f = await open();
    await type(f, 'sf-remaining', '500');
    await weigh(f, '612', '190');
    assert.equal(remaining(f), 422);
    await type(f, 'sf-scale', '');
    assert.equal(remaining(f), 500, 'a cleared reading gives back what was typed');
    await weigh(f, '612', '190');
    await f.byId['sf-refill'].fire('click');
    assert.equal(f.byId['sf-scale'].value, '');
    await save(f);
    assert.deepEqual(lines(), [{ op: 'refill', grams: 200, afterGrams: 1000 }]);
  });

  it('a new spool can be weighed when it is added', async () => {
    await fire('spool-add-btn', 'click');
    const f = form();
    f.byId['sf-name'].value = 'Half used';
    await weigh(f, '612', '190');
    assert.equal(remaining(f), 422);
    assert.equal(note(f).textContent, '422 g left.');
    await type(f, 'sf-spool-grams', '400');
    assert.equal(remaining(f), 422);
    assert.match(note(f).textContent, /more than a full spool holds \(400 g\)/);
    await type(f, 'sf-spool-grams', '750');
    assert.equal(note(f).textContent, '422 g left.');
    await save(f);
    assert.equal(spools()[0].spoolGrams, 750);
    assert.equal(spools()[0].remainingGrams, 422);
    assert.deepEqual(lines(), [{ op: 'weigh', tare: 190, note: 'scale 612 g, empty 190 g', grams: 0, afterGrams: 422 }]);
  });

  it('the full weight does not touch Remaining of a spool that exists', async () => {
    const f = await open({ remainingGrams: 460 });
    await type(f, 'sf-spool-grams', '750');
    assert.equal(remaining(f), 460);
  });

  it('a count typed lower is logged, after the older lines', async () => {
    const f = await open({ remainingGrams: 700, refillHistory: [print] });
    await type(f, 'sf-remaining', '650.5');
    await save(f);
    const { date, ...first } = print;
    assert.deepEqual(lines(), [first, { op: 'edit', grams: -49.5, afterGrams: 650.5 }]);
  });

  it('a save that leaves the count alone logs nothing', async () => {
    const f = await open({ remainingGrams: 460.25 });
    f.byId['sf-name'].value = 'Renamed';
    await save(f);
    assert.equal(spools()[0].name, 'Renamed');
    assert.equal(spools()[0].remainingGrams, 460.25);
    assert.deepEqual(lines(), []);
  });

  describe('a print stamped while the form is open', () => {
    const stamped = () => put([S({ remainingGrams: 700, refillHistory: [print] })]);

    it('is kept when Remaining was not touched', async () => {
      const f = await open({ remainingGrams: 800 });
      stamped();
      f.byId['sf-name'].value = 'Renamed';
      await save(f);
      assert.equal(spools()[0].name, 'Renamed');
      assert.equal(spools()[0].remainingGrams, 700);
      assert.deepEqual(spools()[0].refillHistory, [print]);
    });

    it('is what a refill, a typed count and a weighing start from', async () => {
      let f = await open({ remainingGrams: 800 });
      stamped();
      await f.byId['sf-refill'].fire('click');
      await save(f);
      assert.deepEqual(lines().slice(1), [{ op: 'refill', grams: 300, afterGrams: 1000 }]);

      f = await open({ remainingGrams: 800 });
      stamped();
      await type(f, 'sf-remaining', '800'); // the number it showed, but typed
      await save(f);
      assert.equal(spools()[0].remainingGrams, 800);
      assert.deepEqual(lines().slice(1), [{ op: 'refill', grams: 100, afterGrams: 800 }]);

      f = await open({ remainingGrams: 800 });
      stamped();
      await weigh(f, '880', '190');
      assert.equal(note(f).textContent, '690 g left, 10 g less than the count.');
      await save(f);
      assert.deepEqual(lines().slice(1).map(l => [l.op, l.grams, l.afterGrams]), [['weigh', -10, 690]]);
    });

    it('is in the history when it is opened after that', async () => {
      const refill = { date: 1, op: 'refill', grams: 100, afterGrams: 800 };
      const f = await open({ refillHistory: [refill] });
      put([S({ remainingGrams: 700, refillHistory: [refill, print] })]);
      f.byId['sf-history-panel'].style.display = 'none';
      await f.byId['sf-history'].fire('click');
      assert.match(f.byId['sf-history-list'].innerHTML, /Print · -100\.0g · → 700\.0g · Bracket/);
    });
  });

  it('the history names each kind of change, with its sign', async () => {
    const day = new Date(2026, 0, 5).getTime();
    const at = (op, grams, afterGrams, more = {}) => ({ date: day, op, grams, afterGrams, ...more });
    const f = await open({ refillHistory: [
      at('refill', 200, 1000), at('weigh', -38, 422, { tare: 190, note: 'scale 612 g, empty 190 g' }), at('edit', -0.04, 421.96),
      at('print', -100, 322, { note: '<b>Vase</b>', entry: 9 }), at('return', 100, 422, { note: 7 }),
      at('constructor', 1, 2), at('<i>', 1, 2), {}, null,
    ] });
    f.byId['sf-history-panel'].style.display = 'none';
    await f.byId['sf-history'].fire('click');
    const html = f.byId['sf-history-list'].innerHTML;
    const when = new Date(day).toLocaleDateString();
    const rows = html.split('<div>').slice(1).map(r => r.replace('</div>', '').trim()).reverse();
    assert.deepEqual(rows.slice(0, 7), [
      `${when} · Refill · +200.0g · → 1000.0g`,
      `${when} · Weighed · -38.0g · → 422.0g · scale 612 g, empty 190 g`,
      `${when} · Typed · 0.0g · → 422.0g`,
      `${when} · Print · -100.0g · → 322.0g · &lt;b&gt;Vase&lt;/b&gt;`,
      `${when} · Put back · +100.0g · → 422.0g · 7`,
      `${when} · Change · +1.0g · → 2.0g`,
      `${when} · Change · +1.0g · → 2.0g`,
    ]);
    assert.equal(rows.length, 9);
  });
});

describe('add form and initSpoolsUI', () => {
  it('names every field, adding and editing (B47)', async () => {
    put([S({ id: 1 })]);
    renderSpools();
    await btn('edit', 1).fire('click');
    assert.ok(form().innerHTML.includes('id="sf-name"'));
    assert.deepEqual(unnamed(form().innerHTML), []);
    await form().byId['sf-cancel'].fire('click');
    await fire('spool-add-btn', 'click');
    assert.ok(form().innerHTML.includes('id="sf-name"'));
    assert.deepEqual(unnamed(form().innerHTML), []);
  });
  it('add button opens a blank form with defaults', async () => {
    await fire('spool-add-btn', 'click');
    const f = form();
    assert.match(f.className, /adding/);
    assert.match(f.innerHTML, /Add spool/);
    assert.doesNotMatch(f.innerHTML, /sf-refill/);
    assert.equal(f.byId['sf-name'].value, '');
    assert.equal(f.byId['sf-material'].value, 'PLA');
    assert.equal(f.byId['sf-cost'].value, '25');
    assert.equal(f.byId['sf-spool-grams'].value, '1000');
    assert.equal(f.byId['sf-remaining'].value, '1000');
    assert.doesNotMatch(grid.innerHTML, /Empty inventory/);
  });

  it('uses the default filament cost setting', async () => {
    settings.filamentCost = '32';
    await fire('spool-add-btn', 'click');
    assert.equal(form().byId['sf-cost'].value, '32');
  });

  it('a second click while adding keeps the same form', async () => {
    await fire('spool-add-btn', 'click');
    const f = form();
    f.byId['sf-name'].value = 'half typed';
    await fire('spool-add-btn', 'click');
    assert.equal(form(), f);
    assert.equal(form().byId['sf-name'].value, 'half typed');
  });

  it('add button while editing switches to the add form', async () => {
    put([S()]);
    renderSpools();
    await btn('edit', 1).fire('click');
    await fire('spool-add-btn', 'click');
    assert.equal(getEditingSpoolId(), null);
    assert.match(form().className, /adding/);
  });

  it('spool weight input mirrors into remaining on add only', async () => {
    await fire('spool-add-btn', 'click');
    const f = form();
    f.byId['sf-spool-grams'].value = '750';
    await f.byId['sf-spool-grams'].fire('input');
    assert.equal(f.byId['sf-remaining'].value, '750');
  });

  it('a count typed on a new spool stays when the full weight comes after it', async () => {
    await fire('spool-add-btn', 'click');
    const f = form(), full = f.byId['sf-spool-grams'], left = f.byId['sf-remaining'];
    const type = async (field, value) => { field.value = value; await field.fire('input'); };
    await type(left, '400');
    await type(full, '750');
    assert.equal(left.value, '400');
    await type(left, ''); // emptied again: it follows the full weight as before
    for (const v of ['5', '50', '500']) await type(full, v);
    assert.equal(left.value, '500');
  });

  it('save adds a normalised spool with empty refill history', async () => {
    enterCloudMode();
    await fire('spool-add-btn', 'click');
    const f = form();
    f.byId['sf-name'].value = ' New spool ';
    f.byId['sf-cost'].value = '-3';
    f.byId['sf-spool-grams'].value = '0';
    f.byId['sf-remaining'].value = '-20';
    f.byId['sf-notes'].value = '';
    await f.byId['sf-save'].fire('click');
    const list = spools();
    assert.equal(list.length, 1);
    assert.equal(list[0].name, 'New spool');
    assert.equal(list[0].costPerKg, 0);
    assert.equal(list[0].spoolGrams, 1000);
    assert.equal(list[0].remainingGrams, 0);
    assert.deepEqual(list[0].refillHistory, []);
    assert.equal(typeof list[0].id, 'number');
    assert.equal(el('toast').textContent, 'Spool added');
    assert.equal(formBox.firstChild, null);
    assert.equal(grid.kids.length, 1);
    assert.deepEqual(activity, ['added spool "New spool"']);
    assert.deepEqual(pushed, [`groups/g1/spools/${list[0].id}`]);
  });

  it('add keeps existing spools', async () => {
    put([S({ id: 5 })]);
    await fire('spool-add-btn', 'click');
    form().byId['sf-name'].value = 'Second';
    await form().byId['sf-save'].fire('click');
    assert.deepEqual(spools().map(s => s.name), ['Black PLA', 'Second']);
  });

  it('cancel on the add form closes it and shows the empty state', async () => {
    await fire('spool-add-btn', 'click');
    await form().byId['sf-cancel'].fire('click');
    assert.equal(formBox.firstChild, null);
    assert.match(grid.innerHTML, /Empty inventory/);
    assert.deepEqual(spools(), []);
  });
});

describe('spool details and stock value (B22)', () => {
  const ymdAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  it('totals stock value in the count line and shows value left per card', () => {
    put([S({ id: 1, costPerKg: 20, remainingGrams: 500 }), S({ id: 2, name: 'Red', costPerKg: 30, remainingGrams: 250 })]);
    renderSpools();
    assert.match(el('spool-count').innerHTML, /<span class="stock-value">\$17\.50 in stock<\/span>/);
    assert.match(card(0).innerHTML, /<div class="spool-value">\$10\.00 left<\/div>/);
    assert.match(card(1).innerHTML, /\$7\.50 left/);
  });

  it('leaves the value out when nothing is worth anything', () => {
    put([S({ costPerKg: 0 })]);
    renderSpools();
    assert.doesNotMatch(el('spool-count').innerHTML, /in stock/);
    assert.doesNotMatch(card(0).innerHTML, /spool-value/);
  });

  it('shows vendor, location and dried age as text', () => {
    put([S({ vendor: '<b>Poly</b>', location: 'Box A3', driedAt: ymdAgo(3) })]);
    renderSpools();
    assert.equal(card(0).byClass['spool-details'].textContent, '<b>Poly</b> · at Box A3 · dried 3 days ago');
    assert.equal(daysSince(ymdAgo(0)), 0);
  });

  it('form prefills and saves the details; a bad date is dropped', async () => {
    enterCloudMode();
    put([S({ vendor: 'Old', purchasedAt: '2026-01-02' })]);
    renderSpools();
    await btn('edit', 1).fire('click');
    const f = form();
    assert.equal(f.byId['sf-vendor'].value, 'Old');
    assert.equal(f.byId['sf-purchased'].value, '2026-01-02');
    f.byId['sf-vendor'].value = '  Prusament  ';
    f.byId['sf-location'].value = 'x'.repeat(150);
    f.byId['sf-purchased'].value = '';
    f.byId['sf-dried'].value = '12/03/2026';
    await f.byId['sf-save'].fire('click');
    const sp = spools()[0];
    assert.equal(sp.vendor, 'Prusament');
    assert.equal(sp.location.length, 100);
    assert.equal(sp.purchasedAt, '');
    assert.equal('driedAt' in sp, false);
  });

  it('a new spool with no details stores none of the detail keys', async () => {
    await fire('spool-add-btn', 'click');
    form().byId['sf-name'].value = 'New';
    await form().byId['sf-save'].fire('click');
    const sp = spools()[0];
    for (const k of ['vendor', 'location', 'purchasedAt', 'driedAt']) assert.equal(k in sp, false, k);
  });
});
