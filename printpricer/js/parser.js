// File parsing: gcode (PrusaSlicer/Orca/Cura/Bambu) + .3mf (Bambu/Orca
// project files) + geometry-based estimator for model-only 3MFs.
//
// The geometry estimator handles 3MF's componentized form (real meshes
// in 3D/Objects/object_*.model files) and per-color volume splitting
// using either per-triangle paint_color/extruder/pindex attributes, or
// part-level extruder mappings from model_settings.config.

import { settings } from './state.js?v=84';
import { getActivePrinter } from './storage.js?v=84';
import { parseTimeStr, fmt, formatHours } from './utils.js?v=84';

// ---------- regex literals (module-scope so they aren't re-compiled) ----------

// Attribute-bearing tags are matched as a whole tag first, then each attribute is
// pulled from the captured string with its own simple regex (no overlapping runs).
// A tag stops at the next "<", which XML does not allow inside one, so a file full of
// unclosed tags does not make each of them search to its end. `elements` does the same
// for tags with a body.
const RE_VERTEX       = /<vertex\b([^<>]*)>/gi;
const RE_METADATA     = /<metadata\b([^<>]*)>/gi;
const RE_TRIANGLE_FULL = /<triangle\b([^<>]*?)\/?>/gi;
const RE_FILAMENT_TAG = /<filament\b[^<>]*?>/gi;
const RE_COMPONENT    = /<component\b([^<>]*?)\/?>/gi;
const RE_ITEM         = /<item\b([^<>]*?)\/?>/gi;

// Limits against hostile 3MFs. Zip sizes are the declared uncompressed size;
// an unknown size is allowed.
const MAX_GCODE_BYTES = 256 * 1024 * 1024;
const MAX_XML_BYTES   = 64 * 1024 * 1024;
const MAX_PLACEMENTS  = 20000;
const MAX_PLATES      = 1000; // each one becomes a tick box
const MAX_BGCODE_TEXT = 4 * 1024 * 1024; // one block of settings; a slicer writes some 20 KB

const ATTR_RE = new Map(); // one compiled regex per attribute name
const attrOf = (attrs, name) => {
  let re = ATTR_RE.get(name);
  if (!re) ATTR_RE.set(name, re = new RegExp('\\b' + name + '\\s*=\\s*"([^"]+)"', 'i'));
  return attrs.match(re)?.[1];
};

// Every <tag …>…</tag> in the text: its attributes, its body, where it starts and ends.
// The first tag that is never closed ends the search, as no later one can be closed either.
function* elements(xml, tag) {
  const open = new RegExp(`<${tag}\\b`, 'gi');
  const close = new RegExp(`</${tag}>`, 'gi');
  let m;
  while ((m = open.exec(xml))) {
    const gt = xml.indexOf('>', open.lastIndex);
    if (gt < 0) return;
    close.lastIndex = gt + 1;
    const last = close.exec(xml);
    if (!last) return;
    const end = close.lastIndex;
    yield { attrs: xml.slice(open.lastIndex, gt), body: xml.slice(gt + 1, last.index), start: m.index, end };
    open.lastIndex = end;
  }
}

// Value of the first <metadata> tag whose key matches keyRe and that has a value.
function metadataValue(body, keyRe) {
  let m, out;
  RE_METADATA.lastIndex = 0;
  while ((m = RE_METADATA.exec(body))) {
    const k = attrOf(m[1], 'key');
    if (k === undefined || !keyRe.test(k)) continue;
    const v = attrOf(m[1], 'value');
    if (v !== undefined) { out = v; break; }
  }
  RE_METADATA.lastIndex = 0;
  return out;
}

