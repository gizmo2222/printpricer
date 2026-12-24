// Cost calculation + the breakdown rendering on the Estimate sheet.
// Also drives:
//   - recalc-flash on values that actually changed (visibility of system status)
//   - sticky total bar visibility
//   - earned block-detail callouts on Estimate sheet headers

import { settings, filaments, addons, MARKETPLACE_PRESETS } from './state.js?v=79';
import { getActivePrinter, loadJobDetails } from './storage.js?v=79';
import { num, fmt, formatHours, escapeHtml, setCurrencySymbol, getCurrencySymbol } from './utils.js?v=79';
import { activePane } from './ui.js?v=79';

// Set the symbol before any module renders money.
setCurrencySymbol(settings.currencySymbol);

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

// The flat part of the fee for an order of `price`. eBay takes less on a small
// order. Compared in cents, as the price is shown, so $10.00 is $10.00 whatever
// the float says.
const flatFee = (preset, price) =>
  preset.lowFlat !== undefined && Math.round(price * 100) <= preset.lowUpTo * 100
    ? preset.lowFlat : preset.paymentFlat;

// Resolve marketplace fees from settings into a flat shape. Returns the
// computed fee for a given gross price of an order of `qty` units: the listing
// fee is charged for every unit, the rest once per order.
export function computeFees(price, qty = 1) {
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
  const fee = preset.listingFee * clampQuantity(qty)
            + price * (preset.txnPct / 100)
            + price * (preset.paymentPct / 100)
            + flatFee(preset, price);
  return { fee, preset, presetKey };
}

// VAT / sales tax rate from settings, as a fraction (never negative).
export function vatRate() {
  return Math.max(0, num(settings.vatPct)) / 100;
}

// Lowest price (before VAT) whose net after marketplace fees covers `cost`.
// Fees are charged on the gross price, P * (1 + vat), so
// P - fixed - rate * P * (1 + vat) = cost solves directly.
// Infinity when the percentage fees eat the whole price (no price breaks even).
// `fixed` holds the flat fee of a small order; when the answer is too big for
// that one, the difference to the full flat fee goes on top.
export function breakEvenPrice(cost, qty = 1) {
  const { fee: fixed, preset } = computeFees(0, qty);
  const rate = (preset.txnPct + preset.paymentPct) / 100;
  const vatK = 1 + vatRate();
  const k = 1 - rate * vatK;
  if (k <= 0) return Infinity;
  const price = (cost + fixed) / k;
  return price + (flatFee(preset, price * vatK) - flatFee(preset, 0)) / k;
}

// What an order earns at `price` (what the buyer pays, incl. VAT): the VAT is
// paid on, the marketplace takes its fees, and `cost` is every cost with the
// failure provision and shipping. `hours` is the print time of the whole order.
// `share` is the profit as a part of the price before VAT.
export function priceEarns(price, { cost = 0, quantity = 1, hours = 0, vatPct = 0 } = {}) {
  const { fee, preset, presetKey } = computeFees(price, quantity);
  const beforeVat = price / (1 + vatPct / 100);
  const net = beforeVat - fee;
  const profit = net - cost;
  return {
    fee, preset, presetKey, net, profit,
    share: beforeVat > 0 ? profit / beforeVat : 0,
    perHour: hours > 0 ? profit / hours : null,
  };
}

// User-entered magnitudes can never be negative.
const pos = v => Math.max(0, num(v));

// The one cost pipeline. Pure: reads only `settings`, never the DOM, so the
// Estimate sheet (recalc), the product catalog and spec sheet
// (computeProductBreakdown) all price the same inputs identically.
// Every user-entered magnitude goes through `pos`; printer watts and rate
// are read with `num` (normalised when the printer is saved).
// B7: `quantity` units per order. Filament, electricity, machine time,
// packaging and BOM are per unit; labour and shipping are setup costs counted
// once. Every returned money value is for the whole order; `hours` stays the
// per-unit print time that was passed in.
export const clampQuantity = q => Math.max(1, Math.floor(num(q)) || 1);

