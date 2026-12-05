// Cost calculation + the breakdown rendering on the Estimate sheet.
// Also drives:
//   - recalc-flash on values that actually changed (visibility of system status)
//   - sticky total bar visibility
//   - earned block-detail callouts on Estimate sheet headers

import { settings, filaments, addons, MARKETPLACE_PRESETS } from './state.js?v=54';
import { getActivePrinter } from './storage.js?v=54';
import { num, fmt, formatHours, escapeHtml } from './utils.js?v=54';
import { activePane } from './ui.js?v=54';

const lastValues = {};

function setValue(id, str) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.textContent !== str) {
    el.textContent = str;
    if (lastValues[id] !== undefined) {
      el.classList.remove('flashed');
      // double-rAF so the no-transition class application registers, then transition runs back
      requestAnimationFrame(() => {
        el.classList.add('flashed');
        requestAnimationFrame(() => el.classList.remove('flashed'));
      });
    }
    lastValues[id] = str;
  }
}

// Resolve marketplace fees from settings into a flat shape. Returns the
// computed fee for a given gross price.
export function computeFees(price) {
  const presetKey = settings.marketplacePreset || 'none';
  let preset = MARKETPLACE_PRESETS[presetKey] || MARKETPLACE_PRESETS.none;
  if (presetKey === 'custom') {
    preset = {
      label:       'Custom',
      listingFee: num(settings.marketplaceCustomListing),
      txnPct:      num(settings.marketplaceCustomTxnPct),
      paymentPct:  num(settings.marketplaceCustomPaymentPct),
      paymentFlat: num(settings.marketplaceCustomPaymentFlat),
    };
  }
  const fee = preset.listingFee
            + price * (preset.txnPct / 100)
            + price * (preset.paymentPct / 100)
            + preset.paymentFlat;
  return { fee, preset, presetKey };
}

// Lowest price whose net after marketplace fees covers `cost`. Fees are
// fixed + price * rate, so price - fee(price) = cost solves directly.
// Infinity when the percentage fees reach 100% (no price breaks even).
export function breakEvenPrice(cost) {
  const { fee: fixed, preset } = computeFees(0);
  const rate = (preset.txnPct + preset.paymentPct) / 100;
  if (rate >= 1) return Infinity;
  return (cost + fixed) / (1 - rate);
}

// User-entered magnitudes can never be negative.
const pos = v => Math.max(0, num(v));

// The one cost pipeline. Pure: reads only `settings`, never the DOM, so the
// Estimate sheet (recalc), the product catalog and spec sheet
// (computeProductBreakdown) all price the same inputs identically.
// Every user-entered magnitude goes through `pos`; printer watts and rate
// are read with `num` (normalised when the printer is saved).
export function computeCost({
  hours = 0, filaments: fils = [], printer = null,
  laborMinutes = 0, packagingCost = 0, shippingCost = 0, bom = [],
} = {}) {
  const h = pos(hours);
  const filList = fils || [];
  const filGrams = filList.reduce((s, f) => s + pos(f.grams), 0);
  const filCost  = filList.reduce((s, f) => s + (pos(f.grams) / 1000) * pos(f.costPerKg), 0);

  const watts      = printer ? num(printer.watts) : 0;
  const hourlyRate = printer ? num(printer.hourlyRate) : 0;
  const kwh        = num(settings.kwh);
  const electricity = (watts / 1000) * h * kwh;
  const timeCost    = h * hourlyRate;

  // Add-ons: labor, packaging, shipping
  const laborCost = (pos(laborMinutes) / 60) * num(settings.laborRate);
  const pack = pos(packagingCost);
  const ship = pos(shippingCost);
  // Bill of materials: hardware/consumables — adds to subtotal so failure
  // markup and margin apply (these are real per-unit costs that take time
  // to assemble + carry stocking risk).
  const bomList = bom || [];
  const bomCost = bomList.reduce((s, b) => s + (pos(b.qty) * pos(b.unitCost)), 0);

  // COGS (subtotal): everything except shipping (passthrough) and fees (deduction)
  const subtotal = filCost + electricity + timeCost + laborCost + pack + bomCost;

  const failurePct = num(settings.failurePct);
  const marginPct  = num(settings.marginPct);
  const failureAmt = subtotal * (failurePct / 100);
  const afterFailure = subtotal + failureAmt;
  const marginAmt = afterFailure * (marginPct / 100);
  // Shipping is a passthrough — added at the end, not marked up
  const total = afterFailure + marginAmt + ship;

  // Marketplace fees subtract from net (what you actually keep)
  const { fee: feeAmt, preset, presetKey } = computeFees(total);
  const net = total - feeAmt;

  // Profit is what is left after every cost: the failure provision counts as
  // a cost (expected reprints), shipping is paid out. Break-even is the price
  // that leaves exactly zero profit after fees.
  const cost = afterFailure + ship;
  const profit = net - cost;
  const profitPerHour = h > 0 ? profit / h : null;
  const breakEven = breakEvenPrice(cost);

  return {
    hours: h, watts, kwh, hourlyRate,
    filGrams, filCost, bomCost, bomCount: bomList.length,
    electricity, timeCost, laborCost, packagingCost: pack, shippingCost: ship,
    subtotal, failurePct, failureAmt, marginPct, marginAmt, total,
    presetKey, preset, feeAmt, net,
    cost, profit, profitPerHour, breakEven,
  };
}

