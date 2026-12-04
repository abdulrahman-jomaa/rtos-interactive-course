/* SVG Gantt chart in the syllabus conventions (§2.5.2):
 * one row per task (τ1 at the bottom), ↓ = job release, ○ = deadline, ● (red) = deadline miss.
 * Slot t covers [t, t+1). The number above a block is its length.
 */
(function () {
  'use strict';
  const { el, taskColor, tex, math } = RT.ui;
  const NS = 'http://www.w3.org/2000/svg';
  const s = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };

  function draw(container, res, opts) {
    opts = opts || {};
    const H = res.horizon, cut = opts.cut == null ? H : Math.min(opts.cut, H);
    const view = opts.view || (res.m > 1 ? 'cpu' : 'task');
    const n = res.tasks.length;
    const rows = view === 'cpu' ? res.m : n;
    const cw = opts.cw || Math.max(12, Math.min(30, Math.floor(860 / Math.max(H, 1))));
    const L = 44, rowH = 44, top = 6;
    const W = L + H * cw + 18, Ht = top + rows * rowH + 26;
    const svg = s('svg', { class: 'gantt', width: W, height: Ht, viewBox: `0 0 ${W} ${Ht}`, role: 'img', 'aria-label': 'Schedule diagram' });
    const X = t => L + t * cw;
    const baseOf = r => top + (rows - r) * rowH - 10; // row r = 0 at the bottom

    // grid
    for (let t = 0; t <= H; t++) svg.append(s('line', { class: 'grid', x1: X(t), x2: X(t), y1: top, y2: top + rows * rowH, 'stroke-dasharray': '2 3' }));
    // row labels and baselines
    for (let r = 0; r < rows; r++) {
      const b = baseOf(r);
      svg.append(s('line', { class: 'axis', x1: L, x2: X(H), y1: b, y2: b, opacity: .35 }));
      svg.append(s('text', { x: 8, y: b - 4, 'font-size': 13, 'font-style': 'italic' }, view === 'cpu' ? `π${r + 1}` : `τ${r + 1}`));
    }
    // ticks
    const step = cw >= 22 ? 1 : cw >= 12 ? 2 : 5;
    const yAxis = top + rows * rowH + 2;
    svg.append(s('line', { class: 'axis', x1: L, x2: X(H), y1: yAxis, y2: yAxis }));
    for (let t = 0; t <= H; t += step) svg.append(s('text', { class: 'tick', x: X(t), y: yAxis + 14, 'text-anchor': 'middle' }, t));

    // execution blocks (merge consecutive slots of the same job on the same row)
    const lim = Math.min(cut, res.slots.length);
    for (let p = 0; p < res.m; p++) {
      let t = 0;
      while (t < lim) {
        const id = res.slots[t][p];
        if (id === null) { t++; continue; }
        let e = t; while (e + 1 < lim && res.slots[e + 1][p] === id) e++;
        const job = res.jobs[id];
        const r = view === 'cpu' ? p : job.task;
        const b = baseOf(r);
        const w = (e - t + 1) * cw;
        svg.append(s('rect', { x: X(t) + 0.5, y: b - 20, width: w - 1, height: 20, rx: 2, fill: taskColor(job.task), opacity: job.missed && job.finish > job.d && t >= job.d ? .55 : 1 }));
        const label = view === 'cpu' ? `τ${job.task + 1}` : String(e - t + 1);
        if (w >= 13) svg.append(s('text', { class: 'blk-lbl', x: X(t) + w / 2, y: b - 6, 'text-anchor': 'middle' }, label));
        t = e + 1;
      }
    }
    // releases & deadlines (task view only)
    if (view === 'task') {
      for (const job of res.jobs) {
        const b = baseOf(job.task);
        if (job.r <= cut) {
          const x = X(job.r);
          svg.append(s('line', { class: 'rel', x1: x, x2: x, y1: b - 36, y2: b - 22 }));
          svg.append(s('path', { d: `M${x - 3.5},${b - 27} L${x},${b - 21} L${x + 3.5},${b - 27}`, fill: 'none', class: 'rel' }));
        }
        if (job.d <= cut && job.d <= H) {
          const missed = job.missed;
          svg.append(s('circle', { class: missed ? 'miss' : 'dl', cx: X(job.d), cy: b, r: missed ? 5 : 4.2 }));
        }
      }
    }
    if (cut < H) svg.append(s('line', { class: 'cursor', x1: X(cut), x2: X(cut), y1: top, y2: yAxis }));
    const wrap = el('div', { class: 'scroll-x' }, svg);
    container.append(wrap);
    return wrap;
  }

  const POLICY_RULE = {
    RM: 'RM: smaller period T ⇒ higher priority (fixed per task).',
    DM: 'DM: smaller relative deadline D ⇒ higher priority (fixed per task).',
    FTP: 'FTP: the given fixed task order decides.',
    EDFk: 'EDF^(k): the k−1 tasks of largest utilisation get deadline −∞ (top priority); the others follow EDF.',
    PFAIR: 'PFAIR (PD² rules): among eligible tasks, earliest pseudo-deadline first; ties: b-bit 1 first, then later group deadline.',
    EDF: 'EDF: earliest absolute deadline d first (fixed per job). Ties → smaller task index.',
    LLF: 'LLF: least laxity ℓ = d − t − remaining first (changes over time).',
    RR: 'Round-Robin: circular queue, time slice of 1 unit; deadlines are ignored.',
  };

  function info(panel, res, c) {
    panel.innerHTML = '';
    const missNow = res.misses.filter(m => m.t === c);
    const head = el('div', null, el('b', null, `Instant t = ${c}`), ' — ', POLICY_RULE[res.policy] || '');
    panel.append(head);
    if (missNow.length) panel.append(el('div', { style: { color: 'var(--bad)', fontWeight: 700 } }, missNow.map(m => `Deadline miss: J${m.task + 1},${res.jobs[m.job].k} at t=${m.t}`).join(' · ')));
    const snap = res.snapshots[c];
    if (!snap) { panel.append(el('div', { class: 'muted' }, c >= res.horizon ? 'End of simulated window.' : '')); return; }
    if (!snap.ready.length) { panel.append(el('div', { class: 'muted' }, 'No active job: the processor is idle.')); return; }
    const showLax = res.policy === 'LLF';
    const tbl = el('table', null, el('tr', null, el('th', null, 'job'), el('th', null, 'release a'), el('th', null, 'deadline d'), el('th', null, 'remaining'), showLax ? el('th', null, 'laxity') : null, el('th', null, 'rank'), res.m > 1 ? el('th', null, 'processor') : null));
    snap.ready.forEach((j, i) => {
      const tr = el('tr', { class: snap.chosen.includes(j.id) ? 'sel' : '' },
        el('td', { html: tex(`J_{${j.task + 1},${j.k}}`) }), el('td', null, j.r), el('td', null, j.d), el('td', null, j.rem), showLax ? el('td', null, j.laxity) : null,
        el('td', null, snap.chosen.includes(j.id) ? `${i + 1} → runs` : (j.eligible === false ? 'not eligible (PFAIR window)' : i + 1)), res.m > 1 ? el('td', { html: j.proc >= 0 ? tex('\\pi_{' + (j.proc + 1) + '}') : '–' }) : null);
      tbl.append(tr);
    });
    panel.append(tbl);
  }

  /** Animated player: play / step / scrub with a decision panel. */
  function player(container, res, opts) {
    opts = opts || {};
    const root = el('div');
    const chart = el('div');
    const panel = el('div', { class: 'info-panel' });
    let c = opts.start != null ? opts.start : res.horizon;
    let timer = null;
    const tLabel = el('span', { class: 'mono' });
    const range = el('input', { type: 'range', min: 0, max: res.horizon, value: c, style: { flex: 1, minWidth: '120px', accentColor: 'var(--accent)' } });
    const playBtn = el('button', { class: 'icon-btn', type: 'button', title: 'Play / pause' }, '▶');
    const speed = el('select', { title: 'Speed' }, el('option', { value: 450 }, '1×'), el('option', { value: 220 }, '2×'), el('option', { value: 900 }, '½×'));
    function render() {
      chart.innerHTML = '';
      draw(chart, res, { cut: c, view: opts.view });
      tLabel.textContent = `t = ${c}/${res.horizon}`;
      range.value = c;
      if (opts.info !== false) info(panel, res, c);
      if (opts.onTime) opts.onTime(c);
    }
    function set(v) { c = Math.max(0, Math.min(res.horizon, v)); render(); }
    function stop() { clearInterval(timer); timer = null; playBtn.textContent = '▶'; }
    function play() {
      if (c >= res.horizon) c = 0;
      playBtn.textContent = '⏸';
      timer = setInterval(() => { if (c >= res.horizon) { stop(); return; } set(c + 1); }, +speed.value);
    }
    playBtn.addEventListener('click', () => (timer ? stop() : play()));
    range.addEventListener('input', () => { stop(); set(+range.value); });
    speed.addEventListener('change', () => { if (timer) { stop(); play(); } });
    const b = (label, title, fn) => { const x = el('button', { class: 'icon-btn', type: 'button', title }, label); x.addEventListener('click', () => { stop(); fn(); }); return x; };
    const bar = el('div', { class: 'controls' }, b('⏮', 'Start', () => set(0)), b('◀', 'Step back', () => set(c - 1)), playBtn, b('▶|', 'Step forward', () => set(c + 1)), b('⏭', 'End', () => set(res.horizon)), range, tLabel, speed);
    root.append(bar, chart);
    if (opts.info !== false) root.append(panel);
    container.append(root);
    render();
    if (opts.autoplay) { c = 0; render(); play(); }
    return { set, stop, node: root, get t() { return c; } };
  }

  RT.gantt = { draw, player, info };
})();
