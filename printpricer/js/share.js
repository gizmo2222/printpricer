// Shareable read-only quote link. The quote lives in the URL fragment
// (#quote=<base64url JSON>), which browsers never send to a server. The
// payload holds only what the customer sees on the printed quote: no costs,
// margin, spool ids or customer fields. Anything decoded from a link is
// untrusted and validated before it reaches the page.

import { settings } from './state.js?v=82';
import { loadHistory, loadJobDetails } from './storage.js?v=82';
import { num, fmt, toCents, escapeHtml, formatHours, printBizHeader, cleanSymbol } from './utils.js?v=82';
import { toast } from './ui.js?v=82';

const MAX_ENCODED = 16384;
const MAX_FILAMENTS = 20;
const HASH_PREFIX = '#quote=';

const clip = (v, n) => String(v ?? '').slice(0, n);
const nonNeg = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };

// B5: days a quote stays valid. Blank (or missing, as on links made before
// B5) reads as the old fixed 14; 0 drops the line.
const DEFAULT_VALID_DAYS = 14;
export function validDays(v) {
  if (v == null || String(v).trim() === '') return DEFAULT_VALID_DAYS;
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 3650) : DEFAULT_VALID_DAYS;
}

// B7: quantity and price breaks. Both may come from an untrusted link, so
// anything that is not a whole quantity with finite, non-negative prices is
// dropped; at most MAX_BREAKS rows survive.
const MAX_BREAKS = 8;
const MAX_QTY = 1000000;
const wholeQty = v => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= MAX_QTY ? n : 0;
};
const okMoney = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export function cleanBreaks(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(r => r && typeof r === 'object' && wholeQty(r.qty) && okMoney(r.unitGross) && okMoney(r.gross))
    .slice(0, MAX_BREAKS)
    .map(r => ({ qty: wholeQty(r.qty), unitGross: r.unitGross, gross: r.gross }));
}

// Escaped text with line breaks kept.
const multiline = s => escapeHtml(s).replace(/\r?\n/g, '<br>');

// Customer-facing data only, built from an archive entry. The customer's name
// and contact go only on the printed quote ({ customer: true }), never into a
// share link.
// B43: printer, grams and print time are left out unless the box in Defaults
// is ticked. Left out here, not only hidden, because a link can be decoded.
export function quotePayload(e, { customer = false, details = loadJobDetails() } = {}) {
  const snap = e.settingsSnapshot || {};
  const b = e.breakdown || {};
  const shipping = num(b.shipping);
  const rows = e.filaments || [];
  const names = [...new Set(rows.map(f => clip(f.name, 200).trim()).filter(Boolean))];
  const p = {
    v: 1,
    name: clip(e.name, 200),
    date: num(new Date(e.date).getTime()),
    no: String(e.id).slice(-6),
    filaments: details
      ? rows.slice(0, MAX_FILAMENTS).map(f => ({ name: clip(f.name || 'Filament', 200), grams: num(f.grams) }))
      : names.slice(0, MAX_FILAMENTS).map(name => ({ name })),
    // B52: only copies of the app from before B52 print this amount.
    goods: num(b.total) - shipping,
    shipping,
    // B4: tax on top; entries from before B4 have no vat or gross.
    vatPct: num(e.vatPct),
    vat: num(b.vat),
    total: b.gross != null ? num(b.gross) : num(b.total),
    cur: e.currencySymbol ? cleanSymbol(e.currencySymbol) : '$',
    // B5: validity and payment terms as they were when the quote was stamped.
    valid: validDays(snap.quoteValidDays ?? settings.quoteValidDays),
    terms: clip((snap.paymentTerms ?? settings.paymentTerms) || '', 1000),
    biz: {
      name: clip((snap.businessName ?? settings.businessName) || '', 200),
      email: clip((snap.businessEmail ?? settings.businessEmail) || '', 200),
      notes: clip((snap.businessNotes ?? settings.businessNotes) || '', 1000),
    },
  };
  if (details) {
    p.printer = clip(e.printerName, 100);
    p.hours = num(e.hours);
    p.grams = num(e.grams);
  }
  const qty = wholeQty(e.quantity);
  if (qty > 1) p.qty = qty;
  const breaks = cleanBreaks(b.breaks);
  if (breaks.length) p.breaks = breaks;
  const cName = clip(e.customerName, 200).trim();
  const cContact = clip(e.customerContact, 500).trim();
  if (customer && (cName || cContact)) p.customer = { name: cName, contact: cContact };
  return p;
}