const filePaths = (zip) => Object.keys(zip.files).filter(p => !zip.files[p].dir);
const filamentRow = (name, grams) => ({ name, grams: grams.toFixed(2), costPerKg: settings.filamentCost || '' });
const filamentLabel = (type, color) => [type, color && !/^#FFFFFFFF$/i.test(color) ? color : ''].filter(Boolean).join(' ');

async function readEntry(zip, path, cap) {
  const f = zip.file(path);
  const size = f && f._data && f._data.uncompressedSize;
  if (typeof size === 'number' && size > cap) {
    throw new Error('3MF entry ' + path + ' is too large to read.');
  }
  return f.async('string');
}

// ---------- gcode ----------

const GCODE_HEAD = 16 * 1024;
const GCODE_TAIL = 64 * 1024;

// text.slice(start, end) trimmed to whole lines, so a window edge never
// leaves a cut-off copy of a line (e.g. "PLA;PET") for a regex to find.
function lineWindow(text, start, end) {
  start = Math.max(0, start);
  end = Math.min(text.length, end);
  if (start > 0) {
    const n = text.indexOf('\n', start - 1);
    start = n < 0 ? end : n + 1;
  }
  if (end < text.length) {
    const n = text.lastIndexOf('\n', end - 1);
    end = n < start ? start : n + 1;
  }
  return text.slice(start, end);
}

export function parseGcode(text) {
  // Slicer metadata is in the first ~16KB or last ~64KB of the file. The
  // summary sits just before the config block, so when that block is over
  // 64KB the 64KB before it is searched as well.
  let search = text;
  if (text.length > GCODE_HEAD + GCODE_TAIL) {
    const parts = [lineWindow(text, 0, GCODE_HEAD), lineWindow(text, text.length - GCODE_TAIL, text.length)];
    const cfg = Math.max(text.lastIndexOf('_config = begin'), text.lastIndexOf('CONFIG_BLOCK_START'));
    if (cfg > GCODE_HEAD && cfg < text.length - GCODE_TAIL) parts.push(lineWindow(text, cfg - GCODE_TAIL, cfg));
    search = parts.join('\n');
  }
  const result = { hours: 0, filaments: [] };

  // A figure counts only at the start of its comment line: further in, the same words
  // can be part of an object's name. Bambu puts the total behind the model's own time.
  let m = search.match(/^[ \t]*;\s*estimated printing time(?:\s*\(normal mode\))?\s*=\s*([^\r\n]+)/im)
        || search.match(/^[ \t]*;(?:\s*model printing time\s*:[^;\r\n]*;)?\s*total estimated time\s*[:=]\s*([^\r\n]+)/im)
        || search.match(/^[ \t]*;\s*Print time\s*[:=]\s*([^\r\n]+)/im);
  if (m) {
    result.hours = parseTimeStr(m[1].trim());
  } else {
    const t = search.match(/^[ \t]*;\s*TIME\s*[:=]\s*(\d+)/im);
    if (t) result.hours = parseInt(t[1]) / 3600;
  }

  // One entry per extruder, zeros included, so names stay aligned.
  let weights = [];
  let types = [];
  const tm = search.match(/^[ \t]*;\s*filament_type\s*=\s*([^\r\n]+)/im);
  if (tm) types = tm[1].split(/[,;]/).map(s => s.trim()).filter(Boolean);

  const fm = search.match(/^[ \t]*;\s*(?:total\s+)?filament[\s_](?:used|weight)\s*\[g\]\s*=\s*([\d.,\s]+)/im)
          || search.match(/^[ \t]*;\s*filament[\s_]weight\s*[:=]\s*([\d.,\s]+)/im);
  const bambu = fm ? null : bambuWeights(search, text);
  if (fm) {
    weights = fm[1].split(',').map(s => parseFloat(s.trim()));
  } else if (bambu) {
    weights = bambu.weights;
    types = bambu.types;
  } else {
    const cura = curaWeights(search);
    weights = cura.weights;
    if (!types.length) types = cura.types;
  }

  result.filaments = weights
    .map((w, i) => ({ w, name: types[i] ?? types[0] ?? '' }))
    .filter(({ w }) => isFinite(w) && w > 0)
    .map(({ w, name }) => filamentRow(name, w));

  const slicer = slicerFigures(search);
  if (slicer) result.slicer = slicer;
  return result;
}

// Bambu Studio's raw G-code (and QIDI Studio 1.x) heads the file with
// "; total filament weight [g] : 16.27,12.07": the used slots only, in slot
// order, with their 1-based numbers in "; filament: 1,4". filament_type lists
// every slot, so a weight's place in its list is not its slot. A name stays blank
// when the lists do not line up. "total filament volume [cm^3]" holds mm³ and is
// not read.
const BAMBU_CONFIG = 1024 * 1024;

function bambuWeights(search, text) {
  const wm = search.match(/^[ \t]*;\s*total\s+filament\s+weight\s*\[g\]\s*:\s*([\d., \t]+)/im);
  if (!wm) return null;
  const weights = wm[1].split(',').map(s => parseFloat(s.trim()));
  // The settings follow the header and grow with every filament, so this line can
  // sit past the 16KB head.
  const typeLine = /^[ \t]*;\s*filament_type\s*=\s*([^\r\n]+)/im;
  const tm = search.match(typeLine) || lineWindow(text, 0, BAMBU_CONFIG).match(typeLine);
  const slotTypes = tm ? tm[1].split(/[,;]/).map(s => s.trim()) : [];
  const sm = search.match(/^;\s*filament\s*:\s*(\d[\d, \t]*)$/im);
  const slots = sm ? sm[1].split(',').map(s => parseInt(s, 10)) : slotTypes.map((_, i) => i + 1);
  const aligned = slots.length === weights.length;
  return { weights, types: weights.map((_, i) => (aligned && slotTypes[slots[i] - 1]) || '') };
}

// ---------- bgcode ----------

// PrusaSlicer's binary G-code (layout: doc/specifications.md in prusa3d/libbgcode):
// a 10-byte header, then blocks, all little-endian. The printer block (3) and the
// print block (4) hold the slicer's figures as key=value lines. PrusaSlicer 2.9 writes
// the printer block plain and deflates the print block, which repeats the same figures,
// so a compressed block is passed over. Checksums are not checked: a size that runs
// past the end of the file is refused, and a figure is only read under its own key.
const BGCODE_ERROR = 'This .bgcode file could not be read. In PrusaSlicer, File > Convert > "Convert binary G-code to ASCII" makes a .gcode file to drop here instead.';

export function parseBgcode(buf) {
  const view = new DataView(buf);
  const size = buf.byteLength;
  if (size < 10 || view.getUint32(0, true) !== 0x45444347) throw new Error(BGCODE_ERROR); // "GCDE"
  const checksum = view.getUint16(8, true) ? 4 : 0;
  const text = {}; // block type → its lines; a file holds one block of each
  let at = 10;
  while (at + 8 <= size) {
    const type = view.getUint16(at, true);
    if (type === 1) break; // the toolpath; every figure stands before it
    const packed = view.getUint16(at + 2, true) !== 0;
    if (packed && at + 12 > size) throw new Error(BGCODE_ERROR);
    const length = view.getUint32(at + (packed ? 8 : 4), true);
    const start = at + (packed ? 12 : 8) + (type === 5 ? 6 : 2); // a thumbnail has three parameters
    if (start + length + checksum > size) throw new Error(BGCODE_ERROR);
    if (!packed && (type === 3 || type === 4)) {
      if (length > MAX_BGCODE_TEXT) throw new Error(BGCODE_ERROR);
      text[type] ??= new TextDecoder().decode(new Uint8Array(buf, start, length));
    }
    at = start + length + checksum;
  }
  // Only the lines with figures: the object list among them can be long, and holds
  // whatever names the models have. As comment lines, parseGcode reads them.
  const lines = `${text[3] ?? ''}\n${text[4] ?? ''}`.split('\n')
    .filter(l => /^(?:total )?filament|^estimated printing time/.test(l));
  const result = parseGcode(lines.map(l => `; ${l}`).join('\n'));
  if (!result.hours && !result.filaments.length) throw new Error(BGCODE_ERROR);
  return result;
}

// ---------- B33 cross-checks ----------
// The slicer's own cost, length and volume lines, summed over extruders.
const sumList = s => s.split(',').map(x => parseFloat(x.trim())).filter(isFinite).reduce((a, b) => a + b, 0);
function slicerFigures(search) {
  const out = {};
  const cost = search.match(/^[ \t]*;\s*total\s+filament\s+cost\s*[:=]\s*([\d.]+)/im)
            || search.match(/^[ \t]*;\s*filament\s+cost\s*[:=]\s*([\d.,\s]+)/im);
  const mm = search.match(/^[ \t]*;\s*total\s+filament\s+length\s*\[mm\]\s*[:=]\s*([\d., \t]+)/im)
          || search.match(/^[ \t]*;\s*filament[\s_]used\s*\[mm\]\s*[:=]\s*([\d.,\s]+)/im);
  const cm3 = search.match(/^[ \t]*;\s*(?:total\s+)?filament[\s_]used\s*\[cm3\]\s*[:=]\s*([\d.,\s]+)/im);
  if (cost) out.cost = sumList(cost[1]);
  if (mm) out.lengthMm = sumList(mm[1]);
  if (cm3) out.volumeCm3 = sumList(cm3[1]);
  for (const k of Object.keys(out)) if (!(out[k] > 0)) delete out[k];
  return Object.keys(out).length ? out : null;
}

/**
 * Plausibility and cross-checks for a parsed file. `appFilamentCost` is what the
 * sheet charges for the parsed filament, compared with the slicer's own cost line.
 * Returns short warnings, empty when nothing looks off. Geometry estimates are skipped.
 */
export function parseWarnings(parsed, { appFilamentCost = 0 } = {}) {
  const out = [];
  if (!parsed || parsed.estimated) return out;
  const grams = plateMassG(parsed);
  const sl = parsed.slicer || {};
  // Each plate is a print of its own, so several plates are checked one by one.
  // A few warnings are enough for one message.
  const prints = parsed.plates ? parsed.plates.map(p => [`plate ${p.name}: `, p]) : [['', parsed]];
  for (const [where, p] of prints) {
    if (out.length >= 3) break;
    const hours = Math.max(0, +p.hours || 0);
    const mass = plateMassG(p);
    if (hours > 500) out.push(`${where}print time of ${formatHours(hours)} is unusually long`);
    if (mass > 10000) out.push(`${where}${(mass / 1000).toFixed(1)} kg of filament is unusually heavy`);
    if (hours >= 0.1 && mass > 0) {
      const gph = mass / hours;
      if (gph > 250 || gph < 0.3) out.push(`${where}${gph < 10 ? gph.toFixed(1) : Math.round(gph)} g per hour is unusual`);
    }
  }
  if (grams > 0 && sl.volumeCm3 > 0) {
    const d = grams / sl.volumeCm3;
    if (d < 0.8 || d > 2.2) out.push(`weight and volume disagree (${d.toFixed(2)} g/cm³)`);
  }
  if (grams > 0 && sl.lengthMm > 0) {
    const gpm = grams / (sl.lengthMm / 1000);
    if (gpm < 1.5 || gpm > 14) out.push(`weight and length disagree (${gpm.toFixed(1)} g/m)`);
  }
  const app = +appFilamentCost || 0;
  if (sl.cost > 0 && app > 0) {
    const r = app / sl.cost;
    if (r < 0.75 || r > 1.33) out.push(`slicer prices the filament at ${fmt(sl.cost)}, this sheet at ${fmt(app)}`);
  }
  return out;
}

// Cura states filament as length (";Filament used: 1.2m, 0.5m"). Convert to
// grams with the diameter and material from the file when it gives them,
// else 1.75 mm and the estimator density from Defaults.
const MATERIAL_DENSITY = [
  [/PETG/i, 1.27], [/PLA/i, 1.24], [/ABS/i, 1.04], [/ASA/i, 1.07],
  [/TPU|TPE|FLEX/i, 1.21], [/\bPC\b|POLYCARBONATE/i, 1.20], [/NYLON|\bPA\d*\b/i, 1.14],
];

function curaWeights(search) {
  const um = search.match(/^[ \t]*;\s*Filament used\s*:\s*([^\r\n]+)/im);
  if (!um) return { weights: [], types: [] };
  const metres = um[1].split(',').map(s => {
    const m = s.match(/^\s*([\d.]+)\s*m\b/i);
    return m ? parseFloat(m[1]) : NaN;
  });
  // Cura keeps its settings in the ";SETTING_3 {…}" lines at the end of the file.
  const dm = search.match(/^[ \t]*;(?:SETTING_\d[^\r\n]*?|\s*)material_diameter\s*=\s*([\d.]+)/im)
          || search.match(/^[ \t]*;\s*filament[\s_]diameter\s*[:=]\s*([\d.]+)/im);
  const diameter = dm && parseFloat(dm[1]) > 0 ? parseFloat(dm[1]) : 1.75;
  const area = Math.PI * (diameter / 2) ** 2; // mm²
  const mt = search.match(/^[ \t]*;\s*(?:(?:material|filament)[\s_]?(?:type|name)|material)\s*[:=]\s*([A-Za-z][^\r\n]*)/im);
  const types = mt ? mt[1].split(/[,;]/).map(s => s.trim()).filter(Boolean) : [];
  const fallback = +settings.estDensity || 1.24;
  const weights = metres.map((len, i) => {
    const name = types[i] || types[0] || '';
    const density = MATERIAL_DENSITY.find(([re]) => re.test(name))?.[1] || fallback;
    return len * 1000 * area / 1000 * density; // mm × mm² → cm³ → g
  });
  return { weights, types };
}

// ---------- 3mf ----------

export async function parse3mf(file) {
  if (typeof JSZip === 'undefined') throw new Error('Zip library not loaded');
  const zip = await JSZip.loadAsync(file);
  const result = { hours: 0, filaments: [] };
  const paths = filePaths(zip);

  async function readByRegex(re) {
    const path = paths.find(p => re.test(p));
    return path ? readEntry(zip, path, /\.gcode$/i.test(path) ? MAX_GCODE_BYTES : MAX_XML_BYTES) : null;
  }

  // Strategy 1 — slice_info.config (Bambu / Orca sliced 3MFs)
  const xml = await readByRegex(/slice_info\.config$/i);
  if (xml !== null) {
    const plates = [];
    for (const { body } of elements(xml, 'plate')) {
      if (plates.length === MAX_PLATES) throw new Error('This 3MF has too many plates to read.');
      plates.push(parsePlateBody(body, plates.length + 1));
    }
    if (plates.length === 0) {
      const flat = parsePlateBody(xml);
      if (flat.hours > 0 || flat.filaments.length > 0) plates.push(flat);
    }
    // Every sliced plate counts, added up here and not taken from a total in the
    // file. Without a time or a weight on any plate the steps below fill the gap,
    // and they read the first plate only, so then this step does the same.
    const sliced = plates.filter(p => p.hours > 0 || p.filaments.length > 0);
    const sum = sumPlates(sliced);
    if (sliced.length > 1 && sum.hours > 0 && sum.filaments.length > 0) {
      Object.assign(result, sum, { plates: sliced });
    } else if (sliced.length > 0) {
      result.hours = sliced[0].hours;
      result.filaments = sliced[0].filaments;
    }
  }

  // Strategy 2 — Bambu plate_*.json
  if (result.filaments.length === 0 || result.hours === 0) {
    const plateText = await readByRegex(/plate[_-]?\d*\.json$/i);
    if (plateText !== null) {
      try {
        const data = JSON.parse(plateText);
        const pred = parseFloat(data.prediction);
        if (!result.hours && isFinite(pred) && pred > 0) result.hours = pred / 3600;
        if (result.filaments.length === 0 && Array.isArray(data.filament_use_g)) {
          const types = Array.isArray(data.filament_types) ? data.filament_types : [];
          const colors = Array.isArray(data.filament_colors) ? data.filament_colors : [];
          data.filament_use_g.forEach((g, i) => {
            const grams = parseFloat(g);
            if (isFinite(grams) && grams > 0) {
              const name = [types[i], colors[i]].filter(Boolean).join(' ') || `Filament ${i + 1}`;
              result.filaments.push(filamentRow(name, grams));
            }
          });
        }
      } catch { /* not parseable JSON */ }
    }
  }

  // Strategy 3 — embedded .gcode in the zip
  if (result.filaments.length === 0 || !result.hours) {
    const gcodePath = paths.find(p => /\.gcode$/i.test(p));
    if (gcodePath) {
      const text = await readEntry(zip, gcodePath, MAX_GCODE_BYTES);
      const g = parseGcode(text);
      if (!result.hours && g.hours) result.hours = g.hours;
      if (result.filaments.length === 0 && g.filaments.length) {
        result.filaments = g.filaments;
        if (g.slicer) result.slicer = g.slicer;
      }
    }
  }

  // Strategy 4 — PrusaSlicer config (project .3mf without slicing data).
  // It only supplies the print time, so skip it once earlier strategies found one.
  if (result.hours === 0) {
    const xml = await readByRegex(/(Slic3r|PrusaSlicer)[\w.\- ]*\.config$/i);
    if (xml !== null) {
      if (!result.hours) {
        const tm = xml.match(/key\s*=\s*"estimated_printing_time(?:_normal_mode)?"\s+value\s*=\s*"([^"]+)"/i);
        if (tm) result.hours = parseTimeStr(tm[1]);
      }
    }
  }

  // Strategy 5 — geometry-based estimate
  if (result.filaments.length === 0 || result.hours === 0) {
    const est = await estimateFromGeometry(zip);
    if (est) {
      if (!result.hours && est.hours) result.hours = est.hours;
      if (result.filaments.length === 0 && est.filaments.length) result.filaments = est.filaments;
      result.estimated = true;
      result.meshVolumeCm3 = est.meshVolumeCm3;
    }
  }

  if (result.filaments.length === 0 && result.hours === 0) {
    const hasOnlyPreviews = paths.every(p =>
      /\.(png|jpg|jpeg|xml)$/i.test(p) || /3dmodel\.model/i.test(p) || /_rels\//i.test(p)
    );
    if (hasOnlyPreviews) {
      throw new Error(
        'This 3MF has only the model + previews (no slicing data). ' +
        'Slice it in your slicer first, then export the sliced 3MF / G-code.'
      );
    }
    throw new Error(
      `No print data in 3MF. ${paths.length} files found. ` +
      `In Bambu/Orca, use the gear icon → "Export plate sliced file". In PrusaSlicer, use "Export plate as G-code 3MF".`
    );
  }
  return result;
}