// B15: overhead per print hour from the monthly fixed costs; 0 until both
// figures are set.
export function overheadPerHour() {
  const monthly = pos(settings.monthlyOverhead);
  const hrs = pos(settings.monthlyPrintHours);
  return monthly > 0 && hrs > 0 ? monthly / hrs : 0;
}

// B14: round a per-unit price up, never down, so rounding only ever adds.
// 'whole' -> next whole unit, '99' -> next x.99. Anything else leaves it.
export function roundPrice(p, mode) {
  if (!(p > 0)) return p;
  const eps = 1e-9;
  if (mode === 'whole') return Math.ceil(p - eps);
  if (mode === '99') return Math.ceil(p + 0.01 - eps) - 0.01;
  return p;
}

export function computeCost({
  hours = 0, filaments: fils = [], printer = null,
  laborMinutes = 0, packagingCost = 0, shippingCost = 0, bom = [], quantity = 1,
  rush = false,
} = {}) {
  const qty = clampQuantity(quantity);
  const h = pos(hours);
  const filList = fils || [];
  const filGrams = filList.reduce((s, f) => s + pos(f.grams), 0) * qty;
  const filCost  = filList.reduce((s, f) => s + (pos(f.grams) / 1000) * pos(f.costPerKg), 0) * qty;

  const watts      = printer ? num(printer.watts) : 0;
  const hourlyRate = printer ? num(printer.hourlyRate) : 0;
  const kwh        = num(settings.kwh);
  const electricity = (watts / 1000) * h * kwh * qty;
  const timeCost    = h * hourlyRate * qty;
  // B15: monthly fixed costs (rent, software, insurance) spread over the
  // print hours a month usually has, charged per print hour like machine time.
  const overheadRate = overheadPerHour();
  const overheadCost = h * overheadRate * qty;

  // Add-ons: labor and shipping once per order, packaging per unit
  const laborCost = (pos(laborMinutes) / 60) * num(settings.laborRate);
  const pack = pos(packagingCost) * qty;
  const ship = pos(shippingCost);
  // Bill of materials: hardware/consumables — adds to subtotal so failure
  // markup and margin apply (these are real per-unit costs that take time
  // to assemble + carry stocking risk).
  const bomList = bom || [];
  const bomCost = bomList.reduce((s, b) => s + (pos(b.qty) * pos(b.unitCost)), 0) * qty;

  // COGS (subtotal): everything except shipping (passthrough) and fees (deduction)
  const subtotal = filCost + electricity + timeCost + overheadCost + laborCost + pack + bomCost;

  const failurePct = num(settings.failurePct);
  const marginPct  = num(settings.marginPct);
  const failureAmt = subtotal * (failurePct / 100);
  const afterFailure = subtotal + failureAmt;
  const marginAmt = afterFailure * (marginPct / 100);
  // B14: rush surcharge, a percentage of the price after margin (shipping
  // stays a passthrough). Only when the sheet marks the job as rush.
  const rushPct = rush ? pos(settings.rushPct) : 0;
  const rushAmt = (afterFailure + marginAmt) * (rushPct / 100);
  // Shipping is a passthrough — added at the end, not marked up
  const unrounded = afterFailure + marginAmt + rushAmt + ship;

  // VAT / sales tax goes on top of the price (shipping included) and is paid
  // on, so it never counts as yours. `total` stays the price before VAT.
  const vatPct = Math.max(0, num(settings.vatPct));
  const vatK = 1 + vatPct / 100;
  // B14: round what the buyer pays per unit (incl. VAT), then multiply, so
  // the quote's per-unit line is clean. The difference is a pre-VAT line.
  const roundTo = settings.roundTo === 'whole' || settings.roundTo === '99' ? settings.roundTo : '';
  const unitGrossRaw = unrounded * vatK / qty;
  const roundAmt = roundTo ? Math.max(0, (roundPrice(unitGrossRaw, roundTo) * qty) / vatK - unrounded) : 0;
  const total = unrounded + roundAmt;
  const vatAmt = total * (vatPct / 100);
  const gross = total + vatAmt;

  // Marketplace fees are charged on what the buyer pays and subtract from
  // net (what you actually keep). Profit is what is left after every cost: the
  // failure provision counts as a cost (expected reprints), shipping is paid
  // out. Break-even is the price that leaves exactly zero profit after fees.
  const cost = afterFailure + ship;
  const { fee: feeAmt, preset, presetKey, net, profit, share: profitShare, perHour: profitPerHour } =
    priceEarns(gross, { cost, quantity: qty, hours: h * qty, vatPct });
  const breakEven = breakEvenPrice(cost, qty);

  return {
    hours: h, watts, kwh, hourlyRate,
    filGrams, filCost, bomCost, bomCount: bomList.length,
    electricity, timeCost, overheadRate, overheadCost, laborCost, packagingCost: pack, shippingCost: ship,
    subtotal, failurePct, failureAmt, marginPct, marginAmt, total,
    rushPct, rushAmt, roundTo, roundAmt,
    vatPct, vatAmt, gross,
    presetKey, preset, feeAmt, net,
    cost, profit, profitShare, profitPerHour, breakEven,
    quantity: qty, unitPrice: total / qty, unitGross: gross / qty,
  };
}

