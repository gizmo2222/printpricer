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

  it('leaves Stamp & Archive as the only filled button in the Estimate action row', () => {
    const start = html.indexOf('id="save-quote"');
    const row = html.slice(html.lastIndexOf('<div class="btn-row"', start), html.indexOf('</div>', start));
    const classes = [...row.matchAll(/<button class="([^"]+)"/g)].map(m => m[1].split(' '));
    assert.equal(classes.length, 4);
    const filled = classes.filter(c => !c.includes('btn-ghost'));
    assert.deepEqual(filled, [['btn', 'btn-stamp']]);
    assert.match(row, /class="btn btn-ghost" id="update-product"/);
  });
});
