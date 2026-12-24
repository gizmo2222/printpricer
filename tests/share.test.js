import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { el, fire } from './helpers/env.js';

const { settings, defaultSettings, HISTORY_KEY } = await import('../printpricer/js/state.js');
const { saveJobDetails } = await import('../printpricer/js/storage.js');
const {
  quotePayload, encodeQuote, decodeQuote, shareLink, quoteBodyHtml, copyShareLink, initSharedQuote,
} = await import('../printpricer/js/share.js');

const realNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const realPrompt = globalThis.prompt;
let replaced;

function entry(extra = {}) {
  return {
    id: 1700000123456, name: 'Dragon ünïcode 🐉', date: '2026-01-10T10:00:00.000Z', hours: 2.5, grams: 40.25,
    printerName: 'Prusa MK4',
    filaments: [{ name: 'PLA – Rød', grams: 40.25, costPerKg: '20', spoolId: 'sp-secret' }],
    addons: { notes: 'internal' }, customer: 'Jane Doe', customerEmail: 'jane@example.test',
    breakdown: { total: 30, shipping: 5, margin: 7, electricity: 0.3, filament: 1 },
    settingsSnapshot: { businessName: 'Acme', businessEmail: 'a@b.test', businessNotes: 'Thanks', marginPct: 50 },
    ...extra,
  };
}
const b64url = obj => Buffer.from(JSON.stringify(obj)).toString('base64url');

beforeEach(() => {
  localStorage.clear();
  for (const k of Object.keys(settings)) delete settings[k];
  Object.assign(settings, defaultSettings);
  replaced = [];
  globalThis.location = { origin: 'https://x.test', pathname: '/printpricer/', search: '?a=1', hash: '' };
  globalThis.history = { replaceState: (...a) => replaced.push(a) };
  el('toast').classList.remove('error', 'show');
  el('toast').textContent = '';
});
afterEach(() => {
  if (realNav) Object.defineProperty(globalThis, 'navigator', realNav);
  globalThis.prompt = realPrompt;
});

describe('quotePayload', () => {
  it('holds customer-facing keys only', () => {
    const p = quotePayload(entry());
    assert.deepEqual(Object.keys(p).sort(),
      ['biz', 'cur', 'date', 'filaments', 'goods', 'name', 'no', 'shipping', 'terms', 'total', 'v', 'valid', 'vat', 'vatPct']);
    assert.deepEqual(Object.keys(p.biz).sort(), ['email', 'name', 'notes']);
    assert.deepEqual(p.filaments, [{ name: 'PLA – Rød' }]);
    assert.equal(p.no, '123456');
    assert.equal(p.goods, 25);
    const json = JSON.stringify(p);
    for (const secret of ['Jane', 'jane@', 'sp-secret', 'margin', 'internal', 'Prusa', '40.25', 'hours', 'grams']) assert.ok(!json.includes(secret), secret);
  });

  it('B43: carries printer, grams and print time once the box is ticked', () => {
    saveJobDetails(true);
    const p = quotePayload(entry());
    assert.equal(p.printer, 'Prusa MK4');
    assert.equal(p.hours, 2.5);
    assert.equal(p.grams, 40.25);
    assert.deepEqual(p.filaments, [{ name: 'PLA – Rød', grams: 40.25 }]);
    saveJobDetails(false);
    assert.equal('printer' in quotePayload(entry()), false);
  });

  it('B43: without the box each filament name comes once and nameless rows are dropped', () => {
    const p = quotePayload(entry({ filaments: [
      { name: 'PLA Black', grams: 10 }, { name: ' PLA Black ', grams: 5 }, { name: '', grams: 3 }, { grams: 2 }, { name: 'PETG', grams: 1 },
    ] }));
    assert.deepEqual(p.filaments, [{ name: 'PLA Black' }, { name: 'PETG' }]);
    assert.deepEqual(quotePayload(entry({ filaments: undefined })).filaments, []);
  });

  it('falls back to current settings and caps filaments at 20', () => {
    settings.businessName = 'Now Inc';
    const fils = Array.from({ length: 30 }, (_, i) => ({ name: 'F' + i, grams: 1 }));
    const p = quotePayload(entry({ settingsSnapshot: undefined, filaments: fils }));
    assert.equal(p.biz.name, 'Now Inc');
    assert.equal(p.filaments.length, 20);
  });
});