export function encodeQuote(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Returns a validated payload, or null for anything malformed. Never throws.
export function decodeQuote(str) {
  try {
    if (typeof str !== 'string' || !str || str.length > MAX_ENCODED) return null;
    if (!/^[A-Za-z0-9_-]+$/.test(str)) return null;
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!o || typeof o !== 'object' || Array.isArray(o) || o.v !== 1) return null;
    const biz = o.biz && typeof o.biz === 'object' ? o.biz : {};
    const fils = Array.isArray(o.filaments) ? o.filaments.slice(0, MAX_FILAMENTS) : [];
    const qty = wholeQty(o.qty);
    const breaks = cleanBreaks(o.breaks);
    const out = {
      v: 1,
      name: clip(o.name, 200),
      date: nonNeg(o.date),
      no: clip(o.no, 12),
      printer: clip(o.printer, 100),
      filaments: fils.map(f => ({
        name: clip(f && f.name, 200),
        grams: nonNeg(f && f.grams),
      })),
      hours: nonNeg(o.hours),
      grams: nonNeg(o.grams),
      goods: nonNeg(o.goods),
      shipping: nonNeg(o.shipping),
      vatPct: Math.min(100, nonNeg(o.vatPct)),
      vat: nonNeg(o.vat),
      total: nonNeg(o.total),
      cur: typeof o.cur === 'string' ? cleanSymbol(o.cur) : '$',
      valid: validDays(o.valid),
      terms: clip(o.terms, 1000),
      biz: {
        name: clip(biz.name, 200),
        email: clip(biz.email, 200),
        notes: clip(biz.notes, 1000),
      },
    };
    if (qty > 1) out.qty = qty;
    if (breaks.length) out.breaks = breaks;
    return out;
  } catch {
    return null;
  }
}

export function shareLink(payload) {
  return location.origin + location.pathname + HASH_PREFIX + encodeQuote(payload);
}

// The customer-facing quote markup, shared by the print popup and the link view.
export function quoteBodyHtml(p) {
  // B36: the payload holds one unit's time and grams, also in links already
  // sent, so the order's figures are worked out here.
  const qty = wholeQty(p.qty) || 1;
  const forAll = qty > 1 ? ` for all ${qty} units` : '';
  // B43: a quote without job details has names but no grams, no print time and
  // no printer; the column and the line for them go too.
  const rows = p.filaments || [];
  const showGrams = rows.some(f => num(f.grams) > 0);
  const fil = rows.map(f =>
    `<tr><td>${escapeHtml(f.name || 'Filament')}</td>${showGrams ? `<td style="text-align:right;font-variant-numeric:tabular-nums">${(num(f.grams) * qty).toFixed(1)}&nbsp;g</td>` : ''}</tr>`
  ).join('');
  const job = [];
  if (num(p.hours) > 0) job.push(`Print time${forAll}: ${formatHours(num(p.hours) * qty)}`);
  if (num(p.grams) > 0) job.push(`Total filament${job.length ? '' : forAll}: ${(num(p.grams) * qty).toFixed(1)} g`);
  const shipping = Math.max(0, num(p.shipping));
  const vat = Math.max(0, num(p.vat));
  // The symbol is cleaned (no HTML characters), escaped anyway.
  const money = n => escapeHtml(fmt(num(n), p.cur || '$'));
  // B52: the item line is the printed total less the printed shipping and VAT,
  // so the lines add up to the cent. Worked out here and not in the payload,
  // so links already sent add up too.
  const item = Math.max(0, toCents(num(p.total)) - toCents(shipping) - toCents(vat)) / 100;
  const lines = [`<tr><td>3D printed item</td><td>${money(item)}</td></tr>`];
  if (shipping > 0) lines.push(`<tr><td>Shipping</td><td>${money(shipping)}</td></tr>`);
  if (vat > 0) lines.push(`<tr><td>VAT / sales tax (${num(p.vatPct)}%)</td><td>${money(vat)}</td></tr>`);
  const biz = p.biz || {};
  const days = validDays(p.valid);
  const until = new Date(num(p.date));
  until.setDate(until.getDate() + days);
  const c = p.customer || {};
  const customer = c.name || c.contact
    ? `<div class="quote-to"><div class="quote-label">Prepared for</div>${c.name ? `<div class="quote-to-name">${escapeHtml(c.name)}</div>` : ''}${c.contact ? `<div>${multiline(c.contact)}</div>` : ''}</div>`
    : '';
  // B7: quantity line and price-break table, only when the quote has them.
  const qtyLine = qty > 1
    ? `<div class="sub quote-qty">Quantity ${qty}, ${money(num(p.total) / qty)} per unit</div>`
    : '';
  const breaks = cleanBreaks(p.breaks);
  const breakTable = breaks.length ? `<div class="quote-label">Quantity pricing</div>
<table class="quote-breaks">
  <thead><tr><th>Quantity</th><th style="text-align:right">Per unit</th><th style="text-align:right">Total</th></tr></thead>
  <tbody>${breaks.map(r => `<tr><td>${r.qty}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${money(r.unitGross)}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${money(r.gross)}</td></tr>`).join('')}</tbody>
</table>` : '';
  const terms = p.terms ? `<div class="quote-terms"><div class="quote-label">Payment terms</div><div>${multiline(p.terms)}</div></div>` : '';
  return `
${printBizHeader(biz)}

<h1>Quote · ${escapeHtml(p.name)}</h1>
<div class="sub">Quote #${escapeHtml(p.no)} · Issued ${new Date(num(p.date)).toLocaleDateString()}${days ? ' · Valid until ' + until.toLocaleDateString() : ''}${p.printer ? ' · ' + escapeHtml(p.printer) : ''}</div>
${customer}

${fil ? `<table>
  <thead><tr><th>Filament</th>${showGrams ? `<th style="text-align:right">Used${forAll}</th>` : ''}</tr></thead>
  <tbody>${fil}</tbody>
</table>` : ''}
${job.length ? `<div class="sub">${job.join(' · ')}</div>` : ''}

<table class="totals">
  ${lines.join('\n')}
  <tr class="total-row"><td>Total</td><td>${money(p.total)}</td></tr>
</table>${qtyLine}${breakTable}

${terms}
<div class="meta">${days ? `Quote valid ${days} day${days === 1 ? '' : 's'} from issue.` : ''}${biz.name ? '' : ' Quoted via Print Pricer.'}</div>
`;
}