// B7: price breaks for the quote. Same inputs as computeCost, priced at each
// quantity in `qtys`.
export function quantityBreaks(inputs = {}, qtys = [1, 5, 10, 25]) {
  return qtys.map(q => {
    const c = computeCost({ ...inputs, quantity: q });
    return { qty: c.quantity, unitGross: c.unitGross, gross: c.gross };
  });
}

// The inputs recalc prices, read from the sheet. Shared with the archive so
// the stamped break table uses exactly what the sheet showed.
export function sheetInputs() {
  return {
    hours: pos(document.getElementById('time-h')?.value)
      + pos(document.getElementById('time-m')?.value) / 60,
    filaments, printer: getActivePrinter(),
    laborMinutes: addons.laborMinutes,
    packagingCost: addons.packagingCost,
    shippingCost: addons.shippingCost,
    bom: addons.bom,
    quantity: addons.quantity,
    rush: !!addons.rush,
  };
}

// "32.7% of the price". With VAT on, the share is of the price before VAT.
const shareText = (share, vatPct) =>
  `${(Math.round(share * 1000) / 10).toFixed(1)}% of the price${vatPct > 0 ? ' before VAT' : ''}`;

// A loss as it is shown: less than half a cent below zero reads $0.00.
const isLoss = amount => Math.round(amount * 100) < 0;

/**
 * What the order earns at the typed target price: { text, tone }, or null
 * without a target or a price. The target is what the buyer pays for the whole
 * order, VAT included; `c` is what computeCost returned. The sheet and the
 * printed estimate both show this line. tone: 'over' earns, 'under' loses.
 */
export function targetLine(target, c) {
  if (!(target > 0 && c.total > 0)) return null;
  const at = priceEarns(target, { cost: c.cost, quantity: c.quantity, hours: c.hours * c.quantity, vatPct: c.vatPct });
  return {
    text: `At ${fmt(target)}${c.quantity > 1 ? ` for the order of ${c.quantity}` : ''}: ` + [
      `profit ${fmt(at.profit)} (${shareText(at.share, c.vatPct)})`,
      at.perHour === null ? '' : `${fmt(at.perHour)} per print hour`,
      at.fee > 0 ? `fees ${fmt(at.fee)}` : '',
    ].filter(Boolean).join(', '),
    tone: Math.round(at.profit * 100) > 0 ? 'over' : isLoss(at.profit) ? 'under' : '',
  };
}

