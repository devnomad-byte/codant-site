import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

if (process.argv.length !== 3) {
  console.error('Usage: node create-demo.mjs <new-project-directory>');
  process.exit(1);
}

const root = resolve(process.argv[2]);
mkdirSync(root);

const settings = JSON.stringify({ defaultEncoding: 'latin1' }, null, 2) + '\n';
writeFileSync(join(root, 'import-options.json'), settings);
writeFileSync(join(root, 'export-options.json'), settings);

writeFileSync(join(root, 'text-io.mjs'), `import { readFileSync, writeFileSync } from 'node:fs';

function configuredEncoding(optionsFile, override) {
  const options = JSON.parse(readFileSync(new URL(optionsFile, import.meta.url), 'utf8'));
  return override ?? options.defaultEncoding;
}

export function importText(file, override) {
  return readFileSync(file, configuredEncoding('./import-options.json', override));
}

export function exportText(file, text, override) {
  writeFileSync(file, text, configuredEncoding('./export-options.json', override));
}
`);

writeFileSync(join(root, 'verify.mjs'), `import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exportText, importText } from './text-io.mjs';

const expectedDefault = process.argv[2] ?? 'UTF-8';
assert.ok(Buffer.isEncoding(expectedDefault), 'Unknown expected encoding');

const sample = 'caf\u00e9';
const scratch = mkdtempSync(join(tmpdir(), 'codant-encoding-'));
const input = join(scratch, 'input.txt');
const output = join(scratch, 'output.txt');

function verifyEncoding(expected, override) {
  const bytes = Buffer.from(sample, expected);
  writeFileSync(input, bytes);
  assert.equal(importText(input, override), sample, 'Import must decode the expected bytes');
  exportText(output, sample, override);
  assert.deepEqual(readFileSync(output), bytes, 'Export must write the expected bytes');
}

try {
  verifyEncoding(expectedDefault);
  verifyEncoding('latin1', 'latin1');
  verifyEncoding('utf16le', 'utf16le');
  console.log('Verified import and export defaults: ' + expectedDefault + '; explicit overrides: latin1 and utf16le.');
} finally {
  rmSync(input, { force: true });
  rmSync(output, { force: true });
  rmdirSync(scratch);
}
`);

console.log(root);
