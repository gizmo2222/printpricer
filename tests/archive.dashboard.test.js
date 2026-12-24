import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { resetApp } from './helpers/reset.js';
import { HISTORY_KEY } from '../printpricer/js/state.js';
import { summarizeArchive, renderDashboard, renderHistory } from '../printpricer/js/archive.js';

// Local-time ISO string for a day in a month (month is 1-based).
const at = (y, m, d = 15) => new Date(y, m - 1, d, 12, 0, 0).toISOString();

function entry(over = {}) {
  return {
    id: Math.random(),
    name: 'Part',
    date: at(2026, 3),
    hours: 2,
    printerId: 'p1',
    printerName: 'Mk4',
    breakdown: { electricity: 0.6, margin: 3, total: 20, fees: 2, net: 18 },
    settingsSnapshot: { kwh: '0.30' },
    ...over,
  };
}

const NOW = new Date(2026, 2, 20); // March 2026, local

describe('summarizeArchive', () => {
  it('returns the last N local months oldest first, across a year boundary', () => {
    const s = summarizeArchive([], { months: 4, now: NOW });
    assert.deepEqual(s.months.map(r => r.ym), ['2025-12', '2026-01', '2026-02', '2026-03']);
    assert.equal(summarizeArchive([], { now: NOW }).months.length, 12);
  });

  it('groups entries into their local month across the year boundary', () => {
    const s = summarizeArchive([
      entry({ date: at(2025, 12, 31) }),
      entry({ date: at(2026, 1, 1) }),
      entry({ date: at(2026, 1, 20) }),
    ], { months: 4, now: NOW });
    const by = Object.fromEntries(s.months.map(r => [r.ym, r.quotes]));
    assert.deepEqual(by, { '2025-12': 1, '2026-01': 2, '2026-02': 0, '2026-03': 0 });
    assert.equal(s.months[1].revenue, 40);
    assert.equal(s.months[1].margin, 6);
    assert.equal(s.months[1].hours, 4);
  });

  it('drops entries before the window and after the current month', () => {
    const s = summarizeArchive([
      entry({ date: at(2025, 3) }),   // 13 months back, outside 12
      entry({ date: at(2025, 4) }),   // first month of the window
      entry({ date: at(2026, 4) }),   // next month
    ], { now: NOW });
    assert.equal(s.months[0].ym, '2025-04');
    assert.equal(s.totals.quotes, 1);
    assert.equal(s.months[0].quotes, 1);
  });

  it('kWh is electricity over the snapshot rate, 0 when either is not positive', () => {
    const s = summarizeArchive([
      entry({ breakdown: { electricity: 0.6, total: 10 }, settingsSnapshot: { kwh: 0.3 } }),
      entry({ breakdown: { electricity: 0.6, total: 10 }, settingsSnapshot: { kwh: '' } }),
      entry({ breakdown: { electricity: 0.6, total: 10 }, settingsSnapshot: { kwh: 0 } }),
      entry({ breakdown: { electricity: 0, total: 10 }, settingsSnapshot: { kwh: 0.3 } }),
      entry({ breakdown: { total: 10 } }),
    ], { now: NOW });
    const mar = s.months.at(-1);
    assert.ok(Math.abs(mar.kwh - 2) < 1e-9);
    assert.ok(Math.abs(s.totals.kwh - 2) < 1e-9);
  });

  it('net falls back to total minus fees when net is missing', () => {
    const s = summarizeArchive([
      entry({ breakdown: { total: 50, fees: 5 } }),
      entry({ breakdown: { total: 10, fees: 1, net: 9 } }),
      entry({ breakdown: { total: 8 } }),
    ], { now: NOW });
    assert.equal(s.months.at(-1).net, 45 + 9 + 8);
    assert.equal(s.months.at(-1).revenue, 68);
  });

  it('skips entries with an unparseable date and bad numbers read as 0', () => {
    const s = summarizeArchive([
      entry({ date: 'not a date' }),
      entry({ date: undefined }),
      null,
      entry({ hours: 'x', breakdown: { total: 'abc', margin: null } }),
    ], { now: NOW });
    assert.equal(s.totals.quotes, 1);
    assert.equal(s.totals.revenue, 0);
    assert.equal(s.totals.hours, 0);
  });

  it('groups printers by id, null printer as "No printer", sorted by hours desc', () => {
    const s = summarizeArchive([
      entry({ printerId: 'p1', printerName: 'Mk4', hours: 1 }),
      entry({ printerId: 'p1', printerName: 'Mk4', hours: 2 }),
      entry({ printerId: 'p2', printerName: 'X1C', hours: 5 }),
      entry({ printerId: null, printerName: null, hours: 0.5 }),
      entry({ printerId: 'p3', printerName: 'Old', hours: 9, date: at(2024, 1) }), // outside window
    ], { now: NOW });
    assert.deepEqual(s.printers.map(p => [p.name, p.quotes, p.hours]),
      [['X1C', 1, 5], ['Mk4', 2, 3], ['No printer', 1, 0.5]]);
    assert.ok(Math.abs(s.printers[1].kwh - 4) < 1e-9);
  });
});

