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