export async function copyShareLink(id) {
  const e = loadHistory().find(x => x.id === id);
  if (!e) return;
  const url = shareLink(quotePayload(e));
  try {
    await navigator.clipboard.writeText(url);
    toast('Quote link copied');
  } catch {
    window.prompt('Copy this quote link', url);
  }
}

// B48: the address search engines should list. Safari on iPhone is reported to
// share and bookmark this address instead of the one in the address bar (WebKit
// bug 250317), so the link is only there when that does no harm: not while a
// quote is open, because the quote sits after the #, and not on another host,
// because saved data stays with the host it was saved on.
const PAGE_URL = 'https://www.metacrystal.com/printpricer/';
let canonical = null;
function nameAddress(on) {
  const wanted = on && PAGE_URL.startsWith(globalThis.location?.origin + '/');
  if (wanted && !canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = PAGE_URL;
    document.head.appendChild(canonical);
  } else if (!wanted && canonical) {
    canonical.remove();
    canonical = null;
  }
}

function hideShared() {
  document.getElementById('shared-quote').hidden = true;
  document.body.classList.remove('is-shared-quote');
  nameAddress(true);
}

function showShared() {
  const loc = globalThis.location;
  if (!loc) return;
  const hash = loc.hash || '';
  if (!hash.startsWith(HASH_PREFIX)) { hideShared(); return; }
  const p = decodeQuote(hash.slice(HASH_PREFIX.length));
  if (!p) {
    hideShared();
    toast('This quote link is damaged', true);
    return;
  }
  document.getElementById('shared-quote-body').innerHTML = quoteBodyHtml(p);
  document.getElementById('shared-quote').hidden = false;
  document.body.classList.add('is-shared-quote');
  nameAddress(false);
}

let wired = false;
export function initSharedQuote() {
  if (!wired) {
    wired = true;
    document.getElementById('shared-quote-open').addEventListener('click', () => {
      const loc = globalThis.location;
      if (loc) history.replaceState(null, '', loc.pathname + (loc.search || ''));
      hideShared();
    });
    document.getElementById('shared-quote-print').addEventListener('click', () => window.print());
    if (typeof window.addEventListener === 'function') window.addEventListener('hashchange', showShared);
  }
  showShared();
}