describe('encode / decode', () => {
  it('round-trips unicode names', () => {
    const p = quotePayload(entry(), { details: true });
    const s = encodeQuote(p);
    assert.match(s, /^[A-Za-z0-9_-]+$/);
    assert.deepEqual(decodeQuote(s), p);
  });

  it('rejects garbage, wrong version, wrong shapes and oversize input', () => {
    for (const bad of [null, undefined, 5, '', '!!!', 'abc', '%%%%', 'a'.repeat(16385),
      b64url([1, 2]), b64url('str'), b64url(null), b64url({ v: 2 }), b64url({}), b64url({ v: '1' })]) {
      assert.equal(decodeQuote(bad), null, String(bad).slice(0, 20));
    }
    assert.equal(decodeQuote(Buffer.from([0xff, 0xfe, 0xfd]).toString('base64url')), null);
  });

  it('clamps numbers and cuts long strings', () => {
    const p = decodeQuote(b64url({
      v: 1, name: 'n'.repeat(500), printer: 'p'.repeat(500), date: -5, hours: 'x', grams: null,
      goods: -1, shipping: Infinity, total: '12.5',
      filaments: [{ name: 'f'.repeat(500), grams: -3 }, null, { grams: 'NaN' }],
      biz: { name: 'b'.repeat(500), email: 'e'.repeat(500), notes: 'z'.repeat(5000) },
    }));
    assert.equal(p.name.length, 200);
    assert.equal(p.printer.length, 100);
    assert.equal(p.biz.notes.length, 1000);
    assert.equal(p.filaments[0].name.length, 200);
    assert.equal(p.filaments[0].grams, 0);
    assert.equal(p.filaments.length, 3);
    assert.deepEqual([p.date, p.hours, p.grams, p.goods, p.shipping, p.total], [0, 0, 0, 0, 0, 12.5]);
  });

  it('caps filaments at 20 and tolerates missing parts', () => {
    const p = decodeQuote(b64url({ v: 1, filaments: Array.from({ length: 50 }, () => ({ name: 'a', grams: 1 })) }));
    assert.equal(p.filaments.length, 20);
    assert.deepEqual(decodeQuote(b64url({ v: 1 })).filaments, []);
  });

  it('shareLink builds origin, path and fragment (no query)', () => {
    const p = quotePayload(entry());
    const url = shareLink(p);
    assert.ok(url.startsWith('https://x.test/printpricer/#quote='));
    assert.ok(!url.includes('?a=1'));
  });
});

describe('quoteBodyHtml', () => {
  it('escapes every string', () => {
    const html = quoteBodyHtml(decodeQuote(b64url({
      v: 1, name: '<script>alert(1)</script>', printer: '<img src=x onerror=alert(1)>', no: '<b>',
      filaments: [{ name: '<img onerror=alert(2)>', grams: 1 }],
      biz: { name: '<svg onload=alert(3)>', email: '"><x>', notes: '<i>' },
    })));
    assert.ok(!html.includes('<script>'));
    assert.ok(!/<img/i.test(html));
    assert.ok(!html.includes('<svg'));
    assert.match(html, /&lt;script&gt;/);
  });

  it('shows shipping only when non-zero and a footer note without a business', () => {
    const html = quoteBodyHtml({ v: 1, name: 'A', no: '1', total: 12, goods: 12 });
    assert.doesNotMatch(html, /Shipping/);
    assert.match(html, /Quoted via Print Pricer/);
    assert.match(html, /Total<\/td><td>\$12\.00/);
  });
});

describe('copyShareLink', () => {
  const seed = () => localStorage.setItem(HISTORY_KEY, JSON.stringify([entry()]));

  it('copies the link and toasts', async () => {
    seed();
    let copied;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async t => { copied = t; } } } });
    await copyShareLink(1700000123456);
    assert.ok(copied.startsWith('https://x.test/printpricer/#quote='));
    assert.match(el('toast').textContent, /Quote link copied/);
  });

  it('falls back to a prompt when the clipboard rejects or is missing', async () => {
    seed();
    const calls = [];
    globalThis.prompt = (m, v) => { calls.push([m, v]); };
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async () => { throw new Error('no'); } } } });
    await copyShareLink(1700000123456);
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    await copyShareLink(1700000123456);
    assert.equal(calls.length, 2);
    assert.equal(calls[0][0], 'Copy this quote link');
    assert.ok(calls[0][1].includes('#quote='));
  });

  it('ignores an unknown id', async () => {
    let called = false;
    globalThis.prompt = () => { called = true; };
    await copyShareLink(42);
    assert.equal(called, false);
  });
});

