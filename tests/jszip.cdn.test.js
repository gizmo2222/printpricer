// B25: JSZip comes from cdnjs at 3.10.2, pinned by a sha512 SRI hash.
// The hash matches both cdnjs's published SRI and the npm tarball's dist/jszip.min.js.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
const tag = html.match(/<script[^>]*jszip[^>]*><\/script>/)?.[0] ?? '';

describe('JSZip script tag (B25)', () => {
  it('loads 3.10.2 from cdnjs with its SRI hash', () => {
    assert.match(tag, /src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/jszip\/3\.10\.2\/jszip\.min\.js"/);
    assert.match(tag, /integrity="sha512-\/ICos1xr6gGjsbC2d7Z6D0hmKAnNbkCv5Pp803Q75xgHowbEcgI4CVOHMHUux\/ZorCuod6dzuJOjfNoCKV0tRw=="/);
    assert.match(tag, /crossorigin="anonymous"/);
    assert.match(tag, /\bdefer\b/);
  });

  it('is the only JSZip tag', () => {
    assert.equal((html.match(/jszip\.min\.js/g) || []).length, 1);
  });
});