// ---------- plate-body parsing helpers ----------

// `name` is the slicer's own number for the plate. A file can leave plates out,
// so its first one may be plate 3.
function parsePlateBody(body, position = 1) {
  const index = metadataValue(body, /^index$/i)?.trim();
  const plate = { name: /^\d{1,4}$/.test(index) ? index : String(position), hours: 0, filaments: [] };
  const pred = metadataValue(body, /^prediction$/i);
  if (pred !== undefined) {
    const v = parseFloat(pred);
    if (isFinite(v) && v > 0) plate.hours = v / 3600;
  }
  const filTags = body.match(RE_FILAMENT_TAG) || [];
  filTags.forEach((tag, idx) => {
    const g = attrOf(tag, 'used_g');
    const t = attrOf(tag, 'type');
    const c = attrOf(tag, 'color');
    if (g) {
      const grams = parseFloat(g);
      if (isFinite(grams) && grams > 0) {
        // A filament without type and colour goes by its slot, which is the same on every plate.
        const id = attrOf(tag, 'id');
        const slot = /^\d{1,4}$/.test(id) ? id : idx + 1;
        plate.filaments.push(filamentRow(filamentLabel(t, c) || `Filament ${slot}`, grams));
      }
    }
  });
  return plate;
}

/** Grams of filament on one plate, or in a whole parsed file. */
export function plateMassG(p) {
  return (p.filaments || []).reduce((s, f) => s + Math.max(0, +f.grams || 0), 0);
}

