// The currency symbol is a setting, so "$" is never written out where a visitor
// can read it: the page marks it with class "cur" (applyCurrency() fills those)
// and the modules ask getCurrencySymbol() or fmt().
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const APP = new URL('../printpricer/', import.meta.url);
const linesWith = (text, re) => text.split(/\r?\n/).filter(l => re.test(l)).map(l => l.trim());

describe('no "$" is written out', () => {
  it('in index.html, apart from the places that mean dollars', () => {
    const rest = readFileSync(new URL('index.html', APP), 'utf8')
      .replace(/<span class="(?:suffix )?cur">\$<\/span>/g, '')
      // Start values: recalc() writes over them before anyone types.
      .replace(/(<span class="(?:value|sticky-value)[^>]*>−?)\$0\.00/g, '$1')
      // US marketplace fees are dollar amounts whatever the shop counts in.
      .replace(/<select [^>]*id="s-marketplace"[\s\S]*?<\/select>/, '')
      .replace(/<p class="note-11">US rates[^<]*<\/p>/, '')
      // The currency field says what a blank means.
      .replace(/data-hint="Shown on every price[^"]*"/, '')
      .replace(/<input type="text" id="s-currency"[^>]*>/, '');
    assert.deepEqual(linesWith(rest, /\$|dollar/i), []);
  });

  it('in the text of the modules', () => {
    const js = new URL('js/', APP);
    const found = readdirSync(js).filter(f => f.endsWith('.js')).flatMap(f => {
      const code = readFileSync(new URL(f, js), 'utf8').replace(/(^|\s)\/\/.*$/gm, '');
      return linesWith(code, /\$ ?\/ ?(?:kg|kwh|hr|yr)\b|\$0|[a-z] \$["'`<]|\bdollars?\b/i).map(l => `${f}: ${l}`);
    });
    assert.deepEqual(found, []);
  });
});
