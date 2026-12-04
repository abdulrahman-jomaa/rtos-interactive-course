/* Chapter 9 widgets: speed-up, Amdahl, rank sort, bitonic sequences and the bitonic sorting network. */
(function () {
  'use strict';
  const { el, seg, slider, tex, math } = RT.ui;
  const W = RT.widgets = RT.widgets || {};
  const { sv, st } = RT.wkit;
  const P = () => RT.par;
  const parseNums = s => s.split(/[\s,;]+/).filter(Boolean).map(Number).filter(x => Number.isFinite(x));
  const fmt = (x, d) => (Number.isFinite(x) ? (+x.toFixed(d == null ? 2 : d)).toString() : '∞');

  /* ---------- Amdahl's law ---------- */
  W['amdahl'] = function (c) {
    let f = 0.05, n = 16, nmax = 64;
    const stats = el('div', { class: 'stats' }), out = el('div');
    const ctl = el('div', { class: 'controls' },
      slider('Sequential fraction f (%) ', 0, 50, 5, v => { f = v / 100; run(); }, 0.5),
      slider('Processors n ', 1, 1024, 16, v => { n = v; run(); }),
      el('label', null, 'Plot n up to ', seg(['16', '64', '256', '1024'], '64', v => { nmax = +v; run(); })));
    c.append(ctl, stats, out);
    function run() {
      const A = P().amdahl;
      const xs = []; for (let k = 1; k <= nmax; k += Math.max(1, Math.floor(nmax / 128))) xs.push(k); xs.push(nmax);
      const refs = [0.01, 0.1, 0.25].filter(r => Math.abs(r - f) > 1e-9).map(r => ({ pts: xs.map(x => [x, A(x, r)]), color: 'var(--muted)', width: 1, dash: '4 4' }));
      const main = { pts: xs.map(x => [x, A(x, f)]), color: 'var(--accent)', width: 3 };
      const lim = P().amdahlLimit(f);
      const ymax = Math.min(nmax, Math.max(A(nmax, f), A(nmax, 0.01)) * 1.1);
      const series = [...refs, main];
      if (Number.isFinite(lim) && lim <= ymax) series.push({ pts: [[1, lim], [nmax, lim]], color: 'var(--bad)', width: 1.5, dash: '6 3' });
      out.innerHTML = '';
      RT.plot(out, series, { xmin: 1, xmax: nmax, ymin: 0, ymax, xlabel: 'n (processors)', h: 240, marks: n <= nmax ? [{ x: n, y: A(n, f), label: 'S(' + n + ') = ' + fmt(A(n, f)) }] : [] });
      out.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Thick line: your f. Dashed grey: f = 1%, 10%, 25% for comparison. Red dashed line: the limit 1/f.'));
      const s = A(n, f), n90 = f > 0 ? Math.ceil(9 * (1 - f) / f) : Infinity;
      stats.innerHTML = '';
      stats.append(st(fmt(s), `speed-up S(${n})`), st(fmt(100 * s / n, 1) + '%', 'efficiency S(n)/n'), st(fmt(lim, 1), 'limit 1/f (n → ∞)'), st(Number.isFinite(n90) ? n90 : '∞', 'n needed to reach 90% of the limit'));
    }
    run();
  };

  /* ---------- speed-up / cost calculator ---------- */
  W['speedup-calc'] = function (c) {
    let ts = 120, tp = 20, n = 8;
    const mk = (label, v, cb) => { const i = el('input', { type: 'number', min: 0.01, step: 'any', value: v, style: { width: '80px' } }); i.addEventListener('input', () => { if (+i.value > 0) { cb(+i.value); run(); } }); return el('label', null, label, i); };
    const stats = el('div', { class: 'stats' }), note = el('div', { class: 'info-panel' });
    c.append(el('div', { class: 'controls' }, mk('t_s (best sequential) ', ts, v => ts = v), mk('t_p(n) (parallel) ', tp, v => tp = v), mk('n (processors) ', n, v => n = Math.max(1, Math.round(v)))), stats, note);
    function run() {
      const S = ts / tp, cost = n * tp, E = S / n;
      stats.innerHTML = '';
      stats.append(st(fmt(S), 'speed-up S(n) = t_s / t_p(n)'), st(fmt(100 * E, 1) + '%', 'efficiency S(n)/n'), st(fmt(cost), 'cost n · t_p(n)'), st(fmt(cost - ts), 'overhead n·t_p − t_s'));
      let msg;
      if (S > n + 1e-9) msg = `<b style="color:var(--bad)">Impossible in this model.</b> S(n) = ${fmt(S)} &gt; n = ${n}. One processor can simulate the n processors step by step in time n · t_p(n) = ${fmt(cost)} &lt; t_s = ${fmt(ts)}. That would be a faster sequential algorithm, which contradicts the definition of t_s.`;
      else if (Math.abs(S - n) < 1e-9) msg = `<b style="color:var(--ok)">Linear (ideal) speed-up.</b> The cost equals t_s: no time is wasted (no idle processors, no extra computation, no communication).`;
      else msg = `The parallel version wastes ${fmt(cost - ts)} time units in total (cost − t_s). Possible causes (§9.2): idle processors, extra computation, communication and synchronisation delays.`;
      note.innerHTML = msg;
    }
    run();
  };

  /* ---------- rank sort ---------- */
  W['rank-sort'] = function (c, o) {
    let a = (o.values || [7, 3, 9, 1, 6, 2, 8, 5]).slice(), step = 0, mode = 'parallel';
    const inp = el('input', { type: 'text', value: a.join(' '), style: { width: '220px' } });
    inp.addEventListener('change', () => { const v = parseNums(inp.value).slice(0, 12); if (v.length >= 2) { a = v; step = 0; run(); } });
    const rnd = el('button', { class: 'btn ghost small', type: 'button' }, 'Random');
    rnd.addEventListener('click', () => { a = Array.from({ length: 8 }, () => 1 + Math.floor(Math.random() * 30)); inp.value = a.join(' '); step = 0; run(); });
    const prev = el('button', { class: 'btn ghost small', type: 'button' }, '◀ step'), next = el('button', { class: 'btn small', type: 'button' }, 'step ▶'), all = el('button', { class: 'btn ghost small', type: 'button' }, 'finish');
    prev.addEventListener('click', () => { step = Math.max(0, step - 1); run(); });
    next.addEventListener('click', () => { step = Math.min(maxStep(), step + 1); run(); });
    all.addEventListener('click', () => { step = maxStep(); run(); });
    const view = el('div'), stats = el('div', { class: 'stats' }), info = el('div', { class: 'info-panel' });
    c.append(el('div', { class: 'controls' }, el('label', null, 'Values ', inp), rnd, el('label', null, 'Execution ', seg([['parallel', 'parallel (n processors)'], ['sequential', 'sequential']], mode, v => { mode = v; step = 0; run(); }))),
      el('div', { class: 'btn-row' }, prev, next, all), stats, view, info);
    const maxStep = () => (mode === 'parallel' ? a.length : a.length * a.length);
    function run() {
      const n = a.length, trace = P().rankTrace(a);
      // counts after `step` time steps
      let cnt = new Array(n).fill(0), hl = [], cmp = null;
      if (mode === 'parallel') {
        if (step > 0) { cnt = trace[step - 1].cnt; hl = trace[step - 1].inc; cmp = { j: step - 1 }; }
      } else {
        for (let s = 0; s < step; s++) { const i = Math.floor(s / n), j = s % n; if (a[j] < a[i] || (a[j] === a[i] && j < i)) { cnt[i]++; if (s === step - 1) hl = [i]; } if (s === step - 1) cmp = { i, j }; }
      }
      const done = step === maxStep();
      const box = (v, cls, sub) => el('div', { class: 'rk-cell ' + (cls || '') }, el('b', null, String(v)), sub != null ? el('span', null, sub) : null);
      const row1 = el('div', { class: 'rk-row' }, el('span', { class: 'rk-lab' }, 'a'), ...a.map((v, i) => box(v, (cmp && (cmp.j === i ? 'pivot' : (mode === 'sequential' && cmp.i === i ? 'proc' : ''))), 'P' + (i + 1))));
      const row2 = el('div', { class: 'rk-row' }, el('span', { class: 'rk-lab' }, 'count'), ...cnt.map((v, i) => box(v, hl.includes(i) ? 'inc' : '')));
      const b = new Array(n).fill('');
      if (done) a.forEach((v, i) => { b[cnt[i]] = v; });
      const row3 = el('div', { class: 'rk-row' }, el('span', { class: 'rk-lab' }, 'b'), ...b.map(v => box(v === '' ? '·' : v, done ? 'out' : 'muted')));
      view.innerHTML = '';
      view.append(el('div', { class: 'scroll-x' }, row1, row2, row3));
      stats.innerHTML = '';
      const unit = mode === 'parallel' ? 'parallel steps' : 'comparisons';
      stats.append(st(`${step} / ${maxStep()}`, unit), st(mode === 'parallel' ? n : 1, 'processors used'), st(mode === 'parallel' ? `${n}·${n} = ${n * n}` : n * n, 'total work (cost)'));
      info.innerHTML = !step ? 'Each element’s final position is the number of elements smaller than it (its <b>rank</b>). Press “step”.'
        : done ? `All counts known: element a[i] goes to position b[count<sub>i</sub>]. ${mode === 'parallel' ? `With n = ${n} processors this took ${n} time steps instead of ${n * n}: speed-up ${n}, but the cost n·n = ${n * n} is still O(n²), far above the O(n log n) of a good sequential sort.` : ''}`
          : mode === 'parallel' ? `Step ${step}: <b>every</b> processor P<sub>i</sub> compares its own a[i] with a[${step}] = ${a[step - 1]} at the same time (the outer loop of Algorithm 3 runs in parallel). Highlighted counts were incremented.`
            : `Comparison ${step}: a[${cmp.i + 1}] = ${a[cmp.i]} against a[${cmp.j + 1}] = ${a[cmp.j]}.`;
      prev.disabled = step === 0; next.disabled = all.disabled = done;
    }
    run();
  };

  /* ---------- bar chart helper ---------- */
  function bars(vals, o) {
    o = o || {};
    const w = Math.max(16, Math.min(34, 300 / vals.length)), h = 90, max = Math.max(1, ...vals), W2 = vals.length * (w + 4);
    const svg = sv('svg', { viewBox: `0 0 ${W2} ${h + 18}`, width: W2, height: h + 18, style: 'max-width:100%' });
    vals.forEach((v, i) => {
      const bh = Math.max(2, (v / max) * h);
      svg.append(sv('rect', { x: i * (w + 4), y: h - bh, width: w, height: bh, rx: 3, fill: (o.colors && o.colors[i]) || o.color || 'var(--accent)' }));
      svg.append(sv('text', { x: i * (w + 4) + w / 2, y: h + 14, 'text-anchor': 'middle', 'font-size': 11, fill: 'currentColor' }, String(v)));
    });
    return svg;
  }

  /* ---------- bitonic sequence checker + Lemma 100 ---------- */
  W['bitonic-check'] = function (c) {
    let a = [3, 5, 8, 9, 7, 4, 2, 1];
    const inp = el('input', { type: 'text', value: a.join(' '), style: { width: '240px' } });
    inp.addEventListener('change', () => { const v = parseNums(inp.value).slice(0, 16); if (v.length) { a = v; run(); } });
    const btn = (label, fn) => { const b = el('button', { class: 'btn ghost small', type: 'button' }, label); b.addEventListener('click', () => { a = fn(); inp.value = a.join(' '); run(); }); return b; };
    const randBitonic = () => { const n = 8, v = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 20)).sort((x, y) => x - y); const k = 1 + Math.floor(Math.random() * (n - 1)); const up = v.filter((_, i) => i % 2 === 0), down = v.filter((_, i) => i % 2 === 1).reverse(); const s = up.concat(down); const r = Math.floor(Math.random() * n); return s.slice(r).concat(s.slice(0, r)); };
    const out = el('div');
    c.append(el('div', { class: 'controls' }, el('label', null, 'Sequence ', inp), btn('Syllabus example', () => [3, 5, 8, 9, 7, 4, 2, 1]), btn('Random bitonic', randBitonic), btn('Random', () => Array.from({ length: 8 }, () => 1 + Math.floor(Math.random() * 20)))), out);
    function run() {
      const ok = P().isBitonic(a);
      out.innerHTML = '';
      out.append(bars(a, { color: ok ? 'var(--accent)' : 'var(--muted)' }));
      out.append(el('p', { html: ok ? '<b style="color:var(--ok)">Bitonic.</b> Read cyclically, the sequence goes up once and down once (or is a cyclic shift of such a sequence).' : '<b style="color:var(--bad)">Not bitonic.</b> Read cyclically, the sequence changes direction more than twice.' }));
      if (!ok) return;
      if (!P().isPow2(a.length) || a.length < 2) { out.append(el('p', { class: 'muted' }, 'Use a length that is a power of 2 to see Lemma 100.')); return; }
      const { d, e } = P().bitonicSplit(a);
      const k = a.length / 2;
      const md = Math.max(...d), me = Math.min(...e);
      out.append(el('h4', null, `Lemma 100 with k = ${k}: compare a_i with a_{i+k}`),
        el('div', { class: 'grid2' },
          el('div', null, el('div', { class: 'muted' }, 'd_i = min(a_i, a_{i+k})'), bars(d, { color: 'var(--t2)' }), el('div', null, P().isBitonic(d) ? '✓ bitonic' : '✗ not bitonic')),
          el('div', null, el('div', { class: 'muted' }, 'e_i = max(a_i, a_{i+k})'), bars(e, { color: 'var(--t1)' }), el('div', null, P().isBitonic(e) ? '✓ bitonic' : '✗ not bitonic'))),
        el('p', { html: `max(d) = ${md} ${md <= me ? '≤' : '>'} min(e) = ${me}: ${md <= me ? 'every element of d is at most every element of e, so sorting d and e separately and concatenating them sorts the whole sequence.' : '??'}` }));
    }
    run();
  };

  /* ---------- bitonic sorting network ---------- */
  W['bitonic-network'] = function (c, o) {
    let n = o.n || 8, a = null, step = 0, net, run1;
    const randomize = () => { a = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 50)); };
    const inp = el('input', { type: 'text', style: { width: '260px' } });
    inp.addEventListener('change', () => { const v = parseNums(inp.value); if (P().isPow2(v.length) && v.length >= 2 && v.length <= 16) { n = v.length; a = v; step = 0; build(); } else alert('Give 2, 4, 8 or 16 numbers.'); });
    const rnd = el('button', { class: 'btn ghost small', type: 'button' }, 'Random');
    rnd.addEventListener('click', () => { randomize(); step = 0; build(); });
    const prev = el('button', { class: 'btn ghost small', type: 'button' }, '◀ stage'), next = el('button', { class: 'btn small', type: 'button' }, 'stage ▶'), all = el('button', { class: 'btn ghost small', type: 'button' }, 'run all'), rst = el('button', { class: 'btn ghost small', type: 'button' }, 'reset');
    prev.addEventListener('click', () => { step = Math.max(0, step - 1); draw(); });
    next.addEventListener('click', () => { step = Math.min(net.stages, step + 1); draw(); });
    all.addEventListener('click', () => { step = net.stages; draw(); });
    rst.addEventListener('click', () => { step = 0; draw(); });
    const stats = el('div', { class: 'stats' }), fig = el('div', { class: 'scroll-x' }), info = el('div', { class: 'info-panel' });
    c.append(el('div', { class: 'controls' }, el('label', null, 'n ', seg(['4', '8', '16'], String(n), v => { n = +v; randomize(); step = 0; build(); })), el('label', null, 'Input ', inp), rnd),
      el('div', { class: 'btn-row' }, rst, prev, next, all), stats, fig, info);
    function build() {
      if (!a || a.length !== n) randomize();
      inp.value = a.join(' ');
      net = P().bitonicNetwork(n);
      run1 = P().runNetwork(net, a);
      draw();
    }
    function draw() {
      const rowH = n > 8 ? 22 : 28, valW = 30, laneW = 12, top = 22;
      // lanes per stage (comparators of one stage overlap vertically)
      const stageLanes = [];
      for (let s = 0; s < net.stages; s++) {
        const cs = net.comps.filter(x => x.stage === s).sort((x, y) => x.i - y.i);
        const lanes = []; // each lane: last j used
        cs.forEach(cp => { let L = lanes.findIndex(end => end < cp.i); if (L < 0) { L = lanes.length; lanes.push(-1); } lanes[L] = cp.j; cp.lane = L; });
        stageLanes.push(Math.max(1, lanes.length));
      }
      const xs = []; let x = 8;
      for (let s = 0; s <= net.stages; s++) { xs.push({ val: x }); x += valW; if (s < net.stages) { xs[s].stage = x + 6; x += stageLanes[s] * laneW + 12; } }
      const width = x + 8, height = top + n * rowH + 8;
      const svg = sv('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'gantt', style: 'max-width:none' });
      // phase backgrounds
      net.phases.forEach((ph, k) => {
        const x0 = xs[ph.from].stage - 6, x1 = xs[ph.to].stage + stageLanes[ph.to] * laneW + 4;
        svg.append(sv('rect', { x: x0, y: 2, width: x1 - x0, height: height - 4, rx: 6, fill: k % 2 ? 'var(--accent-soft)' : 'var(--surface-2)' }));
        svg.append(sv('text', { x: (x0 + x1) / 2, y: 15, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' }, ph.size === n ? `merge ${n}` : `runs of ${ph.size}`));
      });
      for (let i = 0; i < n; i++) svg.append(sv('line', { x1: 4, x2: width - 4, y1: top + i * rowH + rowH / 2, y2: top + i * rowH + rowH / 2, stroke: 'var(--border)', 'stroke-width': 1.5 }));
      net.comps.forEach(cp => {
        const cx = xs[cp.stage].stage + cp.lane * laneW, y1 = top + cp.i * rowH + rowH / 2, y2 = top + cp.j * rowH + rowH / 2;
        const doneS = cp.stage < step, cur = cp.stage === step - 1;
        const swapped = cur && run1.swaps[cp.stage].includes(cp);
        const col = swapped ? 'var(--bad)' : cur ? 'var(--accent)' : doneS ? 'var(--text)' : 'var(--muted)';
        svg.append(sv('line', { x1: cx, x2: cx, y1, y2, stroke: col, 'stroke-width': cur ? 2.5 : 1.5 }));
        // arrow points to where the MAX goes
        const maxY = cp.dir === P().ASC ? y2 : y1, minY = cp.dir === P().ASC ? y1 : y2;
        svg.append(sv('circle', { cx, cy: minY, r: 3, fill: col }));
        const s = maxY > minY ? 1 : -1;
        svg.append(sv('path', { d: `M${cx - 4},${maxY - 7 * s} L${cx + 4},${maxY - 7 * s} L${cx},${maxY} Z`, fill: col }));
      });
      for (let s = 0; s <= step; s++) {
        const vals = run1.snaps[s];
        vals.forEach((v, i) => {
          const changed = s > 0 && run1.snaps[s - 1][i] !== v;
          svg.append(sv('rect', { x: xs[s].val, y: top + i * rowH + 3, width: valW - 4, height: rowH - 6, rx: 4, fill: s === step ? 'var(--surface)' : 'var(--surface-2)', stroke: changed && s === step ? 'var(--bad)' : 'var(--border)' }));
          svg.append(sv('text', { x: xs[s].val + (valW - 4) / 2, y: top + i * rowH + rowH / 2 + 4, 'text-anchor': 'middle', 'font-size': 11.5, fill: 'currentColor', 'font-weight': s === step ? 700 : 400 }, String(v)));
        });
      }
      fig.innerHTML = ''; fig.append(svg);
      const p = Math.log2(n);
      stats.innerHTML = '';
      stats.append(st(`${step} / ${net.stages}`, 'parallel stages done'), st(`${p}(${p}+1)/2 = ${net.stages}`, 'stages = O((log n)²)'), st(`${n / 2} per stage`, 'compare-and-swaps'), st(net.comps.length, 'total compare-and-swaps = O(n (log n)²)'));
      const ph = net.phases.find(q => step - 1 >= q.from && step - 1 <= q.to);
      const swapsNow = step ? run1.swaps[step - 1].length : 0;
      info.innerHTML = step === 0 ? 'Each vertical bar is a compare-and-swap. The arrow head marks the wire that receives the <b>larger</b> value. All bars of one column work at the same time (one time unit, Definition 99).'
        : step === net.stages ? `Sorted. ${n} values needed ${net.stages} parallel steps, compared with about n log₂ n = ${n * p} for a good sequential sort.`
          : `Stage ${step}: ${ph.size === n ? 'final merge of one bitonic sequence of length ' + n : 'Merge<sub>' + ph.size + '</sub> on each block of ' + ph.size + ', alternately ascending and descending, so that pairs of neighbouring blocks form bitonic sequences of length ' + 2 * ph.size}. ${swapsNow} of the ${n / 2} comparators exchanged their values (red).`;
      prev.disabled = rst.disabled = step === 0; next.disabled = all.disabled = step === net.stages;
    }
    build();
  };
})();