describe('initSharedQuote', () => {
  it('renders a valid link and returns to the app on Open', async () => {
    location.hash = '#quote=' + encodeQuote(quotePayload(entry()));
    initSharedQuote();
    assert.equal(el('shared-quote').hidden, false);
    assert.ok(document.body.classList.contains('is-shared-quote'));
    assert.match(el('shared-quote-body').innerHTML, /Dragon ünïcode/);
    await fire('shared-quote-open', 'click');
    assert.deepEqual(replaced[0], [null, '', '/printpricer/?a=1']);
    assert.equal(el('shared-quote').hidden, true);
    assert.ok(!document.body.classList.contains('is-shared-quote'));
  });

  it('Print button calls window.print', async () => {
    let printed = false;
    window.print = () => { printed = true; };
    await fire('shared-quote-print', 'click');
    assert.ok(printed);
    delete window.print;
  });

  it('toasts on a damaged link and shows the app', () => {
    location.hash = '#quote=not-valid-data!';
    initSharedQuote();
    assert.match(el('toast').textContent, /damaged/);
    assert.ok(el('toast').classList.contains('error'));
    assert.equal(el('shared-quote').hidden, true);
    assert.ok(!document.body.classList.contains('is-shared-quote'));
  });

  it('ignores other hashes', () => {
    location.hash = '#other';
    initSharedQuote();
    assert.equal(el('shared-quote').hidden, true);
    assert.equal(el('toast').textContent, '');
  });
});

describe('quantity and price breaks (B7)', () => {
  const breaks = [
    { qty: 1, unitGross: 30, gross: 30 },
    { qty: 5, unitGross: 22.5, gross: 112.5 },
    { qty: 10, unitGross: 20, gross: 200 },
    { qty: 25, unitGross: 18.4, gross: 460 },
  ];

  it('payload carries qty above 1 and the stamped breaks; old entries add neither', () => {
    const p = quotePayload(entry({ quantity: 5, breakdown: { total: 112.5, gross: 112.5, shipping: 5, breaks } }));
    assert.equal(p.qty, 5);
    assert.deepEqual(p.breaks, breaks);
    const one = quotePayload(entry({ quantity: 1 }));
    assert.equal('qty' in one, false);
    assert.equal('breaks' in one, false);
  });

  it('round-trips through a link', () => {
    const p = quotePayload(entry({ quantity: 10, breakdown: { total: 200, shipping: 0, breaks } }));
    const d = decodeQuote(encodeQuote(p));
    assert.equal(d.qty, 10);
    assert.deepEqual(d.breaks, breaks);
  });

  it('drops malformed qty and break rows from untrusted links, max 8 rows', () => {
    const base = decodeQuote(encodeQuote(quotePayload(entry())));
    const bad = [
      { qty: 'x', unitGross: 1, gross: 1 }, { qty: 2.5, unitGross: 1, gross: 1 }, { qty: 0, unitGross: 1, gross: 1 },
      { qty: 3, unitGross: -1, gross: 1 }, { qty: 3, unitGross: '1', gross: 1 }, { qty: 3, unitGross: 1, gross: null },
      null, 'row', [1, 2, 3], { qty: 4, unitGross: 2, gross: 8, extra: '<script>' },
    ];
    const d = decodeQuote(b64url({ ...base, qty: '<img>', breaks: bad }));
    assert.equal('qty' in d, false);
    assert.deepEqual(d.breaks, [{ qty: 4, unitGross: 2, gross: 8 }]);
    const many = Array.from({ length: 20 }, (_, i) => ({ qty: i + 1, unitGross: 1, gross: i + 1 }));
    assert.equal(decodeQuote(b64url({ ...base, breaks: many })).breaks.length, 8);
    assert.equal('breaks' in decodeQuote(b64url({ ...base, breaks: 'nope' })), false);
    assert.equal('qty' in decodeQuote(b64url({ ...base, qty: 1 })), false);
    assert.equal(decodeQuote(b64url({ ...base, qty: 3 })).qty, 3);
  });

  it('renders the quantity line and the break table in the quote currency', () => {
    const p = decodeQuote(encodeQuote(quotePayload(entry({ currencySymbol: '€', quantity: 5,
      breakdown: { total: 112.5, gross: 112.5, shipping: 0, breaks } }))));
    const html = quoteBodyHtml(p);
    assert.match(html, /Quantity 5, €22\.50 per unit/);
    assert.match(html, /Quantity pricing/);
    assert.match(html, /<td>25<\/td><td[^>]*>€18\.40<\/td><td[^>]*>€460\.00<\/td>/);
    assert.ok(!html.includes('$'));
  });

  it('B36: shows the time and grams of the whole order, in links already sent too', () => {
    saveJobDetails(true);
    const p = decodeQuote(encodeQuote(quotePayload(entry({ hours: 1, grams: 30, quantity: 5,
      filaments: [{ name: 'PLA', grams: 30 }] }))));
    assert.equal(p.hours, 1); // the link itself keeps one unit's figures
    assert.equal(p.grams, 30);
    const html = quoteBodyHtml(p);
    assert.match(html, /Print time for all 5 units: 5h 0m · Total filament: 150\.0 g</);
    assert.match(html, />Used for all 5 units<\/th>/);
    assert.match(html, />150\.0&nbsp;g<\/td>/);
    assert.doesNotMatch(html, /1h 0m|[^1]30\.0(&nbsp;| )g/);
  });

  it('B43: a link made without the box shows no printer, grams or print time, and no empty places for them', () => {
    const p = decodeQuote(encodeQuote(quotePayload(entry({ quantity: 5 }))));
    const html = quoteBodyHtml(p);
    assert.match(html, /<h1>Quote · Dragon/);
    assert.match(html, /<thead><tr><th>Filament<\/th><\/tr><\/thead>/);
    assert.match(html, /<tr><td>PLA – Rød<\/td><\/tr>/);
    assert.match(html, /Quantity 5, \$6\.00 per unit/);
    assert.doesNotMatch(html, /Prusa|Print time|Total filament|Used|&nbsp;g|0h 0m|<div class="sub"><\/div>/);
    assert.match(html, /Valid until [^<·]*<\/div>/); // nothing hangs on after the date
  });

  it('B43: a link sent with the details keeps them after the box is cleared', () => {
    const sent = encodeQuote(quotePayload(entry(), { details: true }));
    saveJobDetails(false);
    const html = quoteBodyHtml(decodeQuote(sent));
    assert.match(html, / · Prusa MK4<\/div>/);
    assert.match(html, /Print time: 2h 30m · Total filament: 40\.3 g</);
  });

  it('B43: prints only the figures there are', () => {
    const html = extra => quoteBodyHtml(quotePayload(entry(extra), { details: true }));
    assert.match(html({ hours: 0, quantity: 2 }), /<div class="sub">Total filament for all 2 units: 80\.5 g<\/div>/);
    assert.match(html({ grams: 0 }), /<div class="sub">Print time: 2h 30m<\/div>/);
    assert.doesNotMatch(html({ hours: 0, grams: 0, filaments: [] }), /Print time|Total filament|<th>Filament/);
  });

  it('leaves an old entry without the quantity bits', () => {
    const html = quoteBodyHtml(quotePayload(entry(), { details: true }));
    assert.ok(!html.includes('Quantity'));
    assert.ok(!html.includes('quote-breaks'));
    assert.ok(!html.includes('units'));
    assert.match(html, /Print time: 2h 30m · Total filament: 40\.3 g</);
    assert.match(html, />Used<\/th>/);
    assert.match(html, /class="totals">[\s\S]*?<\/table>\n\n/);
  });
});

