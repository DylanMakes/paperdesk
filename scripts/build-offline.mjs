import {readFile, writeFile} from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p,root));
const b64 = b => b.toString('base64');
const [html, css, app, pdf, worker, sample, icon, license] = await Promise.all(
  ['index.html','style.css','app.js','vendor/pdf.mjs','vendor/pdf.worker.mjs','sample.pdf','icon.svg','vendor/LICENSE'].map(read)
);
// Embed the engine and worker as local Blob URLs. No network access is needed.
const bootstrap = `const from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const moduleURL = URL.createObjectURL(new Blob([from64('${b64(pdf)}')],{type:'text/javascript'}));
const workerURL = URL.createObjectURL(new Blob([from64('${b64(worker)}')],{type:'text/javascript'}));
const pdfjs = await import(moduleURL);`;
let js = app.toString()
  .replace("import * as pdfjs from './vendor/pdf.mjs';", bootstrap)
  .replace("new URL('./vendor/pdf.worker.mjs', import.meta.url).href", 'workerURL')
  .replace("cMapUrl:'./vendor/cmaps/', cMapPacked:true,\n    standardFontDataUrl:'./vendor/standard_fonts/', wasmUrl:'./vendor/wasm/', iccUrl:'./vendor/iccs/', isEvalSupported:false", "useSystemFonts:true, isEvalSupported:false")
  .replace("const r = await fetch('./sample.pdf'); if (!r.ok) throw Error(); await load(new Uint8Array(await r.arrayBuffer()),'Paperdesk sample.pdf');", `await load(from64('${b64(sample)}'),'Paperdesk sample.pdf');`);
const iconURL = 'data:image/svg+xml;base64,' + b64(icon);
const output = ('<!-- PDF.js license\n' + license.toString() + '\n-->\n' + html.toString())
  .replaceAll('icon.svg',iconURL)
  .replace('<link rel="stylesheet" href="style.css">','<style>' + css + '</style>')
  .replace('<script type="module" src="app.js"></script>','<script type="module">' + js.replaceAll('</script','<\\/script') + '</script>');
await writeFile(new URL('Paperdesk.html',root),output);
console.log('Built Paperdesk.html');