/** Adds up plates: the hours, and one row per material and colour in the order they first appear. */
export function sumPlates(plates) {
  const grams = new Map();
  let hours = 0;
  for (const p of plates) {
    hours += p.hours;
    for (const f of p.filaments) grams.set(f.name, (grams.get(f.name) || 0) + +f.grams);
  }
  return { hours, filaments: [...grams].map(([name, g]) => filamentRow(name, g)) };
}

// ---------- geometry estimator ----------

// A 3MF transform is 12 numbers: a 3×3 matrix (row-major) plus translation.
// Volume scales by |det| of the 3×3 part; a missing or bad transform is 1.
function transformScale(str) {
  if (!str) return 1;
  const t = str.trim().split(/\s+/).map(Number);
  if (t.length !== 12 || !t.every(isFinite)) return 1;
  return Math.abs(
    t[0] * (t[4] * t[8] - t[5] * t[7])
    - t[1] * (t[3] * t[8] - t[5] * t[6])
    + t[2] * (t[3] * t[7] - t[4] * t[6])
  );
}

function meshVolumeMm3(verts, tris) {
  let v = 0;
  for (let i = 0; i < tris.length; i++) {
    const t = tris[i];
    const a = verts[t.v1], b = verts[t.v2], c = verts[t.v3];
    const cx = b.y * c.z - b.z * c.y;
    const cy = b.z * c.x - b.x * c.z;
    const cz = b.x * c.y - b.y * c.x;
    v += (a.x * cx + a.y * cy + a.z * cz) / 6;
  }
  return Math.abs(v);
}

