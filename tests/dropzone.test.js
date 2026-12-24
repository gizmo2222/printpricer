// B24: the dropzone tells people their files stay on their device.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../printpricer/css/styles.css', import.meta.url), 'utf8');

describe('dropzone privacy line (B24)', () => {
  it('sits inside the dropzone label', () => {
    const start = html.indexOf('id="dropzone"');
    const end = html.indexOf('</label>', start);
    assert.ok(start > 0 && end > start);
    assert.match(html.slice(start, end),
      /<span class="privacy">Files are read on this device and never uploaded<\/span>/);
  });

  it('has its own style rule', () => {
    assert.match(css, /\.dropsheet \.privacy \{/);
  });
});

describe('dropzone from the keyboard (B47)', () => {
  const rule = sel => { const at = css.indexOf(`\n${sel} {`); return at < 0 ? '' : css.slice(at, css.indexOf('}', at)); };

  it('has its file field inside the label, with nothing that takes it out of the tab order', () => {
    const start = html.indexOf('id="dropzone"');
    const field = /<input type="file" id="file-input"[^>]*>/.exec(html.slice(start, html.indexOf('</label>', start)))?.[0];
    assert.ok(field);
    assert.doesNotMatch(field, /hidden|tabindex|disabled/);
  });

  it('hides the field from sight only: Tab passes over a field that is not displayed', () => {
    assert.match(rule('.dropsheet input'), /opacity: 0;/);
    assert.doesNotMatch(css, /\.dropsheet input[^{]*\{[^}]*(display: none|visibility: hidden)/);
  });

  it('shows a ring around the zone while the field has the keyboard focus', () => {
    assert.match(rule('.dropsheet:has(input:focus-visible)'), /outline: 2px solid/);
  });
});
