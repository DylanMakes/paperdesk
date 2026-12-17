import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
test('bundled sample has a valid PDF header and cross-reference offset', async () => {
  const b = await readFile('sample.pdf');
  assert.equal(b.subarray(0,8).toString(),'%PDF-1.4');
  const end = b.toString().match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(end);
  assert.equal(b.subarray(Number(end[1]),Number(end[1])+4).toString(),'xref');
  assert.match(b.toString(),/\/Count 3/);
});
test('viewer references and bundled worker exist', async () => {
  const html = await readFile('index.html','utf8');
  for (const name of ['app.js','style.css','icon.svg']) { assert.ok(html.includes(name)); await access(name); }
  await access('vendor/pdf.mjs'); await access('vendor/pdf.worker.mjs'); await access('vendor/LICENSE');
});