function triArea(a, b, c) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
  const cx = uy * vz - uz * vy;
  const cy = uz * vx - ux * vz;
  const cz = ux * vy - uy * vx;
  return Math.sqrt(cx * cx + cy * cy + cz * cz) / 2;
}

async function readPartExtruderMap(zip) {
  const map = new Map();
  const paths = filePaths(zip);
  const cfgPath = paths.find(p => /model_settings\.config$/i.test(p));
  if (!cfgPath) return map;
  let xml;
  try { xml = await readEntry(zip, cfgPath, MAX_XML_BYTES); }
  catch { return map; }
  // Bambu nests <part> blocks inside <object>. Read the parts first so they
  // win, then each object with its parts cut out, so an object's own
  // extruder never comes from its first part.
  const extruderOf = (body) =>
    metadataValue(body, /^(?:extruder|filament)$/i)?.trim();
  let objectsOnly = '';
  let rest = 0;
  for (const { attrs, body, start, end } of elements(xml, 'part')) {
    const id = attrOf(attrs, 'id');
    const ex = id && extruderOf(body);
    if (ex) map.set(id, ex);
    objectsOnly += xml.slice(rest, start);
    rest = end;
  }
  objectsOnly += xml.slice(rest);
  for (const { attrs, body } of elements(objectsOnly, 'object')) {
    const id = attrOf(attrs, 'id');
    const ex = id && extruderOf(body);
    if (ex && !map.has(id)) map.set(id, ex);
  }
  return map;
}