export function recalc() {
  const inputs = sheetInputs();
  const printer = inputs.printer;
  const c = computeCost(inputs);
  const { hours, electricity, timeCost, overheadCost, laborCost, packagingCost, shippingCost, bomCost,
          subtotal, failurePct, failureAmt, marginPct, marginAmt, total, preset, presetKey, feeAmt, net,
          vatPct, vatAmt, gross, rushPct, rushAmt, roundAmt } = c;
  applyCurrency();
  const filamentCost = c.filCost;

  setValue('bd-filament',  fmt(filamentCost));
  setValue('bd-power',     fmt(electricity));
  setValue('bd-time',      fmt(timeCost));
  setValue('bd-overhead',  fmt(overheadCost));
  setValue('bd-labor',     fmt(laborCost));
  setValue('bd-packaging', fmt(packagingCost));
  setValue('bd-bom',       fmt(bomCost));
  setValue('bd-shipping',  fmt(shippingCost));
  setValue('bd-subtotal',  fmt(subtotal));
  setValue('bd-failure',   fmt(failureAmt));
  setValue('bd-margin',    fmt(marginAmt));
  setValue('bd-rush',      fmt(rushAmt));
  setValue('bd-round',     fmt(roundAmt));
  setValue('bd-total',     fmt(total));
  setValue('bd-vat',       fmt(vatAmt));
  setValue('bd-gross',     fmt(gross));
  // fmt() signs negatives itself, so only prefix a real fee; a negative fee
  // (credit) shows as +$x instead of a double sign.
  setValue('bd-fees',      feeAmt < 0 ? '+' + fmt(-feeAmt) : '−' + fmt(feeAmt));
  setValue('bd-net',       fmt(net));
  setValue('sticky-total-value', fmt(gross));
  setValue('bd-profit-hour', c.profitPerHour === null ? '—' : fmt(c.profitPerHour) + '/h');
  // With VAT on it includes VAT, like the target price it is compared with.
  setValue('bd-breakeven',   Number.isFinite(c.breakEven) ? fmt(c.breakEven * (1 + vatPct / 100)) : '—');
  const evenLabel = document.getElementById('bd-breakeven-label');
  if (evenLabel) evenLabel.textContent = `Break-even price${vatPct > 0 ? ' (incl. VAT)' : ''}`;
  // B7: per-unit price, only when pricing more than one unit
  setValue('bd-unit', fmt(c.unitGross));
  const unitLabel = document.getElementById('bd-unit-label');
  if (unitLabel) unitLabel.textContent = `Per unit (×${c.quantity}${vatPct > 0 ? ', incl. VAT' : ''})`;
  document.getElementById('bd-unit-row')?.toggleAttribute('hidden', !(c.quantity > 1));

  document.getElementById('bd-failure-label').textContent = `Failure markup (${failurePct}%)`;
  document.getElementById('bd-margin-label').textContent  = `Markup on cost (${marginPct}%)`;
  const rushLabel = document.getElementById('bd-rush-label');
  if (rushLabel) rushLabel.textContent = `Rush surcharge (${rushPct}%)`;
  document.getElementById('bd-rush-row')?.toggleAttribute('hidden', !(rushAmt > 0));
  document.getElementById('bd-round-row')?.toggleAttribute('hidden', !(roundAmt > 0.000001));
  document.getElementById('bd-fees-label').textContent    = `${preset.label} fees`;
  // VAT lines only when a rate is set; the stamp then reads "before VAT".
  const vatLabel = document.getElementById('bd-vat-label');
  if (vatLabel) vatLabel.textContent = `VAT / sales tax (${vatPct}%)`;
  document.getElementById('bd-vat-lines')?.toggleAttribute('hidden', !(vatPct > 0));
  const totalLabel = document.getElementById('bd-total-label');
  if (totalLabel) totalLabel.textContent = vatPct > 0 ? 'Price before VAT' : 'Estimated price';

  // Show/hide rows that have zero values to keep the breakdown tidy
  document.getElementById('bd-labor-row')?.toggleAttribute('hidden', laborCost === 0);
  document.getElementById('bd-overhead-row')?.toggleAttribute('hidden', !(overheadCost > 0));
  document.getElementById('bd-packaging-row')?.toggleAttribute('hidden', packagingCost === 0);
  document.getElementById('bd-bom-row')?.toggleAttribute('hidden', bomCost === 0);
  document.getElementById('bd-shipping-row')?.toggleAttribute('hidden', shippingCost === 0);
  // Show the net-after-fees panel only if a marketplace is actually selected and there are fees
  const netPanel = document.getElementById('net-after-fees');
  if (netPanel) netPanel.style.display = (presetKey !== 'none' && total > 0 && feeAmt > 0) ? '' : 'none';

  // Profit, profit per print hour and break-even price, once there is a price
  setValue('bd-profit-amt', fmt(c.profit));
  const profitLabel = document.getElementById('bd-profit-label');
  if (profitLabel) profitLabel.textContent = `Profit (${shareText(c.profitShare, vatPct)})`;
  for (const id of ['bd-profit-amt', 'bd-profit-hour']) {
    document.getElementById(id)?.classList.toggle('loss', isLoss(c.profit));
  }
  document.getElementById('bd-profit')?.toggleAttribute('hidden', !(total > 0));
  document.getElementById('bd-profit-hour-row')?.toggleAttribute('hidden', c.profitPerHour === null);

  // Show the "Print this estimate" link only when there's something to print
  const printLink = document.getElementById('print-link-row');
  if (printLink) printLink.style.display = total > 0 ? 'flex' : 'none';

  // Target sell price: what the order earns at the price typed on the sheet
  const target = targetLine(num(addons.sellPrice), c);
  const cmp = document.getElementById('target-compare');
  const cmpVal = document.getElementById('target-delta');
  if (cmp && cmpVal) {
    if (target) cmpVal.textContent = target.text;
    cmp.classList.toggle('over', target?.tone === 'over');
    cmp.classList.toggle('under', target?.tone === 'under');
    cmp.style.display = target ? '' : 'none';
  }

  updateBlockCallouts({ printer, hours, totalGrams: c.filGrams / c.quantity, total, bomCost: bomCost / c.quantity });
  updateStickyTotal(total);

  return { hours, filamentCost, electricity, timeCost, overheadCost, laborCost, packagingCost, shippingCost, bomCost,
           subtotal, failureAmt, marginAmt, rushPct, rushAmt, roundAmt, total, vatPct, vatAmt, gross, feeAmt, net };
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
// The currency symbol holds no digits (cleanSymbol), so the first number in
// the text is the amount; fmt puts a minus sign in front of everything.
export function displayedTotal() {
  const text = (document.getElementById('bd-total')?.textContent || '').trim().replace(/,/g, '');
  const m = text.match(/\d+(?:\.\d+)?/);
  if (!m) return 0;
  return (text.startsWith('-') ? -1 : 1) * parseFloat(m[0]);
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

// Push the currency setting into fmt and onto the static `.cur` labels in
// index.html ($ / kg and the like). Cheap when the symbol has not changed.
let shownSymbol = '$';
export function applyCurrency() {
  setCurrencySymbol(settings.currencySymbol);
  const sym = getCurrencySymbol();
  if (sym === shownSymbol) return;
  shownSymbol = sym;
  document.querySelectorAll('.cur').forEach(n => { n.textContent = sym; });
}

export function loadSettingsToForm() {
  applyCurrency();
  const vat = document.getElementById('s-vat');
  if (vat) vat.value = settings.vatPct || '';
  const cur = document.getElementById('s-currency');
  if (cur) cur.value = settings.currencySymbol || '';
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
  document.getElementById('s-quote-valid').value   = settings.quoteValidDays ?? '';
  document.getElementById('s-pay-terms').value     = settings.paymentTerms || '';
  const jobDetails = document.getElementById('s-job-details');
  if (jobDetails) jobDetails.checked = loadJobDetails();
  const ohEl = document.getElementById('s-overhead');
  if (ohEl) ohEl.value = settings.monthlyOverhead || '';
  const ohHrsEl = document.getElementById('s-overhead-hours');
  if (ohHrsEl) ohHrsEl.value = settings.monthlyPrintHours || '';
  const ohRate = document.getElementById('overhead-rate');
  if (ohRate) {
    const r = overheadPerHour();
    ohRate.textContent = r > 0 ? `= ${fmt(r)} per print hour` : 'Set both to add an overhead line per print hour.';
  }
  const rushEl = document.getElementById('s-rush');
  if (rushEl) rushEl.value = settings.rushPct || '';
  const roundEl = document.getElementById('s-round');
  if (roundEl) roundEl.value = settings.roundTo || '';
  const rushOpt = document.getElementById('rush-opt');
  if (rushOpt) rushOpt.textContent = num(settings.rushPct) > 0 ? `Rush (+${num(settings.rushPct)}%)` : 'Rush (set % in Defaults)';
  // Toggle visibility of the custom marketplace inputs
  document.getElementById('marketplace-custom').style.display =
    settings.marketplacePreset === 'custom' ? '' : 'none';
}
