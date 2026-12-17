import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
test('serves viewer and bundled PDF assets', async t => {
  const port = 20000 + Math.floor(Math.random()*20000);
  const child = spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
  try {
    let stderr = '';
    child.stderr.on('data', chunk => stderr += chunk);
    const started = await Promise.race([once(child.stdout,'data').then(() => true),once(child,'close').then(() => false)]);
    if (!started && stderr.includes('EPERM')) { t.skip('Sandbox prohibits listening on a local port'); return; }
    assert.ok(started, stderr);
    const base = 'http://127.0.0.1:' + port;
    const home = await fetch(base);
    assert.equal(home.status,200); assert.match(await home.text(),/Paperdesk/);
    const worker = await fetch(base+'/vendor/pdf.worker.mjs',{method:'HEAD'});
    assert.equal(worker.status,200); assert.match(worker.headers.get('content-type'),/javascript/);
    const sample = await fetch(base+'/sample.pdf');
    assert.equal(sample.status,200); assert.equal((await sample.text()).slice(0,5),'%PDF-');
    assert.equal((await fetch(base+'/missing')).status,404);
    assert.equal((await fetch(base,{method:'POST'})).status,405);
    assert.equal((await readFile('sample.pdf')).subarray(0,5).toString(),'%PDF-');
  } finally { child.kill(); }
});