async function readFilamentLabelsFromZip(zip) {
  const labels = Object.create(null); // keys come from the file: no prototype to read
  const paths = filePaths(zip);
  for (const path of paths) {
    if (!/(model_settings|project_settings|slice_info)\.config$/i.test(path)) continue;
    let xml;
    try { xml = await readEntry(zip, path, MAX_XML_BYTES); }
    catch { continue; }
    const tags = xml.match(RE_FILAMENT_TAG) || [];
    tags.forEach(tag => {
      const id    = attrOf(tag, 'id');
      const type  = attrOf(tag, 'type');
      const color = attrOf(tag, 'color');
      if (id) {
        const label = filamentLabel(type, color);
        if (label && !labels[id]) labels[id] = label;
      }
    });
  }
  return labels;
}

// Shared by the 3MF and STL geometry paths: volume -> grams (density, infill)
// -> hours (active printer's grams/hour, plus a swap overhead per extra colour).
function massAndHours(totalMm3, numColors) {
  const printer = getActivePrinter();
  const density       = +settings.estDensity || 1.24;
  const fillPct       = +settings.estFillPct || 30;
  const gramsPerHour  = +(printer?.gramsPerHour) || 18;
  const swapPct       = printer && printer.swapPct !== '' && printer.swapPct != null
    ? +printer.swapPct : 25;
  const volCm3 = totalMm3 / 1000;
  const totalG = volCm3 * density * (fillPct / 100);
  const overheadFactor = 1 + (swapPct / 100) * (Math.max(1, numColors) - 1);
  return { volCm3, totalG, hours: (totalG / gramsPerHour) * overheadFactor };
}

