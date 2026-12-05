// Shareable read-only quote link. The quote lives in the URL fragment
// (#quote=<base64url JSON>), which browsers never send to a server. The
// payload holds only what the customer sees on the printed quote: no costs,
// margin, spool ids or customer fields. Anything decoded from a link is
// untrusted and validated before it reaches the page.

import { settings } from './state.js?v=56';
import { loadHistory } from './storage.js?v=56';
import { num, fmt, escapeHtml, formatHours, printBizHeader, cleanSymbol } from './utils.js?v=56';
import { toast } from './ui.js?v=56';

const MAX_ENCODED = 16384;
const MAX_FILAMENTS = 20;
const HASH_PREFIX = '#quote=';

const clip = (v, n) => String(v ?? '').slice(0, n);
const nonNeg = v => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; };

// Customer-facing data only, built from an archive entry.
export function quotePayload(e) {
  const snap = e.settingsSnapshot || {};
  const b = e.breakdown || {};
  const shipping = num(b.shipping);
  return {
    v: 1,
    name: clip(e.name, 200),
    date: num(new Date(e.date).getTime()),
    no: String(e.id).slice(-6),
    printer: clip(e.printerName, 100),
    filaments: (e.filaments || []).slice(0, MAX_FILAMENTS)
      .map(f => ({ name: clip(f.name || 'Filament', 200), grams: num(f.grams) })),
    hours: num(e.hours),
    grams: num(e.grams),
    goods: num(b.total) - shipping,
    shipping,
    // B4: tax on top; entries from before B4 have no vat or gross.
    vatPct: num(e.vatPct),
    vat: num(b.vat),
    total: b.gross != null ? num(b.gross) : num(b.total),
    cur: e.currencySymbol ? cleanSymbol(e.currencySymbol) : '$',
    biz: {
      name: clip((snap.businessName ?? settings.businessName) || '', 200),
      email: clip((snap.businessEmail ?? settings.businessEmail) || '', 200),
      notes: clip((snap.businessNotes ?? settings.businessNotes) || '', 1000),
    },
  };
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
    return {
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
      biz: {
        name: clip(biz.name, 200),
        email: clip(biz.email, 200),
        notes: clip(biz.notes, 1000),
      },
    };
  } catch {
    return null;
  }
}

export function shareLink(payload) {
  return location.origin + location.pathname + HASH_PREFIX + encodeQuote(payload);
}

// The customer-facing quote markup, shared by the print popup and the link view.
export function quoteBodyHtml(p) {
  const fil = (p.filaments || []).map(f =>
    `<tr><td>${escapeHtml(f.name || 'Filament')}</td><td style="text-align:right;font-variant-numeric:tabular-nums">${num(f.grams).toFixed(1)}&nbsp;g</td></tr>`
  ).join('');
  const shipping = num(p.shipping);
  // The symbol is cleaned (no HTML characters), escaped anyway.
  const money = n => escapeHtml(fmt(num(n), p.cur || '$'));
  const lines = [`<tr><td>3D printed item</td><td>${money(p.goods)}</td></tr>`];
  if (shipping > 0) lines.push(`<tr><td>Shipping</td><td>${money(shipping)}</td></tr>`);
  if (num(p.vat) > 0) lines.push(`<tr><td>VAT / sales tax (${num(p.vatPct)}%)</td><td>${money(p.vat)}</td></tr>`);
  const biz = p.biz || {};
  return `
${printBizHeader(biz)}

<h1>Quote · ${escapeHtml(p.name)}</h1>
<div class="sub">${new Date(num(p.date)).toLocaleDateString()} · Quote #${escapeHtml(p.no)}${p.printer ? ' · ' + escapeHtml(p.printer) : ''}</div>

${fil ? `<table>
  <thead><tr><th>Filament</th><th style="text-align:right">Used</th></tr></thead>
  <tbody>${fil}</tbody>
</table>` : ''}
<div class="sub">Print time: ${formatHours(num(p.hours))}${num(p.grams) ? ' · Total filament: ' + num(p.grams).toFixed(1) + ' g' : ''}</div>

<table class="totals">
  ${lines.join('\n')}
  <tr class="total-row"><td>Total</td><td>${money(p.total)}</td></tr>
</table>

<div class="meta">Quote valid 14 days from issue.${biz.name ? '' : ' Quoted via Print Pricer.'}</div>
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

function hideShared() {
  document.getElementById('shared-quote').hidden = true;
  document.body.classList.remove('is-shared-quote');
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
