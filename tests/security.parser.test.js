import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetApp } from './helpers/reset.js';
import { parse3mf, parseStl } from '../printpricer/js/parser.js';

const realZip = globalThis.JSZip;
beforeEach(resetApp);
afterEach(() => { globalThis.JSZip = realZip; });

// Install a fake JSZip whose archive holds `entries` ({path: text | {text, size}}).
function fakeZip(entries) {
  const files = {};
  for (const [path, v] of Object.entries(entries)) {
    const text = typeof v === 'string' ? v : v.text;
    const entry = { dir: false, async: async () => text };
    if (typeof v === 'object' && v.size !== undefined) entry._data = { uncompressedSize: v.size };
    files[path] = entry;
  }
  globalThis.JSZip = { loadAsync: async () => ({ files, file: (p) => files[p] || null }) };
}
const timed = async (fn) => { const t = Date.now(); const r = await fn(); return [r, Date.now() - t]; };
const CUBE = (id = '1') => `<object id="${id}"><mesh><vertices>` +
  '<vertex x="0" y="0" z="0"/><vertex x="10" y="0" z="0"/><vertex x="0" y="10" z="0"/><vertex x="0" y="0" z="10"/>' +
  '</vertices><triangles><triangle v1="0" v2="2" v3="1"/><triangle v1="0" v2="1" v3="3"/>' +
  '<triangle v1="1" v2="2" v3="3"/><triangle v1="0" v3="2" v2="3"/></triangles></mesh></object>';
const model = (objs, build) => `<model><resources>${objs}</resources><build>${build}</build></model>`;

