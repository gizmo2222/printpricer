// Static checks on .github/workflows/deploy.yml (B16 CI hardening, plus the hand-kept upload list).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const yml = readFileSync(join(root, '.github', 'workflows', 'deploy.yml'), 'utf8').replace(/\r\n/g, '\n');

describe('deploy.yml', () => {
  it('pins every action to a full commit SHA', () => {
    const uses = [...yml.matchAll(/^\s*(?:-\s*)?uses:\s*(\S+)/gm)].map(m => m[1]);
    assert.ok(uses.length > 0);
    for (const u of uses) assert.match(u, /^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/, u);
  });

  it('grants the token read-only repository access at the top level', () => {
    assert.match(yml, /^permissions:\n  contents: read\n/m);
  });

  it('uploads every app file', () => {
    const app = join(root, 'printpricer');
    const files = ['index.html', 'css/styles.css',
      ...readdirSync(join(app, 'js')).filter(f => f.endsWith('.js')).map(f => `js/${f}`)];
    for (const f of files) assert.ok(yml.includes(`put printpricer/${f} `), `missing put for ${f}`);
  });
});
