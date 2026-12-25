// Extra coverage for ui.js, activity.js, onboarding.js and help.js.
import { test, describe, before, after, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { el, fire, elHandlers, docHandlers, resetElListeners } from './helpers/env.js';
import { resetApp, setPrinters, enterCloudMode } from './helpers/reset.js';
import { SPOOLS_KEY } from '../printpricer/js/state.js';
import {
  toast, toastWithUndo, openPicker, closePicker, initPickerOverlay,
  initTabs, switchToPane, activePane, onPaneShow, updateSyncIndicator, openPrintSheet,
  initCommaNote, initFieldHints,
} from '../printpricer/js/ui.js';
import { renderActivity } from '../printpricer/js/activity.js';
import {
  onboardingComplete, markOnboardingComplete, maybeShowOnboarding, initOnboarding,
} from '../printpricer/js/onboarding.js';
import { initHelp } from '../printpricer/js/help.js';

const realCreate = document.createElement;
const realQSA = document.querySelectorAll;
const realQS = document.querySelector;
const has = (id, c) => el(id).classList.contains(c);

/** A detached element whose querySelector returns per-selector children and which records clicks. */
function richEl() {
  const kids = {};
  const e = realCreate('x');
  e.className = '';
  e.querySelector = sel => (kids[sel] ??= realCreate('kid'));
  e.kids = kids;
  const handlers = [];
  e.addEventListener = (t, fn) => { if (t === 'click') handlers.push(fn); };
  e.clickAll = () => handlers.forEach(fn => fn({ stopPropagation() {} }));
  return e;
}

before(() => mock.timers.enable({ apis: ['setTimeout'] }));
after(() => mock.timers.reset());

beforeEach(() => {
  resetApp();
  resetElListeners();
  document.createElement = realCreate;
  document.querySelectorAll = realQSA;
  document.querySelector = realQS;
});
afterEach(() => {
  document.createElement = realCreate;
  document.querySelectorAll = realQSA;
  document.querySelector = realQS;
});

describe('toast', () => {
  test('plain toast shows, sets text, and hides after 1800 ms', () => {
    toast('Saved');
    assert.equal(el('toast').textContent, 'Saved');
    assert.ok(has('toast', 'show'));
    assert.ok(!has('toast', 'error'));
    mock.timers.tick(1799);
    assert.ok(has('toast', 'show'));
    mock.timers.tick(1);
    assert.ok(!has('toast', 'show'));
  });

  test('B51: a plain toast can be given more time', () => {
    toast('Saved', false, 4000);
    mock.timers.tick(3999);
    assert.ok(has('toast', 'show'));
    mock.timers.tick(1);
    assert.ok(!has('toast', 'show'));
  });

  test('a second toast restarts the hide timer', () => {
    toast('one');
    mock.timers.tick(1500);
    toast('two');
    mock.timers.tick(1500);
    assert.ok(has('toast', 'show'), 'first timer must have been cancelled');
    mock.timers.tick(300);
    assert.ok(!has('toast', 'show'));
  });

  test('error toast is sticky until clicked', async () => {
    const orig = console.error; const logged = [];
    console.error = (...a) => logged.push(a);
    try { toast('Boom', true); } finally { console.error = orig; }
    assert.deepEqual(logged, [['[toast]', 'Boom']]);
    assert.ok(has('toast', 'error'));
    mock.timers.tick(60000);
    assert.ok(has('toast', 'show'), 'error toast must not auto-hide');
    await fire('toast', 'click');
    assert.ok(!has('toast', 'show'));
  });

  test('a normal toast after an error removes the click handler and error class', () => {
    const orig = console.error; console.error = () => {};
    try { toast('Boom', true); } finally { console.error = orig; }
    assert.equal(elHandlers('toast', 'click').length, 1);
    toast('ok');
    assert.equal(elHandlers('toast', 'click').length, 0);
    assert.ok(!has('toast', 'error'));
  });
});

describe('toastWithUndo', () => {
  test('shows an Undo button; click runs undoFn once and closes', () => {
    let calls = 0;
    toastWithUndo('Deleted', () => { calls++; });
    assert.ok(has('toast', 'show') && has('toast', 'undo'));
    assert.equal(el('toast').innerHTML, '');
    const btnHandlers = elHandlers('button', 'click');
    assert.equal(btnHandlers.length, 1);
    let stopped = false;
    btnHandlers[0]({ stopPropagation() { stopped = true; } });
    assert.equal(calls, 1);
    assert.ok(stopped);
    assert.ok(!has('toast', 'show') && !has('toast', 'undo'));
  });

  test('B41: the button can say something else than Undo', () => {
    let btn;
    document.createElement = tag => { const e = realCreate(tag); if (tag === 'button') btn = e; return e; };
    toastWithUndo('Deleted', () => {}, 8000, 'Put it back');
    assert.equal(btn.textContent, 'Put it back');
    assert.equal(btn.title, 'Put it back (Alt+Z)');
    toastWithUndo('Deleted', () => {});
    assert.equal(btn.textContent, 'Undo');
    assert.equal(btn.title, 'Undo (Alt+Z)');
  });

  test('B41: a toast shown by undoFn stays up', () => {
    toastWithUndo('Deleted', () => toast('Restored'));
    elHandlers('button', 'click')[0]({ stopPropagation() {} });
    assert.ok(has('toast', 'show'), 'closing the undo toast must not take the new one with it');
    assert.ok(!has('toast', 'undo'));
    assert.equal(el('toast').textContent, 'Restored');
    mock.timers.tick(1800);
    assert.ok(!has('toast', 'show'));
  });

  test('undo fires within the window', () => {
    let calls = 0;
    toastWithUndo('x', () => { calls++; }, 3000);
    mock.timers.tick(2999);
    assert.ok(has('toast', 'show'));
    elHandlers('button', 'click')[0]({ stopPropagation() {} });
    assert.equal(calls, 1);
  });

  test('after the window the toast closes and undo no longer fires', () => {
    let calls = 0;
    toastWithUndo('x', () => { calls++; }, 3000);
    mock.timers.tick(3000);
    assert.ok(!has('toast', 'show') && !has('toast', 'undo'));
    elHandlers('button', 'click')[0]({ stopPropagation() {} });
    assert.equal(calls, 0);
  });

  test('default window is 5000 ms', () => {
    toastWithUndo('x', () => {});
    mock.timers.tick(4999);
    assert.ok(has('toast', 'show'));
    mock.timers.tick(1);
    assert.ok(!has('toast', 'show'));
  });

  test('a plain toast replaces a pending undo toast and cancels its timer', () => {
    toastWithUndo('x', () => {}, 1000);
    toast('hello');
    assert.ok(!has('toast', 'undo'));
    mock.timers.tick(1000);
    assert.ok(has('toast', 'show'), 'undo timer must be cleared; plain toast lasts 1800');
    mock.timers.tick(800);
    assert.ok(!has('toast', 'show'));
  });
});

describe('picker overlay', () => {
  function setup() {
    document.createElement = () => richEl();
    const children = [];
    el('picker-list').appendChild = c => children.push(c);
    return children;
  }

  test('openPicker renders items and shows overlay with title', () => {
    const children = setup();
    el('picker-list').innerHTML = 'stale';
    const head = realCreate('h3');
    document.querySelector = sel => (sel === '.picker-head h3' ? head : null);
    openPicker({
      title: 'Pick a spool',
      items: [
        { name: 'PLA Red', meta: '500 g', costLabel: '$20', swatchColor: '#f00', onPick() {} },
        { name: 'Printer A', accent: true, onPick() {} },
        { name: 'Printer B', onPick() {} },
      ],
    });
    assert.equal(head.textContent, 'Pick a spool');
    assert.equal(el('picker-list').innerHTML, '');
    assert.ok(has('picker-overlay', 'show'));
    assert.equal(children.length, 3);
    assert.equal(children[0].kids['.picker-name'].textContent, 'PLA Red');
    assert.equal(children[0].kids['.picker-meta'].textContent, '500 g');
    assert.equal(children[0].kids['.picker-cost'].textContent, '$20');
    assert.match(children[0].innerHTML, /background:#f00/);
    assert.equal(children[1].kids['.picker-cost'].textContent, '✓');
    assert.equal(children[1].kids['.picker-meta'].textContent, '');
    assert.equal(children[2].kids['.picker-cost'].textContent, '');
    assert.match(children[2].innerHTML, /var\(--paper-dim\)/);
  });

  test('clicking an item closes the picker then calls onPick', () => {
    const children = setup();
    const order = [];
    openPicker({
      title: 't',
      items: [{ name: 'A', onPick: () => order.push(['pick', has('picker-overlay', 'show')]) }],
    });
    assert.ok(has('picker-overlay', 'show'));
    children[0].clickAll();
    assert.deepEqual(order, [['pick', false]]);
    assert.ok(!has('picker-overlay', 'show'));
  });

  test('empty list with emptyMessage shows the message; without it nothing is added', () => {
    const children = setup();
    openPicker({ title: 't', items: [], emptyMessage: 'Nothing here' });
    assert.equal(children.length, 1);
    assert.equal(children[0].className, 'picker-empty');
    assert.equal(children[0].textContent, 'Nothing here');
    assert.ok(has('picker-overlay', 'show'));
    children.length = 0;
    openPicker({ title: 't', items: [] });
    assert.equal(children.length, 0);
  });

  test('closePicker hides the overlay', () => {
    el('picker-overlay').classList.add('show');
    closePicker();
    assert.ok(!has('picker-overlay', 'show'));
  });

  test('close button and backdrop click close; clicks inside the dialog do not', async () => {
    initPickerOverlay();
    el('picker-overlay').classList.add('show');
    await fire('picker-close', 'click');
    assert.ok(!has('picker-overlay', 'show'));

    el('picker-overlay').classList.add('show');
    await fire('picker-overlay', 'click', { target: { id: 'picker-list' } });
    assert.ok(has('picker-overlay', 'show'));
    await fire('picker-overlay', 'click', { target: { id: 'picker-overlay' } });
    assert.ok(!has('picker-overlay', 'show'));
  });

  test('Escape closes picker and an open account modal; other keys do nothing', () => {
    initPickerOverlay();
    const onKey = docHandlers('keydown').at(-1);
    el('picker-overlay').classList.add('show');
    el('account-modal').classList.add('show');
    onKey({ key: 'Enter' });
    assert.ok(has('picker-overlay', 'show') && has('account-modal', 'show'));
    onKey({ key: 'Escape' });
    assert.ok(!has('picker-overlay', 'show'));
    assert.ok(!has('account-modal', 'show'));
  });
});

describe('tabs', () => {
  function makeTabs(names) {
    const tabs = names.map(n => {
      const t = realCreate('tab');
      t.dataset = { pane: n };
      const hs = [];
      t.addEventListener = (type, fn) => { if (type === 'click') hs.push(fn); };
      t.click = () => hs.forEach(fn => fn({}));
      return t;
    });
    const panes = names.map(n => el('pane-' + n));
    document.querySelectorAll = sel => (sel === '.layer' ? tabs : sel === '.pane' ? panes : []);
    document.querySelector = sel => {
      if (sel === '.layer.active') return tabs.find(t => t.classList.contains('active')) || null;
      const m = /^\.layer\[data-pane="(.+)"\]$/.exec(sel);
      return m ? tabs.find(t => t.dataset.pane === m[1]) || null : null;
    };
    return { tabs, panes };
  }

  test('clicking a tab activates it and its pane, deactivating others', () => {
    const { tabs, panes } = makeTabs(['calc', 'spools', 'printers']);
    initTabs();
    tabs[0].classList.add('active'); panes[0].classList.add('active');
    tabs[1].click();
    assert.ok(tabs[1].classList.contains('active'));
    assert.ok(!tabs[0].classList.contains('active'));
    assert.ok(panes[1].classList.contains('active'));
    assert.ok(!panes[0].classList.contains('active'));
    assert.equal(activePane(), 'spools');
  });

  test('onPaneShow callback fires only for the shown pane; latest registration wins', () => {
    const { tabs } = makeTabs(['calc', 'spools', 'printers']);
    initTabs();
    const log = [];
    onPaneShow('spools', () => log.push('old'));
    onPaneShow('spools', () => log.push('spools'));
    onPaneShow('printers', () => log.push('printers'));
    tabs[1].click();
    assert.deepEqual(log, ['spools']);
    tabs[2].click();
    tabs[0].click(); // no handler registered for calc: must not throw
    assert.deepEqual(log, ['spools', 'printers']);
  });

  test('switchToPane clicks the matching tab; unknown pane is a no-op', () => {
    const { tabs } = makeTabs(['calc', 'products']);
    initTabs();
    switchToPane('products');
    assert.equal(activePane(), 'products');
    assert.ok(el('pane-products').classList.contains('active'));
    switchToPane('nope');
    assert.equal(activePane(), 'products');
    assert.ok(tabs[1].classList.contains('active'));
  });

  test('activePane is null when no tab is active', () => {
    makeTabs(['calc']);
    assert.equal(activePane(), null);
  });
});

describe('initCommaNote', () => {
  const NOTE = 'A comma does not work here. Use a point for decimals, like 1.5.';
  let beforeInput, input;
  const page = {};

  before(() => {
    initCommaNote();
    beforeInput = docHandlers('beforeinput').at(-1);
    input = docHandlers('input').at(-1);
  });
  beforeEach(() => {
    document.documentElement = { clientWidth: 800 };
    page.scrollX = globalThis.scrollX;
    page.scrollY = globalThis.scrollY;
    globalThis.scrollX = 0;
    globalThis.scrollY = 0;
    Object.assign(el('comma-note'), { textContent: '', offsetWidth: 240, offsetHeight: 40 });
  });
  afterEach(() => {
    delete document.documentElement;
    Object.assign(globalThis, page);
  });

  const makeField = (box = {}) => ({
    type: 'number', value: '', validity: { badInput: false },
    getBoundingClientRect: () => ({ left: 100, top: 200, bottom: 230, ...box }),
  });
  /** One key or one paste. `after` is the field once the browser took it; without it the browser drops the key. */
  function key(field, data, after) {
    beforeInput({ target: field, data });
    if (!after) return;
    field.value = after.value;
    field.validity.badInput = !!after.bad;
    input({ target: field });
  }
  const note = () => el('comma-note').textContent;

  // What each browser does with the comma was measured in Chrome 158 and Firefox 155.
  test('Chrome in English drops the comma: the next key brings the note, the value stays', () => {
    const f = makeField();
    key(f, '1', { value: '1' });
    key(f, ',');
    assert.equal(note(), '', 'the comma alone changed nothing yet');
    key(f, '5', { value: '15' });
    assert.equal(note(), NOTE);
    assert.equal(f.value, '15');
  });

  test('1,000 typed as a thousand is left at 1000', () => {
    const f = makeField();
    key(f, '1', { value: '1' });
    key(f, ',');
    for (const value of ['10', '100', '1000']) key(f, '0', { value });
    assert.equal(f.value, '1000');
    assert.equal(note(), NOTE);
  });

  test('Firefox in English keeps the comma and has no number: note at the next key', () => {
    for (const start of ['1', '']) {
      const f = makeField();
      el('comma-note').textContent = '';
      if (start) key(f, start, { value: start });
      key(f, ',', { value: '', bad: true });
      assert.equal(note(), '');
      key(f, '5', { value: '', bad: true });
      assert.equal(note(), NOTE, `"${start},5"`);
    }
  });

  test('no note where the comma works, also with a comma first', () => {
    const f = makeField();
    key(f, '1', { value: '1' });
    key(f, ',', { value: '1' });
    key(f, '5', { value: '1.5' });
    const g = makeField();
    key(g, ',', { value: '', bad: true }); // no number yet, right after the comma
    key(g, '5', { value: '.5' });
    assert.equal(note(), '');
  });

  test('text pasted in one go: note when the comma got lost', () => {
    key(makeField(), '12,5', { value: '12.5' });
    key(makeField(), '1234', { value: '1234' });
    assert.equal(note(), '');
    const f = makeField();
    key(f, '12,5', { value: '125' });
    assert.equal(note(), NOTE);
    assert.equal(f.value, '125');
  });

  test('text fields and keys without text are left alone', () => {
    const name = { ...makeField(), type: 'text' };
    key(name, 'PLA,', { value: 'PLA,' });
    key(name, 'x', { value: 'PLA,x' });
    const f = makeField();
    key(f, null, { value: '1' });
    key(f, undefined, { value: '' });
    assert.equal(note(), '');
  });

  test('one note per comma, gone after 6 seconds', () => {
    const f = makeField();
    key(f, ',');
    key(f, '5', { value: '5' });
    mock.timers.tick(5999);
    assert.equal(note(), NOTE);
    mock.timers.tick(1);
    assert.equal(note(), '');
    key(f, '0', { value: '50' });
    assert.equal(note(), '');
  });

  test('a comma in one field says nothing about the next field', () => {
    key(makeField(), ',');
    key(makeField(), '5', { value: '5' });
    assert.equal(note(), '');
  });

  test('switching tabs takes the note away', () => {
    const tab = realCreate('tab');
    tab.dataset = { pane: 'spools' };
    let click;
    tab.addEventListener = (type, fn) => { if (type === 'click') click = fn; };
    document.querySelectorAll = sel => (sel === '.layer' ? [tab] : []);
    initTabs();
    const f = makeField();
    key(f, ',');
    key(f, '5', { value: '5' });
    assert.equal(note(), NOTE);
    click();
    assert.equal(note(), '');
  });

  test('sits above the field, below it at the top of the window, inside the right edge', () => {
    const at = box => {
      const f = makeField(box);
      key(f, ',');
      key(f, '5', { value: '5' });
      const { left, top } = el('comma-note').style;
      return [left, top];
    };
    assert.deepEqual(at({}), ['100px', '152px']);                       // 200 - 40 - 8
    assert.deepEqual(at({ top: 30, bottom: 60 }), ['100px', '68px']);   // no room above
    assert.deepEqual(at({ left: 700 }), ['552px', '152px']);            // 800 - 240 - 8
    globalThis.scrollY = 500;
    assert.deepEqual(at({}), ['100px', '652px']);
  });
});

describe('initFieldHints (B55)', () => {
  const on = {};
  let used;   // what an Escape did besides closing the hint
  before(() => {
    initFieldHints();
    for (const type of ['keydown', 'keyup', 'pointerdown', 'focusin', 'focusout', 'beforeinput', 'input']) {
      on[type] = docHandlers(type).at(-1);
    }
  });
  beforeEach(() => { used = []; on.focusout({}); on.keyup({ key: 'Tab' }); });

  const makeBox = () => Object.assign(realCreate('div'), { dataset: { hint: 'Your time.' } });
  const makeField = (box, extra = {}) => ({ tagName: 'INPUT', type: 'text', closest: () => box, ...extra });
  const isOpen = box => box.classList.contains('hint-open');
  /** What a browser sends when the focus moves: by Tab, by a click, or by the app itself. */
  const move = (target, how) => {
    if (how === 'tab') on.keydown({ key: 'Tab', target: {} });
    if (how === 'click') on.pointerdown({ target });
    on.focusout({});
    on.focusin({ target });
    if (how === 'tab') on.keyup({ key: 'Tab', target });
  };
  const escape = target => on.keydown({
    key: 'Escape', target,
    stopPropagation: () => used.push('stopped'), preventDefault: () => used.push('prevented'),
  });

  test('opens the hint of the box when Tab reaches the field, for every kind of field', () => {
    for (const tagName of ['INPUT', 'SELECT', 'TEXTAREA']) {
      const box = makeBox();
      move(makeField(box, { tagName }), 'tab');
      assert.ok(isOpen(box), tagName);
    }
  });

  test('opens a hint that sits on the label of the field', () => {
    const label = makeBox();
    const plain = Object.assign(realCreate('label'), { dataset: {} });
    move(makeField(null, { labels: [plain, label] }), 'tab');
    assert.ok(isOpen(label));
    assert.ok(!isOpen(plain));
  });

  test('stays closed for a click, for a focus the app sets, and for a button', () => {
    const box = makeBox();
    move(makeField(box), 'click');
    assert.ok(!isOpen(box), 'click');
    move(makeField(box), 'app');
    assert.ok(!isOpen(box), 'app');
    move(makeField(box, { tagName: 'BUTTON' }), 'tab');
    assert.ok(!isOpen(box), 'button');
    // Enter on a button that opens a form and puts the focus in its first field.
    on.keydown({ key: 'Enter', target: {} });
    move(makeField(box), 'app');
    assert.ok(!isOpen(box), 'after Enter');
  });

  test('does nothing for a field without a hint', () => {
    move(makeField(null), 'tab');
    move(makeField(null, { labels: [] }), 'tab');
    escape(makeField(null));
    assert.deepEqual(used, []);
  });

  test('closes at the first character, also one the browser drops, and opens at the next Tab', () => {
    for (const type of ['beforeinput', 'input']) {
      const box = makeBox();
      const field = makeField(box);
      move(field, 'tab');
      on.keydown({ key: '1', target: field });
      assert.ok(isOpen(box), 'a key alone types nothing');
      on[type]({ target: field, data: '1' });
      assert.ok(!isOpen(box), type);
      move(makeField(null), 'tab');
      move(field, 'tab');
      assert.ok(isOpen(box), 'back again');
    }
  });

  test('closes when the field is left, and only one hint is open at a time', () => {
    const [a, b] = [makeBox(), makeBox()];
    move(makeField(a), 'tab');
    move(makeField(b), 'tab');
    assert.deepEqual([isOpen(a), isOpen(b)], [false, true]);
    on.focusout({});
    assert.ok(!isOpen(b));
  });

  test('Escape closes the hint alone; the next Escape goes on to a dialog', () => {
    const box = makeBox();
    const field = makeField(box);
    move(field, 'tab');
    escape(field);
    assert.ok(!isOpen(box));
    assert.deepEqual(used, ['stopped']);
    escape(field);
    assert.deepEqual(used, ['stopped']);
  });

  test('Escape with an open hint does not empty a search field', () => {
    const field = makeField(makeBox(), { type: 'search' });
    move(field, 'tab');
    escape(field);
    assert.deepEqual(used, ['stopped', 'prevented']);
    escape(field);
    assert.deepEqual(used, ['stopped', 'prevented']);
  });
});

describe('updateSyncIndicator', () => {
  test('missing element is tolerated', () => {
    const orig = document.getElementById;
    document.getElementById = () => null;
    try { updateSyncIndicator(3); } finally { document.getElementById = orig; }
    updateSyncIndicator(0); // reset lastPending for the next tests
  });

  test('pending > 0 shows the count; 0 after pending flashes synced then clears', () => {
    updateSyncIndicator(2);
    assert.equal(el('sync-indicator').textContent, ' · syncing 2');
    assert.ok(has('sync-indicator', 'pending') && !has('sync-indicator', 'complete'));
    updateSyncIndicator(0);
    assert.equal(el('sync-indicator').textContent, ' · synced ✓');
    assert.ok(has('sync-indicator', 'complete') && !has('sync-indicator', 'pending'));
    mock.timers.tick(1499);
    assert.equal(el('sync-indicator').textContent, ' · synced ✓');
    mock.timers.tick(1);
    assert.equal(el('sync-indicator').textContent, '');
    assert.ok(!has('sync-indicator', 'complete'));
  });

  test('a single pending write completing still shows the synced stamp', () => {
    updateSyncIndicator(1);
    updateSyncIndicator(0);
    assert.equal(el('sync-indicator').textContent, ' · synced ✓');
    assert.ok(has('sync-indicator', 'complete') && !has('sync-indicator', 'pending'));
    mock.timers.tick(1500);
  });

  test('new pending work cancels the synced flash timer', () => {
    updateSyncIndicator(1);
    updateSyncIndicator(0);
    updateSyncIndicator(4);
    mock.timers.tick(5000);
    assert.equal(el('sync-indicator').textContent, ' · syncing 4');
    assert.ok(has('sync-indicator', 'pending'));
    updateSyncIndicator(0);
  });

  test('0 when nothing was pending clears the text and classes', () => {
    updateSyncIndicator(1);
    updateSyncIndicator(0);
    mock.timers.tick(1500);
    el('sync-indicator').textContent = 'junk';
    el('sync-indicator').classList.add('pending', 'complete');
    updateSyncIndicator(0);
    assert.equal(el('sync-indicator').textContent, '');
    assert.ok(!has('sync-indicator', 'pending') && !has('sync-indicator', 'complete'));
  });
});

describe('renderActivity', () => {
  function capture() {
    document.createElement = () => richEl();
    const items = [];
    el('activity-list').appendChild = c => items.push(c);
    return items;
  }

  test('hidden when not in a group', () => {
    capture();
    renderActivity([{ email: 'a@b.c' }]);
    assert.equal(el('activity-wrap').style.display, 'none');
  });

  test('hidden when there are no events', () => {
    enterCloudMode();
    capture();
    renderActivity([]);
    assert.equal(el('activity-wrap').style.display, 'none');
  });

  test('renders items with who, action and formatted time', () => {
    enterCloudMode();
    const items = capture();
    el('activity-wrap').style.display = 'none';
    el('activity-list').innerHTML = 'stale';
    const ts = Date.UTC(2026, 5, 15, 12, 30);
    renderActivity([
      { timestamp: String(ts), email: 'a@b.c', action: 'added spool' },
      { timestamp: ts, uid: 'u9', action: 'x' },
      { timestamp: 0 },
    ]);
    assert.equal(el('activity-wrap').style.display, '');
    assert.equal(el('activity-list').innerHTML, '');
    assert.equal(items.length, 3);
    assert.equal(items[0].className, 'activity-item');
    assert.equal(items[0].kids['.activity-who'].textContent, 'a@b.c');
    assert.equal(items[0].kids['.activity-action'].textContent, 'added spool');
    assert.equal(items[0].kids['.activity-when'].textContent,
      new Date(ts).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }));
    assert.equal(items[1].kids['.activity-who'].textContent, 'u9');
    assert.equal(items[2].kids['.activity-who'].textContent, '?');
    assert.equal(items[2].kids['.activity-action'].textContent, '');
  });

  test('who prefers email over uid when both are present', () => {
    enterCloudMode();
    const items = capture();
    renderActivity([{ timestamp: 1, email: 'me@x.y', uid: 'u1' }]);
    assert.equal(items[0].kids['.activity-who'].textContent, 'me@x.y');
  });

  test('values are assigned as text, never HTML', () => {
    enterCloudMode();
    const items = capture();
    renderActivity([{ timestamp: 1, email: '<img src=x onerror=1>', action: '<b>hi</b>' }]);
    assert.equal(items[0].kids['.activity-who'].textContent, '<img src=x onerror=1>');
    assert.equal(items[0].kids['.activity-action'].textContent, '<b>hi</b>');
    assert.doesNotMatch(items[0].innerHTML, /onerror|<b>/);
  });

  test('only the first 20 events are rendered', () => {
    enterCloudMode();
    const items = capture();
    renderActivity(Array.from({ length: 25 }, (_, i) => ({ timestamp: i, email: 'e' + i })));
    assert.equal(items.length, 20);
    assert.equal(items[19].kids['.activity-who'].textContent, 'e19');
  });
});

