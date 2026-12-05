import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const expected = 'BTC back over $46,000 by Monday: perp funding never went negative through the 16% flush, so leverage held, only spot sold, and the sellers are nearly out.';
for (const directory of ['out1', 'out2']) {
  const run = spawnSync(process.execPath, ['main.ts'], {
    env: { ...process.env, MAKEFUN_OUTPUT_DIR: directory }, encoding: 'utf8',
  });
  assert.equal(run.status, 0, `entry process failed: ${run.stderr}`);
  assert.deepEqual(readFileSync(`${directory}/entry.txt`), Buffer.from(expected, 'utf8'));
  assert.equal(run.stdout, `CHARS: 154\nBYTES: 154\n${expected}\n`);
}
assert.deepEqual(readFileSync('out1/entry.txt'), readFileSync('out2/entry.txt'));
console.log('PASS: exact 154-character UTF-8 entry; deterministic across two runs.');
