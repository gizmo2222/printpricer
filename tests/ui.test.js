import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { el } from './helpers/env.js';
import { updateSyncIndicator } from '../printpricer/js/ui.js';

describe('updateSyncIndicator', () => {
  it('keeps showing syncing when a write starts during the synced flash', async () => {
    updateSyncIndicator(1);
    updateSyncIndicator(0);
    updateSyncIndicator(1);
    await new Promise(r => setTimeout(r, 1600));
    const s = el('sync-indicator');
    assert.match(s.textContent, /syncing 1/);
    assert.ok(s.classList.contains('pending'));
    updateSyncIndicator(0);
  });
});