describe('parser security', () => {
  it('redos-3mf-vertex-1: hostile <vertex> run parses fast', async () => {
    fakeZip({ '3D/3dmodel.model': model(`<object id="1"><mesh><vertices>${'<vertex x="1" y="1" '.repeat(300)}</vertices></mesh></object>`, '<item objectid="1"/>') });
    const [, ms] = await timed(() => parse3mf(new Uint8Array(1)).catch(() => null));
    assert.ok(ms < 1000, `took ${ms} ms`);
  });

  it('redos-3mf-vertex-1: valid vertices still give the same estimate', async () => {
    fakeZip({ '3D/3dmodel.model': model(CUBE(), '<item objectid="1"/>') });
    const r = await parse3mf(new Uint8Array(1));
    assert.ok(r.estimated && r.meshVolumeCm3 > 0);
  });

  it('redos-3mf-metadata-1: hostile <metadata> in slice_info parses fast', async () => {
    const bad = '<metadata key="prediction" '.repeat(2000);
    fakeZip({ 'Metadata/slice_info.config': `<config><plate>${bad}</plate></config>`, '3D/3dmodel.model': model(CUBE(), '<item objectid="1"/>') });
    const [, ms] = await timed(() => parse3mf(new Uint8Array(1)).catch(() => null));
    assert.ok(ms < 1000, `took ${ms} ms`);
  });

  it('redos-3mf-metadata-1: both attribute orders still read prediction', async () => {
    for (const tag of ['<metadata key="prediction" value="7200"/>', '<metadata value="7200" key="prediction"/>']) {
      fakeZip({ 'Metadata/slice_info.config': `<config><plate>${tag}<filament id="1" used_g="5" type="PLA"/></plate></config>` });
      const r = await parse3mf(new Uint8Array(1));
      assert.equal(r.hours, 2);
    }
  });

  // Each of these made every tag search to the end of the text: 40,000 of them took 8 to 50 seconds.
  const run = (tag) => tag.repeat(40000);
  const cube3mf = (more) => ({ '3D/3dmodel.model': model(CUBE(), '<item objectid="1"/>'), ...more });
  const inObject = (tags) => ({ '3D/3dmodel.model': model(`<object id="2">${run(tags)}</object>` + CUBE(), '<item objectid="1"/>') });
  for (const [name, files] of [
    ['<plate>', cube3mf({ 'Metadata/slice_info.config': run('<plate>') })],
    ['<plate', cube3mf({ 'Metadata/slice_info.config': run('<plate ') })],
    ['<metadata', cube3mf({ 'Metadata/slice_info.config': run('<metadata ') })],
    ['<filament', cube3mf({ 'Metadata/slice_info.config': run('<filament ') })],
    ['<part> in model_settings', cube3mf({ 'Metadata/model_settings.config': run('<part id="1">') })],
    ['<object> in model_settings', cube3mf({ 'Metadata/model_settings.config': run('<object id="1">') })],
    ['<object> in the model', { '3D/3dmodel.model': run('<object id="1">') }],
    ['<vertex', inObject('<vertex ')],
    ['<triangle', inObject('<triangle ')],
    ['<component', inObject('<component ')],
    ['<build>', { '3D/3dmodel.model': CUBE() + run('<build>') }],
    ['<item', { '3D/3dmodel.model': model(CUBE(), run('<item ')) }],
  ]) {
    it(`redos-3mf-unclosed-1: many unclosed ${name} tags parse fast`, async () => {
      fakeZip(files);
      const [, ms] = await timed(() => parse3mf(new Uint8Array(1)).catch(() => null));
      assert.ok(ms < 1000, `took ${ms} ms`);
    });
  }

  it('redos-3mf-metadata-1: hostile model_settings extruder metadata parses fast', async () => {
    const bad = '<metadata key="extruder" '.repeat(2000);
    fakeZip({ 'Metadata/model_settings.config': `<config><object id="1">${bad}</object></config>`, '3D/3dmodel.model': model(CUBE(), '<item objectid="1"/>') });
    const [, ms] = await timed(() => parse3mf(new Uint8Array(1)).catch(() => null));
    assert.ok(ms < 1000, `took ${ms} ms`);
  });

  it('dos-3mf-component-dag-1: shared component DAG is refused quickly', async () => {
    let objs = CUBE('0');
    for (let i = 1; i <= 40; i++) {
      objs += `<object id="${i}"><components><component objectid="${i - 1}"/><component objectid="${i - 1}"/></components></object>`;
    }
    fakeZip({ '3D/3dmodel.model': model(objs, '<item objectid="40"/>') });
    const [res, ms] = await timed(() => parse3mf(new Uint8Array(1)).then(() => 'ok', e => e.message));
    assert.match(res, /too complex/);
    assert.ok(ms < 1000, `took ${ms} ms`);
  });

  it('dos-3mf-component-dag-1: ordinary nested components still work', async () => {
    const objs = CUBE('0') + '<object id="1"><components><component objectid="0"/><component objectid="0"/></components></object>';
    fakeZip({ '3D/3dmodel.model': model(objs, '<item objectid="1"/>') });
    const r = await parse3mf(new Uint8Array(1));
    assert.ok(r.meshVolumeCm3 > 0);
  });

  it('dos-stl-1: a binary STL over the triangle cap is refused before it is read', () => {
    const n = 11;
    const buf = new ArrayBuffer(84 + 50 * n);
    new DataView(buf).setUint32(80, n, true);
    assert.throws(() => parseStl(buf, 10), /too many triangles/);
  });

  it('dos-stl-2: an ASCII STL over the triangle cap is refused', () => {
    const facet = 'facet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\n';
    const text = 'solid x\n' + facet.repeat(11) + 'endsolid x\n';
    assert.throws(() => parseStl(new TextEncoder().encode(text).buffer, 10), /too many triangles/);
  });

  it('redos-stl-1: hostile ASCII STL lines parse fast', () => {
    const text = 'solid x\nfacet\n' + 'vertex 1 1 1 '.repeat(20000) + '\n' + 'vertex ' + ' '.repeat(50000) + 'z\n';
    const [, ms] = (() => { const t = Date.now(); try { parseStl(new TextEncoder().encode(text).buffer); } catch { /* no triangles */ } return [0, Date.now() - t]; })();
    assert.ok(ms < 1000, `took ${ms} ms`);
  });

  it('dos-zip-bomb-1: oversized declared entry is refused, unknown size allowed', async () => {
    fakeZip({ 'Metadata/slice_info.config': { text: '<plate/>', size: 65 * 1024 * 1024 } });
    await assert.rejects(parse3mf(new Uint8Array(1)), /too large/);
    fakeZip({ '3D/3dmodel.model': { text: model(CUBE(), '<item objectid="1"/>'), size: 1000 } });
    assert.ok((await parse3mf(new Uint8Array(1))).meshVolumeCm3 > 0);
    fakeZip({ '3D/3dmodel.model': model(CUBE(), '<item objectid="1"/>') });
    assert.ok((await parse3mf(new Uint8Array(1))).meshVolumeCm3 > 0);
  });

  it('parser-13: prototype-named paint keys do not read the label map prototype', async () => {
    const tri = (c) => `<triangle v1="0" v2="2" v3="1" paint_color="${c}"/>`;
    const obj = '<object id="1"><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="10" y="0" z="0"/>' +
      '<vertex x="0" y="10" z="0"/><vertex x="0" y="0" z="10"/></vertices><triangles>' +
      tri('constructor') + '<triangle v1="0" v2="1" v3="3" paint_color="__proto__"/>' +
      '<triangle v1="1" v2="2" v3="3" paint_color="1"/></triangles></mesh></object>';
    fakeZip({
      '3D/3dmodel.model': model(obj, '<item objectid="1"/>'),
      'Metadata/project_settings.config': '<config><filament id="1" type="PLA" color="#FF0000FF"/></config>',
    });
    const r = await parse3mf(new Uint8Array(1));
    assert.ok(r.filaments.length >= 2);
    for (const f of r.filaments) assert.ok(!/function|Object/.test(f.name), f.name);
    assert.ok(r.filaments.some(f => /paint constructor/.test(f.name)));
  });
});
