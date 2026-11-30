/* PREVIEW only: reads course material on the student's own device. In 'api' mode the file goes to your backend. */
(() => {
if (window.CONFIG.mode !== 'local') return;
const MAX = 10 * 1024 * 1024, LIMIT = 200000;
const oops = m => { const e = new Error(m); e.friendly = true; return e; };
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(oops('The PDF reader could not be loaded. Paste the text instead.')); document.head.append(s); });

async function pdf(buf) {
  if (!window.pdfjsLib) await script('vendor/pdf.min.js');
  if (!window.pdfjsWorker) await script('vendor/pdf.worker.min.js');
  /* isEvalSupported:false stops a crafted PDF from running code */
  const doc = await window.pdfjsLib.getDocument({ data:new Uint8Array(buf), isEvalSupported:false, disableFontFace:true }).promise;
  let out = '';
  for (let n = 1; n <= Math.min(doc.numPages, 150) && out.length < LIMIT; n++) {
    const items = (await (await doc.getPage(n)).getTextContent()).items;
    out += items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n';
  }
  return out;
}

/* Word and PowerPoint files are zip archives of XML */
async function unzip(buf, wanted) {
  const v = new DataView(buf), bytes = new Uint8Array(buf);
  let end = buf.byteLength - 22; while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw oops('That file appears to be damaged.');
  const files = []; let p = v.getUint32(end + 16, true), total = 0;
  for (let i = 0, n = v.getUint16(end + 10, true); i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), len = v.getUint16(p + 28, true), skip = v.getUint16(p + 30, true) + v.getUint16(p + 32, true), at = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + len)); p += 46 + len + skip;
    if (!wanted.test(name)) continue;
    const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), data = bytes.subarray(start, start + size);
    const stream = method === 8 ? new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')) : new Blob([data]).stream();
    const reader = stream.getReader(), parts = [];
    for (;;) { const { done, value } = await reader.read(); if (done) break; total += value.length; if (total > 30 * 1024 * 1024) throw oops('That file is too large to read here.'); parts.push(value); }
    files.push({ name, text:await new Blob(parts).text() });
  }
  return files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric:true }));
}
function xmlText(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return [...doc.getElementsByTagName('*')].filter(e => e.localName === 'p').map(p => [...p.getElementsByTagName('*')].filter(e => e.localName === 't').map(e => e.textContent).join('')).join('\n');
}

window.READER = {
  async read(file) {
    if (file.size > MAX) throw oops('Choose a file smaller than 10 MB.');
    const ext = file.name.toLowerCase().split('.').pop();
    if (['txt','md','csv'].includes(ext)) return (await file.text()).slice(0, LIMIT);
    if (!['pdf','docx','pptx'].includes(ext)) throw oops('Use a PDF, Word (.docx), PowerPoint (.pptx) or text file. Photos and older .doc or .ppt files cannot be read here.');
    try {
      const buf = await file.arrayBuffer();
      const text = ext === 'pdf' ? await pdf(buf) : (await unzip(buf, ext === 'docx' ? /^word\/document\.xml$/ : /^ppt\/slides\/slide\d+\.xml$/)).map(f => xmlText(f.text)).join('\n');
      if (!text.trim()) throw oops('No readable text was found. Scanned pages cannot be read here, so type what the course covers.');
      return text.slice(0, LIMIT);
    } catch (e) { throw e.friendly ? e : oops('That file could not be read. Try another file or describe the course.'); }
  }
};
})();