describe('the address and card of the page (B48)', () => {
  const WWW = 'https://www.metacrystal.com';
  const make = document.createElement;
  const append = document.head.appendChild;
  let head;

  beforeEach(() => {
    head = [];
    document.createElement = tag => {
      const node = make(tag);
      node.tag = tag;
      node.remove = () => { head = head.filter(x => x !== node); };
      return node;
    };
    document.head.appendChild = node => { head.push(node); };
    location.origin = WWW;
  });
  afterEach(() => {
    openQuote(); // leaves the module without a link for the next test
    document.createElement = make;
    document.head.appendChild = append;
  });
  const canonicals = () => head.map(n => [n.tag, n.rel, n.href]);
  function openQuote() {
    location.hash = '#quote=' + encodeQuote(quotePayload(entry()));
    initSharedQuote();
  }

  it('names the www address while the app is open, once', () => {
    initSharedQuote();
    initSharedQuote();
    assert.deepEqual(canonicals(), [['link', 'canonical', WWW + '/printpricer/']]);
  });

  it('names no address while a quote is open, so sharing the page keeps the quote', async () => {
    initSharedQuote();
    openQuote();
    assert.deepEqual(canonicals(), []);
    await fire('shared-quote-open', 'click');
    assert.equal(canonicals().length, 1);
  });

  it('names no address on another host, where the saved data is a different set', () => {
    for (const origin of ['https://metacrystal.com', 'http://localhost:8000', 'https://www.metacrystal.com.evil.test']) {
      location.origin = origin;
      initSharedQuote();
      assert.deepEqual(canonicals(), [], origin);
    }
  });

  it('says what the page is in the title, the description and the card', () => {
    const html = fs.readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
    const metas = new Map([...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)">/g)].map(m => [m[1], m[2]]));
    const title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.match(title, /3D print price calculator/);
    assert.match(title, /Print Pricer/);
    assert.equal(metas.get('og:title'), title);
    assert.ok(metas.get('description').length > 50 && metas.get('description').length <= 160);
    assert.equal(metas.get('og:description'), metas.get('description'));
    assert.equal(metas.get('og:type'), 'website');
  });

  it('puts no address into the HTML itself, where a crawler would take it for every quote link', () => {
    const html = fs.readFileSync(new URL('../printpricer/index.html', import.meta.url), 'utf8');
    assert.doesNotMatch(html, /property="og:url"/);
    assert.doesNotMatch(html, /rel="canonical"/);
  });
});