export function recalc() {
  const printer = getActivePrinter();
  const c = computeCost({
    hours: pos(document.getElementById('time-h')?.value)
      + pos(document.getElementById('time-m')?.value) / 60,
    filaments, printer,
    laborMinutes: addons.laborMinutes,
    packagingCost: addons.packagingCost,
    shippingCost: addons.shippingCost,
    bom: addons.bom,
  });
  const { hours, electricity, timeCost, laborCost, packagingCost, shippingCost, bomCost,
          subtotal, failurePct, failureAmt, marginPct, marginAmt, total, preset, presetKey, feeAmt, net } = c;
  const filamentCost = c.filCost;

  setValue('bd-filament',  fmt(filamentCost));
  setValue('bd-power',     fmt(electricity));
  setValue('bd-time',      fmt(timeCost));
  setValue('bd-labor',     fmt(laborCost));
  setValue('bd-packaging', fmt(packagingCost));
  setValue('bd-bom',       fmt(bomCost));
  setValue('bd-shipping',  fmt(shippingCost));
  setValue('bd-subtotal',  fmt(subtotal));
  setValue('bd-failure',   fmt(failureAmt));
  setValue('bd-margin',    fmt(marginAmt));
  setValue('bd-total',     fmt(total));
  // fmt() signs negatives itself, so only prefix a real fee; a negative fee
  // (credit) shows as +$x instead of a double sign.
  setValue('bd-fees',      feeAmt < 0 ? '+' + fmt(-feeAmt) : '−' + fmt(feeAmt));
  setValue('bd-net',       fmt(net));
  setValue('sticky-total-value', fmt(total));
  setValue('bd-profit-hour', c.profitPerHour === null ? '—' : fmt(c.profitPerHour) + '/h');
  setValue('bd-breakeven',   Number.isFinite(c.breakEven) ? fmt(c.breakEven) : '—');

  document.getElementById('bd-failure-label').textContent = `Failure markup (${failurePct}%)`;
  document.getElementById('bd-margin-label').textContent  = `Profit margin (${marginPct}%)`;
  document.getElementById('bd-fees-label').textContent    = `${preset.label} fees`;

  // Show/hide rows that have zero values to keep the breakdown tidy
  document.getElementById('bd-labor-row')?.toggleAttribute('hidden', laborCost === 0);
  document.getElementById('bd-packaging-row')?.toggleAttribute('hidden', packagingCost === 0);
  document.getElementById('bd-bom-row')?.toggleAttribute('hidden', bomCost === 0);
  document.getElementById('bd-shipping-row')?.toggleAttribute('hidden', shippingCost === 0);
  // Show the net-after-fees panel only if a marketplace is actually selected and there are fees
  const netPanel = document.getElementById('net-after-fees');
  if (netPanel) netPanel.style.display = (presetKey !== 'none' && total > 0 && feeAmt > 0) ? '' : 'none';

  // Profit per print hour and break-even price, once there is a price
  document.getElementById('bd-profit')?.toggleAttribute('hidden', !(total > 0));
  document.getElementById('bd-profit-hour-row')?.toggleAttribute('hidden', c.profitPerHour === null);

  // Show the "Print this estimate" link only when there's something to print
  const printLink = document.getElementById('print-link-row');
  if (printLink) printLink.style.display = total > 0 ? 'flex' : 'none';

  // Target sell price comparison — diff vs the calculated estimate
  const target = num(addons.sellPrice);
  const cmp = document.getElementById('target-compare');
  const cmpVal = document.getElementById('target-delta');
  if (cmp && cmpVal) {
    if (target > 0 && total > 0) {
      const delta = target - total;
      const sign  = delta >= 0 ? '+' : '−';
      cmpVal.textContent = `Target ${fmt(target)} · ${sign}${fmt(Math.abs(delta))}`;
      cmp.classList.toggle('over',  delta >= 0);
      cmp.classList.toggle('under', delta < 0);
      cmp.style.display = '';
    } else {
      cmp.style.display = 'none';
      cmp.classList.remove('over', 'under');
    }
  }

  updateBlockCallouts({ printer, hours, totalGrams: c.filGrams, total, bomCost });
  updateStickyTotal(total);

  return { hours, filamentCost, electricity, timeCost, laborCost, packagingCost, shippingCost, bomCost,
           subtotal, failureAmt, marginAmt, total, feeAmt, net };
}