async function estimateFromGeometry(zip) {
  const paths = filePaths(zip);
  const modelPaths = paths.filter(p => /\.model$/i.test(p));
  if (modelPaths.length === 0) return null;

  const partExtruder = await readPartExtruderMap(zip);

  const normPath = (p) => p.replace(/^\/+/, '').toLowerCase();

  // Every <object> in every model file, keyed "path#id": its mesh (if any)
  // and the components it places, each with its transform's volume scale.
  const objects = new Map();
  function readObjects(xml, path) {
    for (const { attrs: objAttrs, body } of elements(xml, 'object')) {
      const objId = attrOf(objAttrs, 'id');
      if (!objId) continue;
      const verts = [];
      let vm;
      while ((vm = RE_VERTEX.exec(body))) {
        const x = attrOf(vm[1], 'x'), y = attrOf(vm[1], 'y'), z = attrOf(vm[1], 'z');
        if (x === undefined || y === undefined || z === undefined) continue;
        verts.push({ x: +x, y: +y, z: +z });
      }
      RE_VERTEX.lastIndex = 0;
      const tris = [];
      let tm;
      while ((tm = RE_TRIANGLE_FULL.exec(body))) {
        const attrs = tm[1];
        const v1 = attrs.match(/\bv1\s*=\s*"(\d+)"/i);
        const v2 = attrs.match(/\bv2\s*=\s*"(\d+)"/i);
        const v3 = attrs.match(/\bv3\s*=\s*"(\d+)"/i);
        if (!v1 || !v2 || !v3) continue;
        // Skip triangles that point past the vertex list.
        if (+v1[1] >= verts.length || +v2[1] >= verts.length || +v3[1] >= verts.length) continue;
        const paint    = attrOf(attrs, 'paint_color');
        const extruder = attrOf(attrs, 'extruder');
        const pindex   = attrOf(attrs, 'pindex');
        const tPaint = paint ?? extruder ?? pindex;
        const colorKey = String(tPaint ?? partExtruder.get(objId) ?? '0');
        tris.push({ v1: +v1[1], v2: +v2[1], v3: +v3[1], color: colorKey });
      }
      RE_TRIANGLE_FULL.lastIndex = 0;
      const comps = [];
      let cm;
      while ((cm = RE_COMPONENT.exec(body))) {
        const ref = instanceRef(cm[1], path);
        if (ref) comps.push(ref);
      }
      RE_COMPONENT.lastIndex = 0;
      objects.set(`${path}#${objId}`, { verts, tris, comps });
    }
  }
  // <item> and <component> share objectid / p:path / transform.
  function instanceRef(attrs, path) {
    const id = attrOf(attrs, 'objectid');
    if (!id) return null;
    const p = attrs.match(/(?:^|\s)(?:\w+:)?path\s*=\s*"([^"]+)"/i)?.[1];
    const transform = attrOf(attrs, 'transform');
    return { key: `${p ? normPath(p) : path}#${id}`, scale: transformScale(transform) };
  }

  let rootPath = null;
  let rootXml = null;
  const rels = paths.find(p => /^_rels\/\.rels$/i.test(p));
  if (rels) {
    try {
      const t = (await readEntry(zip, rels, MAX_XML_BYTES)).match(/\bTarget\s*=\s*"([^"]+\.model)"/i);
      if (t) rootPath = normPath(t[1]);
    } catch { /* fall through */ }
  }
  for (const mp of modelPaths) {
    let xml;
    try { xml = await readEntry(zip, mp, MAX_XML_BYTES); }
    catch { continue; }
    readObjects(xml, normPath(mp));
    if (normPath(mp) === rootPath || (!rootPath && /(^|\/)3dmodel\.model$/i.test(mp))) {
      rootPath = normPath(mp);
      rootXml = xml;
    }
  }

  let totalMm3 = 0;
  const volByColor = new Map();
  function add(map, key, val) { map.set(key, (map.get(key) || 0) + val); }

  // Volume and per-colour surface area of a mesh, computed once per object.
  const meshStats = new Map();
  function addMesh(o, scale) {
    let s = meshStats.get(o);
    if (!s) {
      const areaByColor = new Map();
      for (const t of o.tris) add(areaByColor, t.color, triArea(o.verts[t.v1], o.verts[t.v2], o.verts[t.v3]));
      s = { vol: meshVolumeMm3(o.verts, o.tris), areaByColor };
      meshStats.set(o, s);
    }
    const objVol = s.vol * scale;
    if (!isFinite(objVol) || objVol <= 0) return;
    totalMm3 += objVol;
    if (s.areaByColor.size === 1) {
      add(volByColor, [...s.areaByColor.keys()][0], objVol);
    } else {
      const totalObjArea = [...s.areaByColor.values()].reduce((sum, a) => sum + a, 0) || 1;
      for (const [color, area] of s.areaByColor) add(volByColor, color, objVol * (area / totalObjArea));
    }
  }
  const hasMesh = (o) => o.verts.length > 0 && o.tris.length > 0;

  // Count what the <build> places: once per item, through nested components,
  // with the transforms' scales multiplied together.
  let placements = 0;
  function addInstance(key, scale, stack) {
    const o = objects.get(key);
    if (!o || stack.has(key)) return; // missing, or a component cycle
    if (++placements > MAX_PLACEMENTS) {
      throw new Error('This 3MF model is too complex to estimate.');
    }
    stack.add(key);
    if (hasMesh(o)) addMesh(o, scale);
    for (const c of o.comps) addInstance(c.key, scale * c.scale, stack);
    stack.delete(key);
  }
  if (rootXml) {
    const body = elements(rootXml, 'build').next().value?.body || '';
    let im;
    while ((im = RE_ITEM.exec(body))) {
      const ref = instanceRef(im[1], rootPath);
      if (ref) addInstance(ref.key, ref.scale, new Set());
    }
    RE_ITEM.lastIndex = 0;
  }
  // No <build> (or nothing on it resolved): count each mesh object once.
  if (totalMm3 <= 0) {
    for (const o of objects.values()) if (hasMesh(o)) addMesh(o, 1);
  }

  if (!isFinite(totalMm3) || totalMm3 <= 0) return null;

  const distinctColors = volByColor.size;
  const { volCm3, totalG, hours } = massAndHours(totalMm3, distinctColors);

  const filamentLabels = await readFilamentLabelsFromZip(zip);

  const filamentRows = [];
  if (distinctColors <= 1) {
    filamentRows.push(filamentRow('Estimated · adjust if needed', totalG));
  } else {
    const totalVol = [...volByColor.values()].reduce((s, v) => s + v, 0) || 1;
    const sorted = [...volByColor.entries()].sort((a, b) => b[1] - a[1]);
    sorted.forEach(([color, vol], idx) => {
      const share = vol / totalVol;
      const grams = totalG * share;
      if (share < 0.001 && grams < 0.005) return;
      const label = filamentLabels[+color] || filamentLabels[color] || null;
      const name = label ? `Est. ${label}` : `Est. filament ${idx + 1} (paint ${color})`;
      filamentRows.push(filamentRow(name, grams));
    });
  }

  return {
    hours,
    filaments: filamentRows,
    meshVolumeCm3: volCm3,
  };
}

