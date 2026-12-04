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
  // No default location: each reader sets the path or URL of their own copy of the syllabus in Progress & settings.
  function pdfUrl(bookPage) { const p = RT.store.setting('pdf'); return p ? p + '#page=' + (bookPage + PDF_OFFSET) : null; }
  function pageLink(bookPage, label) {
    const url = pdfUrl(bookPage), text = label || ('syllabus p.' + bookPage);
    if (!url) return el('a', { class: 'pill', href: '#/settings', title: `Syllabus page ${bookPage}. Set the location of your syllabus PDF in Progress & settings to open it here.` }, text);
    return el('a', { class: 'pill', href: url, target: '_blank', rel: 'noopener', title: 'Open the syllabus PDF at this page' }, text);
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

  RT.ui = { el, html, math, tex, pdfUrl, pageLink, taskColor, seg, slider, shuffle };
})();
