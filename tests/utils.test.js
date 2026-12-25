import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  num, fmt, toCents, escapeHtml, formatHours, parseTimeStr, rafDebounce,
  generateJoinCode, toCsv, resizeImageToDataUrl, printShell, printBizHeader,
  logSpoolChange, SPOOL_LOG_MAX,
} from '../printpricer/js/utils.js';

describe('num', () => {
  it('parses numbers and numeric strings', () => {
    assert.equal(num(3), 3);
    assert.equal(num('2.5'), 2.5);
    assert.equal(num(' 7 '), 7);
    assert.equal(num('-4'), -4);
    assert.equal(num('1e3'), 1000);
  });

  it('returns 0 for missing or non-numeric input', () => {
    for (const v of ['', undefined, null, 'abc', NaN, {}, []]) assert.equal(num(v), 0, String(v));
  });

  it('returns 0 for values that overflow to Infinity', () => {
    assert.equal(num(Infinity), 0);
    assert.equal(num('1e309'), 0);
  });

  it('keeps very large finite values', () => {
    assert.equal(num('1e15'), 1e15);
    assert.equal(num(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER);
  });

  it('stops at the first non-numeric character (parseFloat rules)', () => {
    assert.equal(num('12g'), 12);
    // A thousands separator ends the number: "1,500" is read as 1.
    assert.equal(num('1,500'), 1);
  });
});

describe('fmt', () => {
  it('formats as dollars with two decimals', () => {
    assert.equal(fmt(0), '$0.00');
    assert.equal(fmt(3), '$3.00');
    assert.equal(fmt(12.345678), '$12.35');
    assert.equal(fmt(0.004), '$0.00');
  });

  it('has no thousands separators', () => {
    assert.equal(fmt(1234567.891), '$1234567.89');
  });

  it('formats very large values without exponent notation up to 1e21', () => {
    assert.equal(fmt(1e15), '$1000000000000000.00');
  });

  it('rounds half-cent values up', () => {
    assert.equal(fmt(1.005), '$1.01');
    assert.equal(fmt(2.675), '$2.68');
    assert.equal(fmt(0.125), '$0.13');
    assert.equal(fmt(1e12), '$1000000000000.00');
  });

  it('puts the minus sign before the dollar sign', () => {
    assert.equal(fmt(-0.45), '-$0.45');
    assert.equal(fmt(-1234.5), '-$1234.50');
  });

  it('never shows a negative zero', () => {
    assert.equal(fmt(-0), '$0.00');
    assert.equal(fmt(-0.004), '$0.00');
    assert.equal(fmt(-1e-17), '$0.00');
  });

  it('leaves NaN and Infinity as before', () => {
    assert.equal(fmt(NaN), '$NaN');
    assert.equal(fmt(Infinity), '$Infinity');
  });
});

describe('toCents', () => {
  it('B52: gives the cents fmt prints', () => {
    for (const n of [0, 0.004, 0.125, 1.005, 2.675, 12.345678, 1234567.891, -0.45, -1.005]) {
      assert.equal(toCents(n), Number(fmt(n).replace(/[$.]/g, '')), String(n));
    }
  });

  it('B52: takes numbers written with an exponent', () => {
    assert.equal(toCents(1e-7), 0);
    assert.equal(toCents(1e21), 1e23);
  });
});

describe('escapeHtml', () => {
  it('escapes the five HTML-special characters', () => {
    assert.equal(escapeHtml(`<a href="x">Tom & Jerry's</a>`),
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  });

  it('stringifies non-strings', () => {
    assert.equal(escapeHtml(42), '42');
    assert.equal(escapeHtml(null), 'null');
  });
});

describe('formatHours', () => {
  it('splits hours into h and m', () => {
    assert.equal(formatHours(0), '0h 0m');
    assert.equal(formatHours(1.5), '1h 30m');
    assert.equal(formatHours(2.25), '2h 15m');
    assert.equal(formatHours(100), '100h 0m');
  });

  it('rounds to the nearest minute', () => {
    assert.equal(formatHours(1 + 29.6 / 60), '1h 30m');
  });

  it('reads a missing or bad value as 0h 0m (B31: built on splitHours)', () => {
    assert.equal(formatHours(NaN), '0h 0m');
    assert.equal(formatHours(undefined), '0h 0m');
  });

  it('carries 60 minutes into the hour',() => {
    assert.equal(formatHours(1.9999), '2h 0m');
  });
});

describe('parseTimeStr', () => {
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

  it('reads d / h / m / s parts', () => {
    close(parseTimeStr('1h 23m 45s'), 1 + 23 / 60 + 45 / 3600);
    close(parseTimeStr('1d 2h 3m 4s'), 26 + 3 / 60 + 4 / 3600);
    close(parseTimeStr('45m'), 0.75);
    close(parseTimeStr('30s'), 30 / 3600);
    close(parseTimeStr('2H 5M'), 2 + 5 / 60);
  });

  it('reads h:mm:ss when there are no unit letters', () => {
    close(parseTimeStr('1:23:45'), 1 + 23 / 60 + 45 / 3600);
    close(parseTimeStr('0:05:00'), 5 / 60);
  });

  it('does not read "ms" as minutes', () => {
    assert.equal(parseTimeStr('500ms'), 0);
  });

  it('returns 0 for empty or unparseable input', () => {
    assert.equal(parseTimeStr(''), 0);
    assert.equal(parseTimeStr('soon'), 0);
  });
});

describe('rafDebounce', () => {
  it('runs once per frame with the latest call\'s arguments', async () => {
    const calls = [];
    const fn = rafDebounce((...a) => calls.push(a));
    fn(1); fn(2); fn(3);
    assert.equal(calls.length, 0);
    await new Promise(r => setTimeout(r, 5));
    assert.deepEqual(calls, [[3]]);
    fn(4);
    await new Promise(r => setTimeout(r, 5));
    assert.deepEqual(calls, [[3], [4]]);
  });
});

describe('generateJoinCode', () => {
  it('makes XXXX-XXXX codes from the unambiguous alphabet', () => {
    for (let i = 0; i < 200; i++) {
      assert.match(generateJoinCode(), /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/);
    }
  });

  it('never uses I, L, O, 0 or 1', () => {
    const all = Array.from({ length: 500 }, generateJoinCode).join('');
    assert.doesNotMatch(all, /[ILO01]/);
  });

  it('draws from crypto.getRandomValues, not Math.random', () => {
    const realRandom = Math.random;
    Math.random = () => { throw new Error('Math.random used'); };
    try { assert.match(generateJoinCode(), /^.{4}-.{4}$/); }
    finally { Math.random = realRandom; }
  });

  it('rarely repeats a code', () => {
    const codes = new Set(Array.from({ length: 2000 }, generateJoinCode));
    assert.equal(codes.size, 2000);
  });
});

describe('toCsv', () => {
  it('returns an empty string for no rows', () => {
    assert.equal(toCsv([]), '');
  });

  it('uses the union of keys in first-seen order as the header', () => {
    assert.equal(toCsv([{ a: 1, b: 2 }, { b: 3, c: 4 }]), 'a,b,c\n1,2,\n,3,4\n');
  });

  it('respects an explicit column list', () => {
    assert.equal(toCsv([{ a: 1, b: 2 }], ['b']), 'b\n2\n');
  });

  it('quotes commas, quotes and newlines', () => {
    assert.equal(toCsv([{ v: 'a,b' }, { v: 'say "hi"' }, { v: 'two\nlines' }]),
      'v\n"a,b"\n"say ""hi"""\n"two\nlines"\n');
  });

  it('writes null and undefined as empty cells, keeps 0 and false', () => {
    assert.equal(toCsv([{ a: null, b: undefined, c: 0, d: false }]), 'a,b,c,d\n,,0,false\n');
  });

  it('quotes carriage returns',() => {
    assert.equal(toCsv([{ v: 'a\rb' }]), 'v\n"a\rb"\n');
  });
});

describe('resizeImageToDataUrl (validation before any DOM work)', () => {
  it('rejects a missing file', async () => {
    await assert.rejects(resizeImageToDataUrl(null), /No file selected/);
  });

  it('rejects non-image types', async () => {
    await assert.rejects(resizeImageToDataUrl({ type: 'application/pdf', name: 'a.pdf' }), /a\.pdf is not an image file/);
    await assert.rejects(resizeImageToDataUrl({ type: '', name: 'x' }), /not an image file/);
  });

  it('rejects HEIC by type or by file name', async () => {
    await assert.rejects(resizeImageToDataUrl({ type: 'image/heic', name: 'a.jpg' }), /HEIC/);
    await assert.rejects(resizeImageToDataUrl({ type: 'image/HEIF', name: 'a' }), /HEIC/);
    await assert.rejects(resizeImageToDataUrl({ type: 'image/jpeg', name: 'IMG_1.HEIC' }), /HEIC/);
  });
});

import { rafDebounce as _raf, splitHours as _split, resizeImageToDataUrl as _resize } from '../printpricer/js/utils.js';

describe('rafDebounce latest args', () => {
  it('invokes fn once with the most recent call args', async () => {
    const seen = [];
    const d = _raf((...a) => seen.push(a));
    d(1); d(2); d(3);
    await new Promise(r => setTimeout(r, 20));
    assert.deepEqual(seen, [[3]]);
  });
});

describe('splitHours', () => {
  it('rolls 59m59.x s up to the next hour', () => {
    assert.deepEqual(_split(2 + 59 / 60 + 59 / 3600), { hrs: 3, mins: 0 });
  });
  it('splits 1.5 h', () => assert.deepEqual(_split(1.5), { hrs: 1, mins: 30 }));
  it('handles 0', () => assert.deepEqual(_split(0), { hrs: 0, mins: 0 }));
});

// B27: decode and shrink through createImageBitmap, <img> + object URL fallback.
function fakeCanvas(calls) {
  const ctx = {
    set fillStyle(v) { calls.push('fillStyle=' + v); },
    fillRect() { calls.push('fillRect'); },
    drawImage(img, x, y, w, h) { calls.push(['drawImage', img.tag, w, h]); },
  };
  const realCreate = document.createElement;
  document.createElement = tag => tag === 'canvas'
    ? { getContext: () => ctx, toDataURL: (t, q) => { calls.push(['toDataURL', t, q]); return 'data:image/jpeg;base64,x'; } }
    : realCreate(tag);
  return () => { document.createElement = realCreate; };
}
function fakeBitmap(tag, width, height, calls) {
  return { tag, width, height, close() { calls.push('close:' + tag); } };
}

describe('resizeImageToDataUrl decode (B27)', () => {
  it('fills white before drawing so transparency is not black', async () => {
    const calls = [];
    const restore = fakeCanvas(calls);
    globalThis.createImageBitmap = async () => fakeBitmap('full', 10, 10, calls);
    try {
      await _resize({ type: 'image/png', name: 'a.png' });
    } finally { restore(); delete globalThis.createImageBitmap; }
    const draw = calls.findIndex(c => c[0] === 'drawImage');
    assert.ok(calls.indexOf('fillRect') >= 0);
    assert.ok(calls.indexOf('fillRect') < draw);
    assert.ok(calls.includes('fillStyle=#ffffff'));
  });

  it('shrinks the bitmap off the main thread, draws the small one and closes both', async () => {
    const calls = [];
    const restore = fakeCanvas(calls);
    const seen = [];
    globalThis.createImageBitmap = async (src, opts) => {
      seen.push(opts);
      return src.tag ? fakeBitmap('small', opts.resizeWidth, opts.resizeHeight, calls) : fakeBitmap('full', 4000, 3000, calls);
    };
    let out;
    try {
      out = await _resize({ type: 'image/jpeg', name: 'a.jpg' });
    } finally { restore(); delete globalThis.createImageBitmap; }
    assert.equal(out, 'data:image/jpeg;base64,x');
    assert.equal(seen[0], undefined);
    assert.deepEqual(seen[1], { resizeWidth: 800, resizeHeight: 600, resizeQuality: 'high' });
    assert.deepEqual(calls.find(c => c[0] === 'drawImage'), ['drawImage', 'small', 800, 600]);
    assert.deepEqual(calls.find(c => c[0] === 'toDataURL'), ['toDataURL', 'image/jpeg', 0.82]);
    assert.ok(calls.includes('close:small') && calls.includes('close:full'));
  });

  it('skips the resize step when the photo is already small', async () => {
    const calls = [];
    const restore = fakeCanvas(calls);
    let n = 0;
    globalThis.createImageBitmap = async () => { n++; return fakeBitmap('full', 600, 400, calls); };
    try {
      await _resize({ type: 'image/jpeg', name: 'a.jpg' });
    } finally { restore(); delete globalThis.createImageBitmap; }
    assert.equal(n, 1);
    assert.deepEqual(calls.find(c => c[0] === 'drawImage'), ['drawImage', 'full', 600, 400]);
  });

  it('draws the full bitmap at target size when the resize options are refused', async () => {
    const calls = [];
    const restore = fakeCanvas(calls);
    globalThis.createImageBitmap = async src => {
      if (src.tag) throw new TypeError('options not supported');
      return fakeBitmap('full', 1600, 800, calls);
    };
    try {
      await _resize({ type: 'image/jpeg', name: 'a.jpg' });
    } finally { restore(); delete globalThis.createImageBitmap; }
    assert.deepEqual(calls.find(c => c[0] === 'drawImage'), ['drawImage', 'full', 800, 400]);
  });

  it('falls back to <img> on an object URL, revoking it afterwards', async () => {
    const calls = [];
    const restore = fakeCanvas(calls);
    const realCreateUrl = URL.createObjectURL, realRevoke = URL.revokeObjectURL;
    URL.createObjectURL = () => 'blob:x';
    URL.revokeObjectURL = u => calls.push('revoke:' + u);
    globalThis.Image = class {
      constructor() { this.tag = 'img'; }
      set src(u) { calls.push('src:' + u); this.width = 1000; this.height = 2000; this.onload(); }
    };
    try {
      await _resize({ type: 'image/png', name: 'a.png' });
    } finally {
      restore(); delete globalThis.Image;
      URL.createObjectURL = realCreateUrl; URL.revokeObjectURL = realRevoke;
    }
    assert.ok(calls.includes('src:blob:x') && calls.includes('revoke:blob:x'));
    assert.deepEqual(calls.find(c => c[0] === 'drawImage'), ['drawImage', 'img', 400, 800]);
  });

  it('reports a corrupt file by name when neither decoder can read it', async () => {
    const realCreateUrl = URL.createObjectURL, realRevoke = URL.revokeObjectURL;
    URL.createObjectURL = () => 'blob:y';
    URL.revokeObjectURL = () => {};
    globalThis.createImageBitmap = async () => { throw new DOMException('bad', 'InvalidStateError'); };
    globalThis.Image = class { set src(_) { this.onerror(); } };
    try {
      await assert.rejects(_resize({ type: 'image/jpeg', name: 'broken.jpg' }), /Couldn't decode broken\.jpg/);
    } finally {
      delete globalThis.Image; delete globalThis.createImageBitmap;
      URL.createObjectURL = realCreateUrl; URL.revokeObjectURL = realRevoke;
    }
  });
});

import { safeColor, safeImageSrc, toCsv as _toCsv } from '../printpricer/js/utils.js';

describe('security helpers (phase 4)', () => {
  it('sec-css-color: safeColor accepts hex colours only', () => {
    assert.equal(safeColor('#a1B2c3'), '#a1B2c3');
    assert.equal(safeColor(' #fff '), '#fff');
    assert.equal(safeColor('red;background:url(//evil/x)', '#ccc'), '#ccc');
    assert.equal(safeColor('red"><img src=x onerror=alert(1)>'), '');
    assert.equal(safeColor(42, 'x'), 'x');
  });
  it('sec-photo-src: safeImageSrc keeps inline raster data URLs only', () => {
    assert.equal(safeImageSrc('data:image/jpeg;base64,/9j/AA=='), 'data:image/jpeg;base64,/9j/AA==');
    assert.equal(safeImageSrc('data:image/png;base64,iVBO'), 'data:image/png;base64,iVBO');
    assert.equal(safeImageSrc('https://evil.example/t.gif'), '');
    assert.equal(safeImageSrc('data:image/svg+xml;base64,PHN2Zz4='), '');
    assert.equal(safeImageSrc('javascript:alert(1)'), '');
    assert.equal(safeImageSrc('data:image/png;base64,"><x'), '');
    assert.equal(safeImageSrc(null), '');
  });
  it('sec-csv-formula: toCsv neutralises formula prefixes but not numbers', () => {
    const out = _toCsv([{ a: '=HYPERLINK("x")', b: '+1+2', c: '@SUM(A1)', d: -5, e: '-3.5', f: 'ok' }]);
    const row = out.split('\n')[1];
    assert.equal(row, `"'=HYPERLINK(""x"")",'+1+2,'@SUM(A1),-5,-3.5,ok`);
  });
});

describe('logSpoolChange (B50)', () => {
  it('adds a dated line at the end and leaves the old list alone', () => {
    const old = [{ date: 5, grams: 100, afterGrams: 500, op: 'refill' }];
    const spool = { refillHistory: old };
    const before = Date.now();
    logSpoolChange(spool, { op: 'edit', grams: -20, afterGrams: 480 });
    assert.equal(old.length, 1);
    assert.equal(spool.refillHistory.length, 2);
    const { date, ...line } = spool.refillHistory[1];
    assert.ok(date >= before && date <= Date.now());
    assert.deepEqual(line, { op: 'edit', grams: -20, afterGrams: 480 });
  });

  it('starts a log on a spool that has none, or something else in its place', () => {
    for (const was of [undefined, null, 'x', { 0: 'x' }]) {
      const spool = { refillHistory: was };
      logSpoolChange(spool, { op: 'edit', grams: 1, afterGrams: 1 });
      assert.equal(spool.refillHistory.length, 1);
    }
  });

  it('keeps the last 200 lines', () => {
    const spool = {};
    for (let i = 1; i <= 203; i++) logSpoolChange(spool, { op: 'edit', grams: i, afterGrams: i });
    assert.equal(SPOOL_LOG_MAX, 200);
    assert.equal(spool.refillHistory.length, 200);
    assert.equal(spool.refillHistory[0].grams, 4);
    assert.equal(spool.refillHistory.at(-1).grams, 203);
  });
});

describe('printShell', () => {
  it('escapes the title, adds the base CSS, the sheet CSS and width, and one escaped auto-print script', () => {
    const h = printShell({ title: 'Quote · <b>', css: '.x { color: red; }', body: '<p>hi</p>', width: 820 });
    assert.match(h, /^<!DOCTYPE html>/);
    assert.match(h, /<title>Quote · &lt;b&gt;<\/title>/);
    assert.match(h, /border-collapse: collapse/);
    assert.match(h, /body \{ max-width: 820px; \}\n\.x \{ color: red; \}/);
    assert.match(h, /<body>\n<p>hi<\/p>/);
    assert.equal(h.split('<script>').length - 1, 1);
    assert.match(h, /window\.print\(\), 100\);<\/script>\n<\/body><\/html>$/);
  });

  it('falls back to 720 px for a missing or bad width', () => {
    assert.match(printShell({ title: 't', body: '' }), /max-width: 720px/);
    assert.match(printShell({ title: 't', body: '', width: 'x' }), /max-width: 720px/);
  });
});

describe('printBizHeader', () => {
  it('is empty without a business name', () => {
    assert.equal(printBizHeader({ notes: 'n', email: 'e' }), '');
    assert.equal(printBizHeader(), '');
  });

  it('escapes name, notes and email and skips blank lines', () => {
    const h = printBizHeader({ name: 'A <X>', notes: '', email: 'a@b.c' });
    assert.match(h, /biz-name">A &lt;X&gt;/);
    assert.doesNotMatch(h, /biz-notes/);
    assert.match(h, /biz-email">a@b\.c/);
  });
});