// ---------- bare STL (binary and ASCII), units are mm ----------

const MAX_STL_TRIANGLES = 10_000_000;
const RE_STL_VERTEX = /^[ \t]*vertex[ \t]+(\S+)[ \t]+(\S+)[ \t]+(\S+)[ \t]*$/gim;
const STL_ERR = 'Not a valid STL file';
const STL_TOO_MANY = 'This STL has too many triangles to estimate.';

// maxTriangles is a parameter so tests can check the cap without a huge buffer.
export function parseStl(buf, maxTriangles = MAX_STL_TRIANGLES) {
  if (!buf || buf.byteLength < 15) throw new Error(STL_ERR);
  const verts = [];
  const tris = [];
  const addTri = (a, b, c) => {
    const i = verts.length;
    verts.push(a, b, c);
    tris.push({ v1: i, v2: i + 1, v3: i + 2 });
  };
  const binCount = buf.byteLength >= 84 ? new DataView(buf).getUint32(80, true) : 0;
  if (binCount > 0 && buf.byteLength === 84 + 50 * binCount) {
    if (binCount > maxTriangles) throw new Error(STL_TOO_MANY);
    const dv = new DataView(buf);
    const pt = (o) => ({ x: dv.getFloat32(o, true), y: dv.getFloat32(o + 4, true), z: dv.getFloat32(o + 8, true) });
    for (let i = 0, o = 84; i < binCount; i++, o += 50) addTri(pt(o + 12), pt(o + 24), pt(o + 36));
  } else {
    if (buf.byteLength > MAX_GCODE_BYTES) throw new Error('This STL is too large to read.');
    const text = new TextDecoder('utf-8').decode(buf);
    if (!/^\s*solid/i.test(text) || !/facet/i.test(text)) throw new Error(STL_ERR);
    RE_STL_VERTEX.lastIndex = 0;
    let m, pts = [];
    while ((m = RE_STL_VERTEX.exec(text))) {
      pts.push({ x: +m[1], y: +m[2], z: +m[3] });
      if (pts.length === 3) {
        if (tris.length >= maxTriangles) throw new Error(STL_TOO_MANY);
        addTri(pts[0], pts[1], pts[2]);
        pts = [];
      }
    }
    RE_STL_VERTEX.lastIndex = 0;
  }
  if (tris.length === 0) throw new Error(STL_ERR);
  const mm3 = meshVolumeMm3(verts, tris);
  if (!isFinite(mm3) || mm3 <= 0) return { hours: 0, filaments: [] };
  const { volCm3, totalG, hours } = massAndHours(mm3, 1);
  return {
    hours,
    filaments: [filamentRow('Estimated · adjust if needed', totalG)],
    estimated: true,
    meshVolumeCm3: volCm3,
  };
}
