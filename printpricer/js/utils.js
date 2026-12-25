// Shared helpers with no app state. Most are pure; downloadFile and resizeImageToDataUrl touch the DOM.

export function num(v) {
  const n = parseFloat(v);
  return isFinite(n) ? n : 0;
}

// Currency symbol used by fmt. utils.js imports nothing, so calc.js pushes
// the setting in with setCurrencySymbol. Settings are group data, so the
// symbol is cleaned here: no HTML characters, no digits, no spaces, at most
// 4 characters (the rules limit), '$' when nothing is left.
let currencySymbol = '$';
export function cleanSymbol(s) {
  const t = String(s ?? '').replace(/[<>&"'`=\\\s\d.,+-]/g, '').slice(0, 4);
  return t || '$';
}
export function setCurrencySymbol(s) { currencySymbol = cleanSymbol(s); }
export function getCurrencySymbol() { return currencySymbol; }

// Whole cents, rounded half up on the decimal representation: 1.005 gives 101,
// where 1.005 * 100 falls just short of 100.5. These are the cents fmt prints.
export function toCents(n) {
  const abs = Math.abs(n);
  const cents = Math.round(Number(abs + 'e2'));
  // Tiny and huge numbers read as 1e-7 or 1e+21 and take no second exponent.
  return (n < 0 ? -1 : 1) * (isFinite(cents) ? cents : Math.round(abs * 100));
}

// Money with 2 decimals, rounding half up on the decimal representation
// (1.005 → $1.01, where toFixed gives $1.00). Negative amounts render as
// "-$0.45". Callers must not add their own sign in front of a negative value.
// `sym` overrides the current symbol (archive entries keep their own).
export function fmt(n, sym) {
  const c = sym === undefined ? currencySymbol : cleanSymbol(sym);
  if (!isFinite(n)) return c + n.toFixed(2);
  const abs = Math.abs(n);
  const cents = toCents(abs);
  // Huge amounts, whose cents read as an exponent, fall back to toFixed.
  if (!isFinite(cents) || String(cents).includes('e')) {
    return (n < 0 ? '-' : '') + c + abs.toFixed(2);
  }
  const digits = String(cents).padStart(3, '0');
  const text = digits.slice(0, -2) + '.' + digits.slice(-2);
  return (n < 0 && cents > 0 ? '-' : '') + c + text;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Group-synced values are untrusted: any member can write any string the
// Firestore rules allow. These two helpers gate values that go into a CSS
// declaration or an <img src>, where escapeHtml alone is not enough.

// A hex colour (#rgb, #rgba, #rrggbb, #rrggbbaa), else the fallback.
export function safeColor(c, fallback = '') {
  return typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : fallback;
}

// An inline raster image data URL, else ''. Blocks remote URLs (tracking
// beacons) and non-image schemes in synced photo lists.
export function safeImageSrc(src) {
  return typeof src === 'string' &&
    /^data:image\/(?:jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=\s]*$/i.test(src) ? src : '';
}

export function formatHours(h) {
  const { hrs, mins } = splitHours(h);
  return `${hrs}h ${mins}m`;
}

// Parse "1d 2h 3m 4s" or "1:23:45" → hours.
export function parseTimeStr(s) {
  let total = 0;
  const d = s.match(/(\d+)\s*d/i);   if (d)   total += parseInt(d[1])   * 86400;
  const h = s.match(/(\d+)\s*h/i);   if (h)   total += parseInt(h[1])   * 3600;
  const m = s.match(/(\d+)\s*m(?!s)/i); if (m) total += parseInt(m[1])   * 60;
  const sec = s.match(/(\d+)\s*s(?!\w)/i); if (sec) total += parseInt(sec[1]);
  if (total === 0) {
    const c = s.match(/(\d+):(\d{1,2}):(\d{1,2})/);
    if (c) total = (+c[1]) * 3600 + (+c[2]) * 60 + (+c[3]);
  }
  return total / 3600;
}

// requestAnimationFrame-debounced wrapper. The returned function may be
// called many times per frame; the underlying fn runs once on the next
// frame. Used to coalesce burst updates (e.g. multiple Firestore listener
// emissions in the same tick).
export function rafDebounce(fn) {
  let scheduled = false;
  let latest = [];
  return (...args) => {
    latest = args;
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      fn(...latest);
    });
  };
}

// Split decimal hours into whole hours and minutes (0-59), rounding to the
// nearest minute first so 2.9997 h becomes 3 h 0 m, never 2 h 60 m.
export function splitHours(h) {
  const total = Math.round((Number(h) || 0) * 60);
  return { hrs: Math.floor(total / 60), mins: total % 60 };
}

// B50: a spool logs every change of its count in `refillHistory`, newest last.
// The rules stop at 1000 lines; 200 keep a spool under some 30 kB, in
// localStorage and in its synced document.
export const SPOOL_LOG_MAX = 200;

/** Add a line { op, grams, afterGrams, ... } to a spool's log, dated now. */
export function logSpoolChange(spool, line) {
  const log = Array.isArray(spool.refillHistory) ? spool.refillHistory : [];
  spool.refillHistory = [...log, { date: Date.now(), ...line }].slice(-SPOOL_LOG_MAX);
}

// 8 characters from a 31-letter alphabet (no I, L, O, 0, 1), formatted
// ABCD-EFGH: about 8.5e11 codes. Uses crypto.getRandomValues with rejection
// sampling so every letter is equally likely.
export function generateJoinCode() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const limit = 256 - (256 % alphabet.length); // 248: bytes at or above are biased
  let s = '';
  while (s.length < 8) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    for (const b of bytes) {
      if (b < limit && s.length < 8) s += alphabet[b % alphabet.length];
    }
  }
  return s.slice(0, 4) + '-' + s.slice(4);
}

