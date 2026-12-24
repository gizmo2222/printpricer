// B28: layout-6 (corner marks on short panes) and hierarchy-1 (one filled button per row).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../printpricer/css/styles.css', import.meta.url), 'utf8');

describe('layout (B28)', () => {
  it('makes the page frame at least one screen tall', () => {
    const rule = css.match(/\n\.page-frame \{([^}]*)\}/)[1];
    assert.match(rule, /min-height: 100vh;/);
    assert.match(rule, /min-height: 100dvh;/);
  });

  it('lets a long breakdown label wrap, so its amount stays on a narrow phone', () => {
    const rule = css.match(/\n\.breakdown-row \.label \{([^}]*)\}/)[1];
    assert.match(rule, /flex: 0 1 auto;/);
  });

  it('leaves Stamp & Archive as the only filled button in the Estimate action row', () => {
    const start = html.indexOf('id="save-quote"');
    const row = html.slice(html.lastIndexOf('<div class="btn-row', start), html.indexOf('</div>', start));
    const classes = [...row.matchAll(/<button class="([^"]+)"/g)].map(m => m[1].split(' '));
    assert.equal(classes.length, 4);
    const filled = classes.filter(c => !c.includes('btn-ghost'));
    assert.deepEqual(filled, [['btn', 'btn-stamp']]);
    assert.match(row, /class="btn btn-ghost" id="update-product"/);
  });

  // A browser draws no ::after on an <input>, so a hint there never shows.
  it('keeps the hints of the money and markup fields on the box around the input', () => {
    for (const id of ['print-target-price', 'addon-labor', 'addon-packaging', 'addon-shipping', 's-margin', 's-overhead', 's-rush']) {
      const at = html.indexOf(` id="${id}"`);
      const input = html.slice(html.lastIndexOf('<', at), html.indexOf('>', at));
      const box = html.slice(html.lastIndexOf('<div class="field', at), at);
      assert.match(input, /^<input /, id);
      assert.doesNotMatch(input, /data-hint/, id);
      assert.match(box.slice(0, box.indexOf('>')), / data-hint="[^"]{10,}"/, id);
    }
  });
});