describe('onboarding', () => {
  test('markOnboardingComplete sets the flag and hides the card', () => {
    assert.equal(onboardingComplete(), false);
    el('onboard-card').style.display = '';
    markOnboardingComplete();
    assert.equal(localStorage.getItem('printpricer:onboarded'), '1');
    assert.equal(onboardingComplete(), true);
    assert.equal(el('onboard-card').style.display, 'none');
  });

  test('fresh user sees the card', () => {
    el('onboard-card').style.display = 'none';
    maybeShowOnboarding();
    assert.equal(el('onboard-card').style.display, '');
    assert.equal(onboardingComplete(), false);
  });

  test('already completed stays hidden', () => {
    localStorage.setItem('printpricer:onboarded', '1');
    maybeShowOnboarding();
    assert.equal(el('onboard-card').style.display, 'none');
  });

  test('printer and spool present marks complete silently', () => {
    setPrinters([{ id: 'p1', name: 'P' }]);
    localStorage.setItem(SPOOLS_KEY, JSON.stringify([{ id: 's1' }]));
    maybeShowOnboarding();
    assert.equal(onboardingComplete(), true);
    assert.equal(el('onboard-card').style.display, 'none');
  });

  test('only a printer (no spool) still shows the card', () => {
    setPrinters([{ id: 'p1', name: 'P' }]);
    maybeShowOnboarding();
    assert.equal(onboardingComplete(), false);
    assert.equal(el('onboard-card').style.display, '');
  });

  test('initOnboarding: close button completes; jump buttons switch pane', async () => {
    const jumps = [];
    const btn = realCreate('b');
    btn.dataset = { onboardJump: 'spools' };
    const hs = [];
    btn.addEventListener = (t, fn) => hs.push(fn);
    el('onboard-card').querySelectorAll = sel => (sel === '[data-onboard-jump]' ? [btn] : []);
    document.querySelector = sel => ({ click: () => jumps.push(sel) });
    initOnboarding();
    assert.equal(el('onboard-card').style.display, '');
    hs[0]();
    assert.deepEqual(jumps, ['.layer[data-pane="spools"]']);
    assert.equal(onboardingComplete(), false);
    await fire('onboard-close', 'click');
    assert.equal(onboardingComplete(), true);
    assert.equal(el('onboard-card').style.display, 'none');
  });
});