// Convert an array of objects to a CSV string. Headers are the union of all
// keys in order of first appearance, with overrides supported.
export function toCsv(rows, columns) {
  if (!rows.length) return '';
  const cols = columns || [...rows.reduce((set, r) => {
    Object.keys(r).forEach(k => set.add(k));
    return set;
  }, new Set())];
  const escape = v => {
    if (v == null) return '';
    let s = String(v);
    // Neutralise spreadsheet formulas (CSV injection): a text cell starting
    // with = + - @ tab or CR gets a leading apostrophe. Plain numbers pass.
    if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+(\.\d+)?$/.test(s)) s = "'" + s;
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const header = cols.map(escape).join(',');
  const body = rows.map(r => cols.map(c => escape(r[c])).join(',')).join('\n');
  return header + '\n' + body + '\n';
}

// Trigger a browser download of arbitrary text content.
export function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 100);
}

// ---------- printable sheets ----------
// One page shell for every print popup (spec sheet, catalog, quote). `title`
// is plain text and escaped here; `body` is HTML the caller has already
// escaped; `css` is the sheet's own rules, added after the shared base. The
// auto-print script keeps its closing tag escaped (<\/script>) so the shell
// stays safe to inline.
const PRINT_BASE_CSS = `
  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #16202d; margin: 32px auto; padding: 0 24px; }
  table { width: 100%; border-collapse: collapse; }
  .biz { margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1.5px solid #16202d; }
  .biz-name { font-size: 22px; font-weight: 700; letter-spacing: 0.5px; margin-bottom: 2px; }
  .biz-notes { color: #6a7585; font-size: 13px; line-height: 1.5; }
  .biz-email { color: #1f4e7a; font-size: 13px; margin-top: 4px; }`;

export function printShell({ title, css = '', body, width = 720 }) {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<title>${escapeHtml(title)}</title>
<style>${PRINT_BASE_CSS}
  body { max-width: ${Math.round(num(width)) || 720}px; }
${css}
</style></head><body>
${body}
<script>window.onload = () => setTimeout(() => window.print(), 100);<\/script>
</body></html>`;
}

// Business letterhead shared by the catalog and the quote; empty without a name.
export function printBizHeader({ name, notes, email } = {}) {
  if (!name) return '';
  return `<div class="biz">
        <div class="biz-name">${escapeHtml(name)}</div>
        ${notes ? `<div class="biz-notes">${escapeHtml(notes)}</div>` : ''}
        ${email ? `<div class="biz-email">${escapeHtml(email)}</div>` : ''}
      </div>`;
}

// Resize an image File to a JPEG data URL with a max long-edge dimension.
// We store photos as data URLs in localStorage / Firestore; resizing here
// keeps each photo to ~50–200KB so we don't blow past the 1MB Firestore
// document limit even with multiple products in a group.
//
// Validates the file type up front so the user gets a specific error
// (e.g. "HEIC isn't supported — convert to JPEG first") instead of a
// generic decode failure deep inside the canvas pipeline.
//
// B27: decoding goes through createImageBitmap, which decodes off the main
// thread, and a second createImageBitmap call shrinks the bitmap to the
// target size (also off the main thread) before it reaches the canvas.
// Browsers without it fall back to an <img> on an object URL, so the
// original file is never turned into a base64 string first.
export async function resizeImageToDataUrl(file, maxDim = 800, quality = 0.82) {
  if (!file) throw new Error('No file selected');
  const type = (file.type || '').toLowerCase();
  const name = file.name || 'photo';
  if (!type.startsWith('image/')) throw new Error(`${name} is not an image file`);
  // HEIC/HEIF (iPhone default): most desktop browsers can't decode these
  // without OS-level support. Reject early with a helpful hint so the
  // user doesn't get a mysterious "could not load" toast.
  if (type === 'image/heic' || type === 'image/heif' || /\.(heic|heif)$/i.test(name)) {
    throw new Error(`HEIC photos aren't supported. Most phones can share or export as JPEG instead.`);
  }

  const src = await decodeImage(file, name);
  let { width, height } = src;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width  = Math.max(1, Math.round(width  * scale));
    height = Math.max(1, Math.round(height * scale));
  }
  let small = src;
  if (src.close && (width !== src.width || height !== src.height)) {
    // Not every engine honours the resize options; drawImage below scales
    // whatever comes back, so a full-size bitmap still works.
    try {
      small = await createImageBitmap(src, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' });
    } catch { small = src; }
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width  = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    // JPEG has no alpha: paint white first so transparent PNG/WebP
    // photos don't come out black.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(small, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    if (small !== src && small.close) small.close();
    if (src.close) src.close();
  }
}

// An ImageBitmap where the browser has createImageBitmap, else a loaded <img>.
async function decodeImage(file, name) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file); } catch { /* the <img> path reports the error */ }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Couldn't decode ${name} — file may be corrupt or in an unsupported format`));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