// Callouts on the right side of each block header — earned, not decorative.
function updateBlockCallouts({ printer, hours, totalGrams, total, bomCost }) {
  const print = document.getElementById('block-detail-print');
  if (print) {
    if (printer) {
      print.classList.add('active-info');
      print.innerHTML = `${escapeHtml(printer.name).toUpperCase()}<span class="id">A</span>`;
    } else {
      print.classList.remove('active-info');
      print.innerHTML = `Detail<span class="id">A</span>`;
    }
  }

  const fil = document.getElementById('block-detail-filaments');
  if (fil) {
    const realRows = filaments.filter(f => num(f.grams) > 0 || (f.name || '').trim()).length;
    if (realRows > 0 && totalGrams > 0) {
      fil.classList.add('active-info');
      fil.innerHTML = `${realRows} · ${totalGrams.toFixed(1)} G<span class="id">B</span>`;
    } else {
      fil.classList.remove('active-info');
      fil.innerHTML = `Detail<span class="id">B</span>`;
    }
  }

  const bom = document.getElementById('block-detail-bom');
  if (bom) {
    const items = (addons.bom || []).filter(b => (b.name || '').trim() || num(b.qty)).length;
    if (items > 0 && bomCost > 0) {
      bom.classList.add('active-info');
      bom.innerHTML = `${items} · ${fmt(bomCost)}<span class="id">D</span>`;
    } else {
      bom.classList.remove('active-info');
      bom.innerHTML = `Hardware · consumables<span class="id">D</span>`;
    }
  }

  const bd = document.getElementById('block-detail-breakdown');
  if (bd) {
    if (hours > 0) {
      bd.classList.add('active-info');
      bd.innerHTML = `${formatHours(hours).replace(/\s/g,'').toUpperCase()}<span class="id">E</span>`;
    } else {
      bd.classList.remove('active-info');
      bd.innerHTML = `Estimate summary<span class="id">E</span>`;
    }
  }
}

// Sticky total bar at the bottom — only shown on Estimate pane, when total > 0,
// and when the main .total-stamp is offscreen.
let stampInView = true;

// The total as shown in #bd-total, as a number (0 when blank or unreadable).
export function displayedTotal() {
  const text = document.getElementById('bd-total')?.textContent || '';
  return parseFloat(text.replace(/[^0-9.\-]/g, '')) || 0;
}

function updateStickyTotal(total) {
  const bar = document.getElementById('sticky-total');
  if (!bar) return;
  const onEstimate = activePane() === 'calc';
  const show = onEstimate && total > 0 && !stampInView;
  bar.classList.toggle('show', show);
}

export function initStickyTotal() {
  const stamp = document.querySelector('.total-stamp');
  if (!stamp || !('IntersectionObserver' in window)) return;
  const stampObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => { stampInView = entry.isIntersecting; });
    updateStickyTotal(displayedTotal());
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  stampObserver.observe(stamp);
}

export function loadSettingsToForm() {
  document.getElementById('s-filament-cost').value = settings.filamentCost;
  document.getElementById('s-kwh').value           = settings.kwh;
  document.getElementById('s-labor-rate').value    = settings.laborRate || '';
  document.getElementById('s-failure').value       = settings.failurePct;
  document.getElementById('s-margin').value        = settings.marginPct;
  document.getElementById('s-est-density').value   = settings.estDensity || '';
  document.getElementById('s-est-fill').value      = settings.estFillPct || '';
  document.getElementById('s-marketplace').value   = settings.marketplacePreset || 'none';
  document.getElementById('s-mp-listing').value    = settings.marketplaceCustomListing || '';
  document.getElementById('s-mp-txn').value        = settings.marketplaceCustomTxnPct || '';
  document.getElementById('s-mp-pay-pct').value    = settings.marketplaceCustomPaymentPct || '';
  document.getElementById('s-mp-pay-flat').value   = settings.marketplaceCustomPaymentFlat || '';
  document.getElementById('s-biz-name').value      = settings.businessName || '';
  document.getElementById('s-biz-email').value     = settings.businessEmail || '';
  document.getElementById('s-biz-notes').value     = settings.businessNotes || '';
  // Toggle visibility of the custom marketplace inputs
  document.getElementById('marketplace-custom').style.display =
    settings.marketplacePreset === 'custom' ? '' : 'none';
}
