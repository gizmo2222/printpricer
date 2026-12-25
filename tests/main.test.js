import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { el, docHandlers } from './helpers/env.js';

const { handleFile } = await import('../printpricer/js/main.js');
const { setEditingMode, getEditingProductId } = await import('../printpricer/js/products.js');
const { readFileSync } = await import('node:fs');
const prusa = readFileSync(new URL('./fixtures/prusa.gcode', import.meta.url), 'utf8');

function ev(extra = {}) {
  let prevented = false;
  return { preventDefault() { prevented = true; }, get prevented() { return prevented; }, ...extra };
}

describe('document-level file drop guard', () => {
  it('prevents default when a file is dropped outside the dropzone', () => {
    for (const type of ['dragover', 'drop']) {
      const hs = docHandlers(type);
      assert.ok(hs.length > 0, `${type} handler registered`);
      const e = ev({ target: { closest: () => null } });
      hs.forEach(h => h(e));
      assert.equal(e.prevented, true, type);
    }
  });
  it('leaves events inside the dropzone or photo row alone', () => {
    const e = ev({ target: { closest: () => ({}) } });
    docHandlers('drop').forEach(h => h(e));
    assert.equal(e.prevented, false);
  });
});

describe('hints on fields with the keyboard (B55)', () => {
  it('opens the hint of a field that Tab reaches and closes it at the first character', () => {
    const send = (type, extra) => docHandlers(type).forEach(h => h(ev(extra)));
    const box = document.createElement('div');
    const target = { tagName: 'INPUT', type: 'text', closest: () => box };
    send('keydown', { key: 'Tab', target: { tagName: 'BUTTON', closest: () => null } });
    send('focusin', { target });
    assert.ok(box.classList.contains('hint-open'));
    send('beforeinput', { target, data: '1' });
    assert.ok(!box.classList.contains('hint-open'));
  });
});

describe('Ctrl+Enter save shortcut', () => {
  function press() {
    let clicked = 0;
    el('save-quote').click = () => { clicked++; };
    const e = ev({ ctrlKey: true, key: 'Enter', target: { tagName: 'DIV' } });
    docHandlers('keydown').forEach(h => h(e));
    return { clicked, e };
  }
  const realQS = document.querySelector;
  it('does nothing off the Estimate pane', () => {
    document.querySelector = () => ({ dataset: { pane: 'history' } });
    const r = press();
    document.querySelector = realQS;
    assert.equal(r.clicked, 0);
  });
  it('does nothing while the account modal is open', () => {
    document.querySelector = () => ({ dataset: { pane: 'calc' } });
    el('account-modal').classList.add('show');
    const r = press();
    document.querySelector = realQS;
    el('account-modal').classList.remove('show');
    assert.equal(r.clicked, 0);
  });
  it('saves on the Estimate pane', () => {
    document.querySelector = () => ({ dataset: { pane: 'calc' } });
    const r = press();
    document.querySelector = realQS;
    assert.equal(r.clicked, 1);
    assert.equal(r.e.prevented, true);
  });
});

describe('handleFile', () => {
  function gfile(name, text) {
    let release;
    const gate = new Promise(r => { release = r; });
    return { name, text: () => gate.then(() => text), release };
  }

  it('parser-5: a slow earlier file does not overwrite a newer one', async () => {
    const slow = gfile('slow.gcode', prusa);
    const fast = gfile('fast.gcode', prusa);
    const p1 = handleFile(slow);
    const p2 = handleFile(fast);
    fast.release(); await p2;
    slow.release(); await p1;
    assert.equal(el('print-name').value, 'fast');
  });

  it('products-1: loading a file leaves product edit mode', async () => {
    setEditingMode('123', 'Widget');
    const f = gfile('new.gcode', prusa);
    f.release();
    await handleFile(f);
    assert.equal(getEditingProductId(), null);
  });

  it('stays in edit mode when the file cannot be parsed', async () => {
    setEditingMode('123', 'Widget');
    const f = gfile('bad.gcode', 'G1 X0');
    f.release();
    await handleFile(f);
    assert.equal(getEditingProductId(), '123');
  });
});
