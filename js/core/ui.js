/* DOM helpers, math rendering, syllabus links. */
(function () {
  'use strict';
  window.RT = window.RT || {};

  /** el('div', {class:'x', onclick: fn}, child1, 'text', ...) */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'html') n.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') {
        for (const [p, val] of Object.entries(v)) {
          if (p.startsWith('--')) n.style.setProperty(p, val); else n.style[p] = val;
        }
      }
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return n;
  }
  function html(str) { const d = el('div'); d.innerHTML = str; return d; }

  function math(node) {
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(node, {
          delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
          throwOnError: false, ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'input'],
        });
      } catch (e) { /* show raw TeX */ }
    }
    return node;
  }
  /** Inline TeX → HTML string (for SVG-free spots like table cells built in JS). */
  function tex(s, display) {
    if (window.katex) { try { return window.katex.renderToString(s, { throwOnError: false, displayMode: !!display }); } catch (e) { } }
    return s;
  }

  const PDF_OFFSET = 12; // PDF page = book page + 12
  /* Syllabus PDF. Two ways to locate the reader's own copy (nothing is uploaded anywhere):
   *  1. a PDF file chosen once in Progress & settings, kept in this browser's IndexedDB (works on the hosted site);
   *  2. a typed path or URL. Browsers refuse to open file:/// links from an http(s) page, so a local path
   *     only works when index.html itself is opened from disk. */
  const runsFromDisk = location.protocol === 'file:';
  /** Fix common typos: "file///C:/…", "C:\…\x.pdf", missing slashes. */
  function normalizePdfPath(p) {
    p = (p || '').trim().replace(/^["']|["']$/g, '');
    if (!p) return '';
    if (/^[a-zA-Z]:[\\/]/.test(p)) p = 'file:///' + p;           // bare Windows path
    p = p.replace(/^file(:\/*|\/+)/i, 'file:///'); // file:/, file//, file///, file:////
    if (/^file:/i.test(p)) p = p.replace(/\\/g, '/');
    return p;
  }
  const pdfDB = {
    open() { return new Promise((res, rej) => { const r = indexedDB.open('rtos-course-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    async get() { const db = await this.open(); return new Promise(res => { const q = db.transaction('files').objectStore('files').get('syllabus'); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); },
    async put(v) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('files', 'readwrite'); v ? t.objectStore('files').put(v, 'syllabus') : t.objectStore('files').delete('syllabus'); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
  };
  let pdfFile = null, pdfBlobUrl = null; // {name, size} and an object URL of the stored PDF
  function setPdfFile(rec) {
    if (pdfBlobUrl) URL.revokeObjectURL(pdfBlobUrl);
    pdfFile = rec ? { name: rec.name, size: rec.blob.size } : null;
    pdfBlobUrl = rec ? URL.createObjectURL(rec.blob) : null;
  }
  const pdfReady = (window.indexedDB ? pdfDB.get().then(setPdfFile).catch(() => { }) : Promise.resolve());
  const pdf = {
    ready: pdfReady,
    file: () => pdfFile,
    async choose(file) { const rec = { name: file.name, blob: file }; await pdfDB.put(rec); setPdfFile(rec); },
    async forget() { await pdfDB.put(null); setPdfFile(null); },
    path: () => normalizePdfPath(RT.store.setting('pdf')),
    /** A typed path that cannot work here (file:/// from a web page). */
    pathBlocked() { const p = this.path(); return !!p && /^file:/i.test(p) && !runsFromDisk; },
    runsFromDisk,
    normalize: normalizePdfPath,
  };
  function pdfUrl(bookPage) {
    const frag = '#page=' + (bookPage + PDF_OFFSET);
    if (pdfBlobUrl) return pdfBlobUrl + frag;
    const p = pdf.path();
    if (p && !pdf.pathBlocked()) return p + frag;
    return null;
  }
  function pageLink(bookPage, label) {
    const text = label || ('syllabus p.' + bookPage);
    const a = el('a', { class: 'pill', href: '#/settings', title: `Syllabus page ${bookPage}` }, text);
    // the target is decided at click time, so links rendered before the stored PDF finished loading still work
    a.addEventListener('mouseenter', () => { a.title = pdfUrl(bookPage) ? `Open the syllabus at page ${bookPage}` : `Syllabus page ${bookPage}. Choose your copy of the syllabus PDF in Progress & settings to open it here.`; });
    a.addEventListener('click', e => {
      const url = pdfUrl(bookPage);
      if (!url) return; // follows href → settings
      e.preventDefault();
      window.open(url, '_blank', 'noopener');
    });
    return a;
  }

  const TASK_COLORS = ['--t1', '--t2', '--t3', '--t4', '--t5', '--t6'];
  function taskColor(i) { return `var(${TASK_COLORS[i % TASK_COLORS.length]})`; }

  /** Segmented control: seg(['RM','EDF'], 'RM', v => ...) */
  function seg(options, value, onChange) {
    const wrap = el('span', { class: 'seg' });
    const btns = options.map(o => {
      const [val, label] = Array.isArray(o) ? o : [o, o];
      const b = el('button', { type: 'button', class: val === value ? 'on' : '' }, label);
      b.addEventListener('click', () => { btns.forEach(x => x.classList.remove('on')); b.classList.add('on'); onChange(val); });
      return b;
    });
    wrap.append(...btns);
    return wrap;
  }
  function slider(label, min, max, value, onInput, step) {
    const out = el('b', null, String(value));
    const inp = el('input', { type: 'range', min, max, value, step: step || 1 });
    inp.addEventListener('input', () => { out.textContent = inp.value; onInput(+inp.value); });
    return el('label', null, label, inp, out);
  }
  function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

  RT.ui = { el, html, math, tex, pdfUrl, pageLink, pdf, taskColor, seg, slider, shuffle };
})();
