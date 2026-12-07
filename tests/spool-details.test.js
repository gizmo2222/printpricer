// B22: spool detail fields and stock value, pure helpers and CSV aliases.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import './helpers/env.js';
import { normalizeSpoolDetails, spoolValue, stockValue, daysSince, spoolDetailText, parseSpoolCsv } from '../printpricer/js/spools.js';

describe('normalizeSpoolDetails', () => {
  it('trims and caps text at 100, keeps only YYYY-MM-DD dates', () => {
    assert.deepEqual(normalizeSpoolDetails({ vendor: ' A ', location: 'y'.repeat(120), purchasedAt: '2026-12-01', driedAt: 'soon' }),
      { vendor: 'A', location: 'y'.repeat(100), purchasedAt: '2026-12-01', driedAt: '' });
    assert.deepEqual(normalizeSpoolDetails(), { location: '', vendor: '', purchasedAt: '', driedAt: '' });
  });
});

describe('spoolValue and stockValue', () => {
  it('is remaining kg times cost per kg, never negative', () => {
    assert.equal(spoolValue({ remainingGrams: 250, costPerKg: 24 }), 6);
    assert.equal(spoolValue({ remainingGrams: -5, costPerKg: 24 }), 0);
    assert.equal(spoolValue({ remainingGrams: '500', costPerKg: 'x' }), 0);
    assert.equal(stockValue([{ remainingGrams: 1000, costPerKg: 20 }, { remainingGrams: 500, costPerKg: 30 }]), 35);
    assert.equal(stockValue(null), 0);
  });
});

describe('daysSince and spoolDetailText', () => {
  const now = new Date(2026, 11, 7, 15, 0);
  it('counts local days', () => {
    assert.equal(daysSince('2026-12-07', now), 0);
    assert.equal(daysSince('2026-11-30', now), 7);
    assert.equal(daysSince('', now), null);
    assert.equal(daysSince('bad', now), null);
  });
  it('joins what is set', () => {
    assert.equal(spoolDetailText({}, now), '');
    assert.equal(spoolDetailText({ vendor: 'V', driedAt: '2026-12-06' }, now), 'V · dried yesterday');
    assert.equal(spoolDetailText({ location: 'Shelf', driedAt: '2026-12-07' }, now), 'at Shelf · dried today');
    assert.equal(spoolDetailText({ driedAt: '2027-01-01' }, now), '');
  });
});

describe('CSV import vendor and location', () => {
  it('maps vendor/brand and location columns, leaving blanks off', () => {
    const { spools } = parseSpoolCsv('name,brand,location\nA,Polymaker,Box 1\nB,,\n', 100);
    assert.equal(spools[0].vendor, 'Polymaker');
    assert.equal(spools[0].location, 'Box 1');
    assert.equal('vendor' in spools[1], false);
    assert.equal('location' in spools[1], false);
  });
});
