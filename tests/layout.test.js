// B28: layout-6 (corner marks on short panes) and hierarchy-1 (one filled button per row).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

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

describe('hints on fields', () => {
  it('sets no hint on an input, select or textarea itself, in the page or in a module', () => {
    const js = readdirSync(new URL('../printpricer/js/', import.meta.url)).filter(f => f.endsWith('.js'));
    for (const f of ['index.html', ...js.map(m => 'js/' + m)]) {
      const text = readFileSync(new URL('../printpricer/' + f, import.meta.url), 'utf8');
      const bad = [...text.matchAll(/<(?:input|select|textarea)\b[^>]*\bdata-hint=/g)].map(m => m[0].slice(0, 50));
      assert.deepEqual(bad, [], f);
    }
  });

  it('opens a hint for the class that Tab sets as it does under the mouse (B55)', () => {
    const css = readFileSync(new URL('../printpricer/css/styles.css', import.meta.url), 'utf8');
    for (const part of ['after', 'before']) {
      const rule = css.split('}').find(r => r.includes(`[data-hint]:hover::${part},`));
      assert.ok(rule.includes(`[data-hint].hint-open::${part}`), part);
      assert.match(rule, /opacity: 1;/, part);
    }
  });

  it('leaves room for the hint of a field that Tab reaches at the edge of the window (B55)', () => {
    const css = readFileSync(new URL('../printpricer/css/styles.css', import.meta.url), 'utf8').replace(/\r/g, '');
    const block = css.split('@media (hover: hover) and (min-width: 721px) {\n')[1]?.split('\n}\n')[0] || '';
    const rules = block.split('}').map(r => r.split('{'));
    const above = rules.find(([names]) => names.includes('[data-hint] :is(input, select, textarea)'));
    const below = rules.find(([names]) => names.includes('[data-hint-pos="below"] select'));
    assert.match(above[1], /scroll-margin-top: 200px;/);
    assert.match(below[1], /scroll-margin: 0 0 60px;/);
    assert.ok(rules.indexOf(below) > rules.indexOf(above), 'the later rule wins');
  });

  it('keeps the hints of the other fields on the box around each', () => {
    const hints = {
      'customer-name': 'Printed on the customer quote under Prepared for.',
      'customer-contact': 'Printed on the customer quote under the customer',
      's-labor-rate': 'Your time.',
      's-overhead-hours': 'How many hours your printers usually run in a month',
      's-round': 'Rounds the price per unit the buyer pays',
      's-vat': 'Added on top of the price, shipping included.',
      's-currency': 'Shown on every price, sheet and quote.',
      's-quote-valid': 'Days from issue.',
      's-pay-terms': 'Printed at the foot of the customer quote.',
      'archive-search': 'Filter the list by name.',
      'archive-month': 'Filter to a specific month or all-time.',
      'archive-status': 'Show only quotes at one stage.',
      'archive-customer': 'Show only quotes for one customer',
      'archive-sort': 'Reorder the list.',
    };
    for (const [id, text] of Object.entries(hints)) {
      const at = html.indexOf(` id="${id}"`);
      const box = [...html.slice(0, at).matchAll(/<div class="(?:filter-)?field"[^>]*>/g)].at(-1)[0];
      assert.ok(box.includes(` data-hint="${text}`), id);
    }
  });
});

// Widths were measured in Chromium at 390, 360 and 320 px; here only the rules are held.
describe('narrow phones', () => {
  const block = query => {
    const from = css.indexOf(`\n@media (${query}) {`);
    return css.slice(from, css.indexOf('\n}', from));
  };

  it('lets the price and the buttons of a card go to a second line', () => {
    const phone = block('max-width: 720px');
    assert.match(phone.match(/\n {2}\.spool-actions \{([^}]*)\}/)[1], /flex-wrap: wrap;/);
    assert.match(phone, /\n {2}\.spool-actions \.actions-row \{[^}]*flex-wrap: wrap;/);
  });

  it('puts the dates of a spool under each other when two do not fit', () => {
    const rule = css.match(/\n\.spool-form-row\.dates \{([^}]*)\}/)?.[1] ?? '';
    assert.match(rule, /grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 9\.5rem\), 1fr\)\);/);
    const spools = readFileSync(new URL('../printpricer/js/spools.js', import.meta.url), 'utf8');
    const row = spools.slice(0, spools.indexOf('id="sf-purchased"'));
    assert.match(row.slice(row.lastIndexOf('<div class="spool-form-row')), /^<div class="spool-form-row dates">/);
  });

  it('puts the × of a part beside its name, so the quantity gets a whole column', () => {
    const phone = block('max-width: 700px');
    assert.match(phone, /\.bom-row > :nth-child\(1\) \{ grid-column: 1 \/ 3; \}/);
    assert.match(phone, /\.bom-row \.icon-btn \{ grid-area: 1 \/ 3; \}/);
  });
});
