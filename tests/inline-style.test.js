// B32: index.html keeps no presentational inline styles. The only inline
// style left is display:none on elements a module shows with el.style.display.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');

describe('index.html inline styles (B32)', () => {
  it('only style="display:none" remains', () => {
    const styles = [...html.matchAll(/\sstyle="([^"]*)"/g)].map(m => m[1]);
    assert.ok(styles.length > 0);
    assert.deepEqual(styles.filter(s => s !== 'display:none'), []);
  });
});
