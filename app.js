import * as pdfjs from './vendor/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.mjs', import.meta.url).href;
const $ = id => document.getElementById(id);
let doc = null, bytes = null, name = '', page = 1, scale = 1, rotation = 0, renderTask, textTask, loadId = 0, renderId = 0, searchId = 0;
let messageTimer, fitMode = true;
function notify(message) {
  $('message').textContent = message;
  $('message').hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => $('message').hidden = true, 4500);
}
function choose() { $('file').click(); }
$('open').onclick = choose;
$('drop').onclick = choose;
$('drop').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } };
$('file').onchange = async e => { const f = e.target.files[0]; if (f) await openFile(f); e.target.value = ''; };
async function openFile(file) {
  if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') { notify('Please choose a PDF file.'); return; }
  try { await load(new Uint8Array(await file.arrayBuffer()), file.name); } catch { notify('Could not read this file.'); }
}
async function load(data, filename) {
  const id = ++loadId;
  const task = pdfjs.getDocument({data: data.slice(), cMapUrl:'./vendor/cmaps/', cMapPacked:true,
    standardFontDataUrl:'./vendor/standard_fonts/', wasmUrl:'./vendor/wasm/', iccUrl:'./vendor/iccs/', isEvalSupported:false});
  task.onPassword = (update, reason) => {
    const password = window.prompt(reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD ? 'Incorrect password. Try again:' : 'Enter the PDF password:');
    if (password === null) task.destroy(); else update(password);
  };
  try {
    const loaded = await task.promise;
    if (id !== loadId) { await loaded.destroy(); return; }
    ++renderId; renderTask?.cancel(); textTask?.cancel();
    const old = doc;
    doc = loaded; bytes = data; name = filename; page = 1; rotation = 0; fitMode = true;
    if (old) old.destroy().catch(() => {});
    $('welcome').hidden = true; $('viewer').hidden = false;
    $('filename').textContent = name;
    $('total').textContent = '/ ' + doc.numPages;
    $('page').max = doc.numPages;
    $('searchbar').hidden = true; $('results').hidden = true; $('query').value = ''; $('searchStatus').textContent = ''; ++searchId;
    buildPages(); await fitWidth();
  } catch (err) {
    if (id === loadId) notify(err?.name === 'PasswordException' ? 'Password required.' : 'Unable to open this PDF.');
  }
}
function buildPages() {
  const frag = document.createDocumentFragment();
  for (let i=1;i<=doc.numPages;i++) {
    const b = document.createElement('button'); b.className = 'page-item'; b.textContent = 'Page ' + i;
    b.dataset.page = i; b.onclick = () => go(i); frag.append(b);
  }
  $('pageList').replaceChildren(frag);
}
function updateControls() {
  $('page').value = page; $('zoom').textContent = Math.round(scale * 100) + '%';
  $('prev').disabled = page <= 1; $('next').disabled = page >= doc.numPages;
  for (const b of $('pageList').children) {
    const active = Number(b.dataset.page) === page;
    b.classList.toggle('active', active);
    if (active) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
  }
  const active = $('pageList').querySelector('.active');
  if (active && !$('sidebar').hidden) active.scrollIntoView({block:'nearest'});
  $('details').textContent = 'Page ' + page + ' of ' + doc.numPages;
}
async function render() {
  if (!doc) return;
  const id = ++renderId;
  renderTask?.cancel(); textTask?.cancel();
  const currentDoc = doc;
  try {
    const p = await currentDoc.getPage(page);
    if (id !== renderId) return;
    const viewport = p.getViewport({scale, rotation:(p.rotate + rotation) % 360});
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    // Limit canvas memory on very large pages.
    const outputScale = Math.min(ratio, Math.sqrt(16000000 / (viewport.width * viewport.height)));
    const canvas = $('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width * outputScale));
    canvas.height = Math.max(1, Math.floor(viewport.height * outputScale));
    canvas.style.width = viewport.width + 'px'; canvas.style.height = viewport.height + 'px';
    $('sheet').style.width = viewport.width + 'px'; $('sheet').style.height = viewport.height + 'px';
    $('sheet').style.setProperty('--total-scale-factor', scale * (p.userUnit || 1));
    $('textLayer').replaceChildren();
    renderTask = p.render({canvasContext:canvas.getContext('2d'), viewport,
      transform:outputScale === 1 ? null : [outputScale,0,0,outputScale,0,0]});
    await renderTask.promise;
    if (id !== renderId) return;
    const content = await p.getTextContent();
    if (id !== renderId) return;
    textTask = new pdfjs.TextLayer({textContentSource:content, container:$('textLayer'), viewport});
    await textTask.render();
  } catch (err) {
    if (id === renderId && err?.name !== 'RenderingCancelledException' && err?.name !== 'AbortException') notify('This page could not be rendered.');
  }
}
async function fitWidth() {
  if (!doc) return;
  fitMode = true;
  const current = doc, n = page, r = rotation;
  const p = await current.getPage(n);
  if (current !== doc || n !== page || r !== rotation || !fitMode) return;
  const v = p.getViewport({scale:1, rotation:(p.rotate + r) % 360});
  const style = getComputedStyle($('stage'));
  const available = $('stage').clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  scale = Math.max(.05, Math.min(4, available / v.width));
  updateControls(); await render();
}
function go(n) {
  if (!doc) return;
  page = Math.max(1, Math.min(doc.numPages, Math.trunc(Number(n)) || 1));
  $('stage').scrollTop = 0;
  if (fitMode) fitWidth(); else { updateControls(); render(); }
}
function zoomBy(factor) {
  if (!doc) return;
  fitMode = false; scale = Math.max(.1, Math.min(4, scale * factor)); updateControls(); render();
}
$('prev').onclick = () => go(page-1); $('next').onclick = () => go(page+1);
$('page').onchange = e => go(e.target.value);
$('page').onkeydown = e => { if (e.key === 'Enter') { go(e.target.value); e.target.blur(); } };
$('minus').onclick = () => zoomBy(1/1.2); $('plus').onclick = () => zoomBy(1.2);
$('fit').onclick = fitWidth;
$('rotate').onclick = () => { rotation = (rotation+90)%360; if (fitMode) fitWidth(); else render(); };
$('sidebarToggle').onclick = () => { $('sidebar').hidden = !$('sidebar').hidden; if (fitMode) fitWidth(); };
$('download').onclick = () => {
  if (!bytes) return;
  const url = URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
$('findToggle').onclick = () => {
  $('searchbar').hidden = !$('searchbar').hidden;
  if (!$('searchbar').hidden) $('query').focus();
};
async function search() {
  const q = $('query').value.trim().toLocaleLowerCase(), id = ++searchId, current = doc;
  $('results').hidden = true; $('results').replaceChildren();
  if (!q || !current) { $('searchStatus').textContent = ''; return; }
  $('searchStatus').textContent = 'Searching…';
  let hits = 0, pages = [];
  try {
    for (let i=1;i<=current.numPages;i++) {
      if (id !== searchId || current !== doc) return;
      const p = await current.getPage(i), content = await p.getTextContent();
      const text = content.items.map(x => x.str || '').join(' ').toLocaleLowerCase();
      const count = text.split(q).length-1;
      if (count) { hits += count; pages.push(i); }
    }
    if (id !== searchId || current !== doc) return;
    $('searchStatus').textContent = hits ? hits + ' match' + (hits===1?'':'es') + ' on ' + pages.length + ' page' + (pages.length===1?'':'s') : 'No matches';
    if (pages.length) {
      for (const n of pages) { const opt = document.createElement('option'); opt.value=n; opt.textContent='Page '+n; $('results').append(opt); }
      $('results').hidden = false; go(pages[0]);
    }
  } catch { if (id === searchId) $('searchStatus').textContent = 'Search failed.'; }
}
$('searchButton').onclick = search;
$('query').onkeydown = e => { if (e.key === 'Enter') search(); };
$('query').oninput = () => { ++searchId; $('results').hidden = true; $('searchStatus').textContent = ''; };
$('results').onchange = e => go(e.target.value);
$('sample').onclick = async () => {
  try { const r = await fetch('./sample.pdf'); if (!r.ok) throw Error(); await load(new Uint8Array(await r.arrayBuffer()),'Paperdesk sample.pdf'); }
  catch { notify('Sample PDF unavailable.'); }
};
for (const event of ['dragenter','dragover','dragleave','drop']) {
  window.addEventListener(event, e => {
    if (!Array.from(e.dataTransfer?.types || []).includes('Files')) return;
    e.preventDefault();
    $('drop').classList.toggle('drag', event === 'dragenter' || event === 'dragover');
    if (event === 'drop' && e.dataTransfer.files[0]) openFile(e.dataTransfer.files[0]);
  });
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') { e.preventDefault(); choose(); return; }
  if (!doc) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); $('searchbar').hidden = false; $('query').focus(); return; }
  if (['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(page+1); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(page-1); }
  if (e.key === '+' || e.key === '=') zoomBy(1.2);
  if (e.key === '-') zoomBy(1/1.2);
});
let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (doc && fitMode) fitWidth(); },150); });
let printing = false;
function clearPrint() {
  $('printArea').replaceChildren(); printing = false; $('print').disabled = false;
}
window.addEventListener('afterprint', clearPrint);
async function printDocument() {
  if (!doc || printing) return;
  const current = doc;
  printing = true; $('print').disabled = true;
  notify('Preparing pages for printing…');
  try {
    $('printArea').replaceChildren();
    for (let n=1;n<=current.numPages;n++) {
      if (current !== doc) throw Error('Document changed');
      const p = await current.getPage(n);
      const base = p.getViewport({scale:1, rotation:(p.rotate + rotation)%360});
      const factor = Math.min(2, Math.sqrt(8000000/(base.width*base.height)));
      const viewport = p.getViewport({scale:factor, rotation:base.rotation});
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
      await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
      const image = new Image(); image.src = canvas.toDataURL('image/png');
      await image.decode();
      canvas.width = canvas.height = 0;
      const holder = document.createElement('div'); holder.className='print-page';
      holder.append(image); $('printArea').append(holder);
    }
    $('message').hidden = true;
    window.print();
    // Browsers that return from print immediately signal completion with afterprint.
  } catch {
    clearPrint(); notify('Unable to prepare this PDF for printing.');
  }
}
$('print').onclick = printDocument;
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && doc) {
    e.preventDefault(); printDocument();
  }
});