describe('B41: quotes not won yet', () => {
  const quote = (status, total, date = at(2026, 3)) => entry({ status, date, breakdown: { total } });

  it('once one is accepted, printed or paid, only those count', () => {
    for (const won of ['accepted', 'printed', 'paid']) {
      const s = summarizeArchive([
        quote(won, 20), quote('sent', 5), quote('draft', 7), quote(undefined, 9, at(2026, 2)),
      ], { now: NOW });
      assert.equal(s.wonOnly, true);
      assert.deepEqual(s.open, { quotes: 3, revenue: 21 });
      assert.equal(s.totals.quotes, 1);
      assert.equal(s.totals.revenue, 20);
      assert.deepEqual(s.months.slice(-2).map(m => m.revenue), [0, 20]);
      assert.deepEqual(s.printers.map(p => [p.quotes, p.hours]), [[1, 2]]);
    }
  });

  it('with no won quote in the window every entry counts, as before', () => {
    const s = summarizeArchive([
      quote('sent', 5), quote(undefined, 9), quote('paid', 100, at(2024, 1)), // paid, but too old to count
    ], { now: NOW });
    assert.equal(s.wonOnly, false);
    assert.deepEqual(s.open, { quotes: 0, revenue: 0 });
    assert.equal(s.totals.quotes, 2);
    assert.equal(s.totals.revenue, 14);
  });

  it('the dashboard and the count above the list say so', () => {
    resetApp();
    const now = new Date().toISOString();
    const show = rows => {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(rows));
      const origCreate = document.createElement;
      document.createElement = tag => Object.assign(origCreate(tag), { querySelector: () => ({ textContent: '' }) });
      try { renderHistory(); } finally { document.createElement = origCreate; }
      return [el('archive-dashboard-body').innerHTML, el('block-detail-archive').innerHTML];
    };
    let [body, callout] = show([quote('paid', 20, now), quote('sent', 5, now), quote('draft', 7.5, now)]);
    assert.match(body, /Only accepted, printed and paid quotes count here\. 2 quotes not won yet: \$12\.50\./);
    assert.match(callout, /^1 OF 3 WON · \$20\.00</);
    [body] = show([quote('paid', 20, now), quote('sent', 5, now)]);
    assert.match(body, / 1 quote not won yet: \$5\.00\./);
    [body, callout] = show([quote('paid', 20, now)]);
    assert.doesNotMatch(body, /not won yet/);
    assert.match(callout, /^1 OF 1 WON · \$20\.00</);
    [body, callout] = show([quote('sent', 5, now), quote(undefined, 7.5, now)]);
    assert.doesNotMatch(body, /not won yet/);
    assert.match(callout, /^2 · \$12\.50 TOTAL</);
  });
});

describe('renderDashboard', () => {
  beforeEach(() => resetApp());
  const now = new Date();
  const thisMonth = () => new Date(now.getFullYear(), now.getMonth(), 1, 12).toISOString();

  it('is hidden when the window has no entries', () => {
    renderDashboard([]);
    assert.equal(el('archive-dashboard').hasAttribute('hidden'), true);
    assert.equal(el('archive-dashboard-body').innerHTML, '');
    renderDashboard([entry({ date: at(now.getFullYear() - 2, 1) })]);
    assert.equal(el('archive-dashboard').hasAttribute('hidden'), true);
  });

  it('draws 12 revenue bars, 12 net bars and a title per month', () => {
    renderDashboard([entry({ date: thisMonth() })]);
    const html = el('archive-dashboard-body').innerHTML;
    assert.equal(el('archive-dashboard').hasAttribute('hidden'), false);
    assert.equal((html.match(/class="dash-rev"/g) || []).length, 12);
    assert.equal((html.match(/class="dash-net"/g) || []).length, 12);
    assert.equal((html.match(/<title>/g) || []).length, 12);
    assert.match(html, /<svg[^>]*role="img"[^>]*aria-label="Monthly revenue[^"]*\$20\.00/);
    assert.match(html, /Revenue<\/span><span class="dash-v">\$20\.00/);
    assert.match(html, /Net<\/span><span class="dash-v">\$18\.00/);
    assert.match(html, /<span[^>]*>Markup<\/span><span class="dash-v">/);
    assert.doesNotMatch(html, />Margin</);
    assert.match(html, /kWh<\/span><span class="dash-v">2\.0/);
  });

  it('escapes printer names in the table', () => {
    renderDashboard([entry({ date: thisMonth(), printerName: '<img src=x onerror=alert(1)>' })]);
    const html = el('archive-dashboard-body').innerHTML;
    assert.ok(!html.includes('<img'));
    assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  });

  it('renderHistory refreshes it, including when the archive is empty', () => {
    const origCreate = document.createElement;
    document.createElement = tag => {
      const e = origCreate(tag);
      e.querySelector = () => ({ textContent: '' });
      return e;
    };
    localStorage.setItem(HISTORY_KEY, JSON.stringify([entry({ date: thisMonth() })]));
    try { renderHistory(); } finally { document.createElement = origCreate; }
    assert.equal(el('archive-dashboard').hasAttribute('hidden'), false);
    localStorage.setItem(HISTORY_KEY, '[]');
    renderHistory();
    assert.equal(el('archive-dashboard').hasAttribute('hidden'), true);
  });
});
