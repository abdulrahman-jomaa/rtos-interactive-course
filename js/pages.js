/* Extra pages: Reference (appendices, glossary, symbols, term index) and Mastery (mixed exam + weak-topic dashboard). */
(function () {
  'use strict';
  const { el, math, pageLink } = RT.ui;
  const flat = () => RT.course.flatMap(p => p.chapters.map(c => Object.assign({ part: p.part }, c)));
  const avail = () => flat().filter(c => !!RT.chapters[c.id]);
  const strip = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };

  /* ---------- term index built from the chapters ---------- */
  function termIndex() {
    const out = [];
    avail().forEach(c => {
      const ch = RT.chapters[c.id];
      ch.sections.forEach(s => s.blocks.forEach(b => {
        const d = b.def || b.thm || b.key;
        if (d && d.label) out.push({ term: d.label, kind: b.def ? 'definition' : b.thm ? 'theorem' : 'key point', ch: c.id, sec: s.id, body: d.body, page: d.page });
      }));
      ch.cards.forEach(k => out.push({ term: k.front, kind: 'flashcard', ch: c.id, sec: null, body: k.back }));
    });
    return out;
  }

  const GLOSSARY = [
    ['CPS', 'Cyber-Physical System', 2], ['CPU', 'Central Processing Unit', 2], ['DAL', 'Design Assurance Level', 2], ['DM', 'Deadline Monotonic', 3],
    ['DP', 'Dynamic Priority', 5], ['EDF', 'Earliest Deadline First', 4], ['FFDU', 'First Fit Decreasing Utilisation', 7], ['FIFO', 'First In First Out', 13],
    ['FJP', 'Fixed Job Priority', 4], ['FTP', 'Fixed Task Priority', 3], ['GPOS', 'General Purpose Operating System', 2], ['LLF', 'Least Laxity First', 5],
    ['PFAIR', 'Proportionate fairness (Pfair)', 8], ['QoS', 'Quality of Service', 2], ['RM', 'Rate Monotonic', 3], ['RTOS', 'Real-Time Operating System', 2],
    ['WCET', 'Worst-Case Execution Time', 2], ['WLoG', 'Without Loss of Generality', 3],
  ];
  const SYMBOLS = [
    [R('|x|'), 'absolute value of x'], [R('[i,j)'), 'half-open interval $\\{k \\mid i\\le k\\lt j\\}$'], [R('\\lceil x\\rceil'), 'ceiling: least integer ≥ x'], [R('\\lfloor x\\rfloor'), 'floor: greatest integer ≤ x'],
    [R('\\mathrm{lcm}(j,k)'), 'least common multiple'], [R('i \\bmod j'), 'remainder of the division of i by j'], [R('\\log_b x'), 'the $y$ with $x=b^y$ ($x>0$, $b>0$, $b\\ne1$)'], [R('\\ln x'), '$\\log_e x$'],
    [R('k!'), '$1\\times2\\times\\dots\\times k$'], [R('\\mathbb N'), 'natural numbers 0, 1, 2, …'], [R('O(f(x))'), 'big-O of f'], [R('P'), 'hyperperiod: lcm of all task periods'],
    [R('x^+'), '$\\max(x,0)$'], [R('B\\setminus A'), 'set difference: elements of B not in A'], [R('\\overset{\\text{def}}{=}'), 'equal by definition'], [R('\\square'), 'end of proof (Q.E.D.)'],
    [R('\\tau_i=(O_i,C_i,D_i,T_i)'), 'task: offset, WCET, relative deadline, period'], [R('U(\\tau)=\\sum C_i/T_i'), 'utilisation of the system'], [R('\\pi_j'), 'processor j'], [R('\\ll'), 'Bakery order: (ticket, index) lexicographic'],
  ];
  function R(s) { return s; }

  function reference(main) {
    main.innerHTML = '';
    main.append(el('div', { class: 'card' }, el('div', { class: 'eyebrow' }, 'Reference'), el('h1', null, 'Glossary, symbols, index and appendices'),
      el('p', { class: 'muted' }, 'Everything you may need to look up while studying, with links back into the chapters.'),
      el('div', { class: 'toc-mini' }, ...['index', 'glossary', 'symbols', 'appA', 'appB'].map((id, k) => el('a', { href: '#sec-ref-' + id }, ['Term index (search)', 'Glossary of acronyms', 'List of symbols', 'Appendix A: EDF optimality in dense time', 'Appendix B: bubble sort'][k])))));
    // index
    const idx = termIndex();
    const q = el('input', { type: 'search', placeholder: 'Search a term: e.g. laxity, bitonic, semaphore, Theorem 52…', style: { width: '100%', padding: '8px', border: '1px solid var(--border)', borderRadius: '8px', background: 'var(--surface)', color: 'var(--text)' } });
    const list = el('div');
    const card = el('section', { class: 'card', id: 'sec-ref-index' }, el('h2', null, 'Term index'), q, list);
    main.append(card);
    function show() {
      const t = q.value.trim().toLowerCase();
      const hits = idx.filter(x => !t || (x.term + ' ' + strip(x.body)).toLowerCase().includes(t)).slice(0, t ? 60 : 0);
      list.innerHTML = '';
      if (!t) { list.append(el('p', { class: 'muted' }, `${idx.length} entries (definitions, theorems, key points and flashcards of all chapters). Type to search.`)); return; }
      if (!hits.length) list.append(el('p', { class: 'muted' }, 'No match.'));
      hits.forEach(x => {
        const href = '#/ch/' + x.ch + (x.sec ? '#sec-' + x.sec.replace(/\./g, '-') : '');
        list.append(el('div', { class: 'ref-hit' }, el('div', null, el('a', { href }, x.term), ' ', el('span', { class: 'pill' }, `Ch. ${x.ch} · ${x.kind}`), x.page ? ' ' : null, x.page ? pageLink(x.page, 'p.' + x.page) : null), el('div', { class: 'muted', html: x.body })));
      });
      math(list);
    }
    q.addEventListener('input', show); show();
    // glossary
    const g = el('table', { class: 'table' }, el('tr', null, el('th', null, 'Acronym'), el('th', null, 'Meaning'), el('th', null, 'Main chapter')));
    GLOSSARY.forEach(([a, m, ch]) => g.append(el('tr', null, el('td', null, el('b', null, a)), el('td', null, m), el('td', null, RT.chapters[ch] ? el('a', { href: '#/ch/' + ch }, 'Chapter ' + ch) : 'Chapter ' + ch))));
    main.append(el('section', { class: 'card', id: 'sec-ref-glossary' }, el('h2', null, 'Glossary of acronyms'), pageLink(139, 'syllabus p.139'), g));
    // symbols
    const s = el('table', { class: 'table' }, el('tr', null, el('th', null, 'Symbol'), el('th', null, 'Meaning')));
    SYMBOLS.forEach(([a, m]) => s.append(el('tr', null, el('td', { html: '$' + a + '$' }), el('td', { html: m }))));
    main.append(el('section', { class: 'card', id: 'sec-ref-symbols' }, el('h2', null, 'List of symbols'), pageLink(141, 'syllabus p.141'),
      el('p', { class: 'muted' }, 'Convention of the syllabus: i, j, k, t are integers; x, y, b reals; g, h booleans.'), s));
    // appendix A
    main.append(el('section', { class: 'card', id: 'sec-ref-appA' }, el('h2', null, 'Appendix A — EDF optimality in dense time'), pageLink(133, 'syllabus p.133'),
      el('div', { class: 'blk', html: `<p>This optional proof of Theorem 52 (EDF is optimal for preemptive uniprocessor scheduling) works with <b>dense</b> time instead of discrete slots. It is the version needed to justify the sufficient condition $U(\\tau)\\le1$ of Theorem 53. See <a href="#/ch/4">Chapter 4</a> for the discrete version.</p>` }),
      RT.lesson.block({ proof: { label: 'Exchange argument with infinitesimal slices', steps: [
        'Let $J$ be a job set with a feasible schedule $S$, and let EDF$J$ be the EDF schedule of $J$. Let $\\Delta>0$ be an infinitesimal duration, and let $[t_0,t_0+\\Delta)$ be the <b>first</b> interval where $S$ and EDF$J$ differ.',
        'In that interval $S$ runs a job $j_1=(a_1,e_1,d_1)$ while EDF$J$ runs $j_2=(a_2,e_2,d_2)$. By definition of EDF, $j_2$ has the earliest deadline among the ready jobs: $d_2\\le d_1$.',
        'Since $S$ is feasible, it executes all of $j_2$ in $[a_2,d_2)$, possibly in pieces. In particular it runs $j_2$ for (at least) a duration $\\Delta$ somewhere after $t_0$ and before $d_2\\le d_1$.',
        'Swap the two pieces: run $j_2$ in $[t_0,t_0+\\Delta)$ and $j_1$ in the slot that $j_2$ occupied. $j_2$ only moves earlier (it is ready at $t_0$). $j_1$ moves later, but still before $d_2\\le d_1$: no deadline is missed. The new schedule $S^1$ is feasible and coincides with EDF$J$ on $[0,t_0+\\Delta)$.',
        'Repeating the argument (induction on $t$) transforms $S$ into $S^\\infty=$ EDF$J$ without ever missing a deadline. Hence EDF schedules every feasible job set: it is optimal.',
      ] } })));
    // appendix B
    main.append(el('section', { class: 'card', id: 'sec-ref-appB' }, el('h2', null, 'Appendix B — Bubble sort'), pageLink(135, 'syllabus p.135'),
      el('div', { class: 'blk', html: `<p>The syllabus lists the classic bubble sort as an additional (sequential) algorithm, a reference point for the parallel sorts of <a href="#/ch/9">Chapter 9</a>. In pseudo-code:</p>
<pre class="mono" style="margin:6px 0">for step from 0 to size − 2
    for i from 0 to size − step − 2
        if a[i] > a[i + 1]            (use &lt; for descending order)
            exchange a[i] and a[i + 1]</pre>
<p>After pass <i>step</i>, the largest <i>step</i> + 1 elements are in their final places. It performs $\\frac{n(n-1)}{2}=O(n^2)$ comparisons. Each comparison is a compare-and-swap of two neighbours, the operation that the bitonic network performs $n/2$ times in parallel at each step.</p>` })));
    math(main);
  }

  /* ---------- mastery: mixed exam + weak-topic dashboard ---------- */
  function wrongCounts() {
    const st = RT.store.get().quizzes, cnt = {};
    for (const k in st) for (const id in (st[k].wrong || {})) { const m = id.match(/^q(\d+)-/); if (m) cnt[+m[1]] = (cnt[+m[1]] || 0) + st[k].wrong[id]; }
    return cnt;
  }
  function exam(main) {
    main.innerHTML = '';
    const chs = avail();
    main.append(el('div', { class: 'card' }, el('div', { class: 'eyebrow' }, 'Mastery mode'), el('h1', null, 'Mixed exam & weak topics'),
      el('p', { class: 'muted' }, 'Draw questions from the quizzes of several chapters, as in an exam where topics are mixed. Questions you got wrong before are drawn first when “weak topics first” is on.')));
    // dashboard
    const wrong = wrongCounts();
    const rows = chs.map(c => {
      const q = RT.store.quiz('ch' + c.id), ch = RT.chapters[c.id];
      const cards = ch.cards.map(k => RT.store.card(k.id)).filter(Boolean);
      const lapsed = cards.filter(k => k.box === 0).length;
      const prog = RT.lesson.chapterProgress(ch);
      const best = q ? q.best : null;
      const score = (best == null ? 0.5 : 1 - best) + 0.1 * (wrong[c.id] || 0) + 0.15 * lapsed + (1 - prog) * 0.3;
      return { c, best, prog, wrong: wrong[c.id] || 0, lapsed, seen: cards.length, score };
    });
    const weak = rows.slice().sort((a, b) => b.score - a.score);
    const t = el('table', { class: 'table' }, el('tr', null, el('th', null, 'Chapter'), el('th', null, 'Progress'), el('th', null, 'Best quiz'), el('th', null, 'Wrong answers'), el('th', null, 'Cards to relearn')));
    weak.forEach((r, k) => t.append(el('tr', { class: k < 3 && (r.best == null || r.best < 0.8 || r.wrong || r.lapsed) ? 'sel' : '' }, el('td', null, el('a', { href: '#/ch/' + r.c.id }, `${r.c.id}. ${r.c.title}`)), el('td', null, Math.round(r.prog * 100) + '%'),
      el('td', null, r.best == null ? 'not taken' : Math.round(r.best * 100) + '%'), el('td', null, r.wrong), el('td', null, `${r.lapsed} / ${r.seen} seen`))));
    main.append(el('section', { class: 'card' }, el('h2', null, 'Weak-topic dashboard'), el('p', { class: 'muted' }, 'Sorted from weakest to strongest (quiz score, recorded mistakes, forgotten flashcards and unfinished sections). The highlighted rows are your suggested next topics.'), el('div', { class: 'scroll-x' }, t)));
    // exam generator
    const sel = new Set(chs.map(c => c.id));
    const boxes = chs.map(c => { const i = el('input', { type: 'checkbox', checked: true }); i.addEventListener('change', () => { if (i.checked) sel.add(c.id); else sel.delete(c.id); }); return el('label', { class: 'pill', style: { cursor: 'pointer' } }, i, ' ' + c.id); });
    let N = 15, weakFirst = true;
    const nSel = el('select', null, ...[10, 15, 20, 30].map(k => el('option', { value: k, selected: k === N }, k)));
    nSel.addEventListener('change', () => { N = +nSel.value; });
    const wf = el('input', { type: 'checkbox', checked: true }); wf.addEventListener('change', () => { weakFirst = wf.checked; });
    const go = el('button', { class: 'btn', type: 'button' }, 'Generate exam');
    const body = el('div');
    const st = RT.store.quiz('exam');
    main.append(el('section', { class: 'card' }, el('h2', null, 'Exam generator'), st ? el('p', { class: 'muted' }, `Best exam so far: ${Math.round(st.best * 100)}% (${st.attempts} attempt${st.attempts > 1 ? 's' : ''}).`) : null,
      el('div', { class: 'controls' }, el('span', null, 'Chapters '), ...boxes), el('div', { class: 'controls' }, el('label', null, 'Questions ', nSel), el('label', null, wf, ' weak topics first')), el('div', { class: 'btn-row' }, go), body));
    go.addEventListener('click', () => {
      const pool = chs.filter(c => sel.has(c.id)).flatMap(c => RT.chapters[c.id].quiz);
      if (!pool.length) { body.innerHTML = '<p class="muted">Select at least one chapter.</p>'; return; }
      const qs = RT.store.get().quizzes, missed = {};
      for (const k in qs) for (const id in (qs[k].wrong || {})) missed[id] = (missed[id] || 0) + qs[k].wrong[id];
      let pick = RT.ui.shuffle(pool);
      if (weakFirst) pick.sort((a, b) => (missed[b.id] || 0) - (missed[a.id] || 0));
      // spread over chapters: round-robin on the (possibly weak-first) order
      const byCh = {}; pick.forEach(q => { const c = q.id.split('-')[0]; (byCh[c] = byCh[c] || []).push(q); });
      const out = []; const keys = RT.ui.shuffle(Object.keys(byCh));
      if (weakFirst) pick.filter(q => missed[q.id]).slice(0, Math.ceil(N / 2)).forEach(q => { out.push(q); byCh[q.id.split('-')[0]].splice(byCh[q.id.split('-')[0]].indexOf(q), 1); });
      while (out.length < N && keys.some(k => byCh[k].length)) keys.forEach(k => { if (out.length < N && byCh[k].length) out.push(byCh[k].shift()); });
      RT.quiz.renderQuiz(body, RT.ui.shuffle(out), 'exam');
      math(body);
    });
  }

  RT.pages = { reference, exam };
})();
