// Runs tools/bump-cachebust.ps1 on scratch folders (Windows only).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const script = join(import.meta.dirname, '..', 'tools', 'bump-cachebust.ps1');
const win = process.platform === 'win32';

function scratch(jsBody, html = '<link href="css/styles.css?v=7"><script src="js/main.js?v=7"></script>\r\n') {
  const root = mkdtempSync(join(tmpdir(), 'bump-'));
  mkdirSync(join(root, 'printpricer', 'js'), { recursive: true });
  writeFileSync(join(root, 'printpricer', 'index.html'), html);
  writeFileSync(join(root, 'printpricer', 'js', 'main.js'), jsBody);
  writeFileSync(join(root, 'CLAUDE.md'), 'carry `?v=7` (2 refs)\n');
  return root;
}
const run = (root, ...args) => spawnSync('powershell.exe',
  ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-Root', root, ...args], { encoding: 'utf8' });
const read = (root, ...p) => readFileSync(join(root, ...p), 'utf8');

describe('bump-cachebust.ps1', { skip: !win && 'needs Windows PowerShell' }, () => {
  it('bumps every reference by one and keeps CRLF', () => {
    const root = scratch("import a from './a.js?v=7';\r\nimport b from './b.js?v=7';\r\n");
    try {
      const r = run(root);
      assert.equal(r.status, 0, r.stderr);
      assert.equal(read(root, 'printpricer', 'js', 'main.js'), "import a from './a.js?v=8';\r\nimport b from './b.js?v=8';\r\n");
      assert.match(read(root, 'printpricer', 'index.html'), /styles\.css\?v=8.*main\.js\?v=8/);
      assert.equal(read(root, 'CLAUDE.md'), 'carry `?v=8` (2 refs)\n');
      assert.equal(read(root, 'printpricer', 'js', 'main.js').charCodeAt(0), 'i'.charCodeAt(0)); // no BOM
      // safe to re-run: goes on to the next number
      assert.equal(run(root).status, 0);
      assert.match(read(root, 'printpricer', 'index.html'), /\?v=9/);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('-WhatIf changes nothing', () => {
    const root = scratch("import a from './a.js?v=7';\n");
    try {
      assert.equal(run(root, '-WhatIf').status, 0);
      assert.equal(read(root, 'printpricer', 'js', 'main.js'), "import a from './a.js?v=7';\n");
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('refuses mixed versions with exit 1', () => {
    const root = scratch("import a from './a.js?v=6';\n");
    try {
      const r = run(root);
      assert.equal(r.status, 1);
      assert.equal(read(root, 'printpricer', 'js', 'main.js'), "import a from './a.js?v=6';\n");
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