describe('initHelp', () => {
  test('the help button shows the modal; close button and backdrop hide it', async () => {
    const btns = [el('help-btn-top')];
    document.querySelectorAll = sel => (sel === '#help-btn-top' ? btns : []);
    initHelp();
    await fire('help-btn-top', 'click');
    assert.ok(has('help-modal', 'show'));
    await fire('help-close', 'click');
    assert.ok(!has('help-modal', 'show'));
    await fire('help-btn-top', 'click');
    assert.ok(has('help-modal', 'show'));
    await fire('help-modal', 'click', { target: el('help-close') });
    assert.ok(has('help-modal', 'show'), 'click inside the dialog keeps it open');
    await fire('help-modal', 'click');
    assert.ok(!has('help-modal', 'show'));
  });
});

describe('openPrintSheet', () => {
  const realOpen = globalThis.window.open;
  afterEach(() => { window.open = realOpen; });

  test('writes the page into the popup and closes the document', () => {
    let html = '', closed = false;
    window.open = () => ({ document: { write: s => { html += s; }, close() { closed = true; } } });
    assert.equal(openPrintSheet('<p>x</p>'), true);
    assert.equal(html, '<p>x</p>');
    assert.ok(closed);
  });

  test('returns false with an error toast when popups are blocked', () => {
    window.open = () => null;
    assert.equal(openPrintSheet('<p>x</p>'), false);
    assert.equal(el('toast').textContent, 'Popup blocked — allow popups to print');
    assert.ok(el('toast').classList.contains('error'));
  });
});
