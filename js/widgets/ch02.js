/* Chapter 2 widgets. Each: RT.widgets[name] = (container, opts) => void */
(function () {
  'use strict';
  const { el, seg, slider, tex, math, taskColor } = RT.ui;
  const S = () => RT.sched;
  const W = RT.widgets = RT.widgets || {};
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };

  /* ---------- simple line plot ---------- */
  function plot(container, series, o) {
    const w = o.w || 640, h = o.h || 220, L = 44, B = 28, T = 10, R = 12;
    const xs = series.flatMap(s => s.pts.map(p => p[0])), ys = series.flatMap(s => s.pts.map(p => p[1]));
    const x0 = o.xmin != null ? o.xmin : Math.min(...xs), x1 = o.xmax != null ? o.xmax : Math.max(...xs);
    const y0 = o.ymin != null ? o.ymin : Math.min(0, ...ys);
    let y1 = o.ymax != null ? o.ymax : Math.max(...ys) * 1.05 || 1;
    if (o.ymax == null && y1 - y0 > 10) y1 = y0 + Math.ceil((y1 - y0) / 25) * 25; // round ticks (5 ticks of a multiple of 5)
    const X = x => L + ((x - x0) / (x1 - x0)) * (w - L - R), Y = y => h - B - ((y - y0) / (y1 - y0)) * (h - B - T);
    const svg = sv('svg', { class: 'gantt', viewBox: `0 0 ${w} ${h}`, width: '100%', style: `max-width:${w}px` });
    const nt = 5;
    for (let i = 0; i <= nt; i++) {
      const yv = y0 + (i * (y1 - y0)) / nt;
      svg.append(sv('line', { class: 'grid', x1: L, x2: w - R, y1: Y(yv), y2: Y(yv) }));
      svg.append(sv('text', { class: 'tick', x: L - 6, y: Y(yv) + 4, 'text-anchor': 'end' }, +yv.toFixed(1)));
      const xv = x0 + (i * (x1 - x0)) / nt;
      svg.append(sv('text', { class: 'tick', x: X(xv), y: h - B + 16, 'text-anchor': 'middle' }, +xv.toFixed(1)));
    }
    svg.append(sv('line', { class: 'axis', x1: L, x2: w - R, y1: Y(Math.max(y0, 0)), y2: Y(Math.max(y0, 0)) }));
    if (o.xlabel) svg.append(sv('text', { class: 'tick', x: w - R, y: h - 2, 'text-anchor': 'end' }, o.xlabel));
    series.forEach(s => {
      const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join('');
      svg.append(sv('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2, 'stroke-dasharray': s.dash || '' }));
    });
    (o.marks || []).forEach(m => {
      svg.append(sv('circle', { cx: X(m.x), cy: Y(m.y), r: 5, fill: m.color || 'var(--bad)' }));
      if (m.label) svg.append(sv('text', { x: X(m.x) + 8, y: Y(m.y) - 8, 'font-size': 12, fill: m.color || 'var(--bad)', 'font-weight': 700 }, m.label));
    });
    container.append(svg);
    return svg;
  }
  RT.plot = plot;

  /* ---------- 2.1: time as a physical constraint — adaptive cruise control ---------- */
  function accSim(T, R) {
    const dt = 0.01, dur = 30; let xL = 35, vL = 25, xF = 0, vF = 25, a = 0, nextSample = 0, minGap = 1e9, crashAt = null;
    const pending = [], pts = [], lead = [];
    for (let step = 0; step * dt <= dur; step++) {
      const t = step * dt;
      let aL = 0; if (t >= 8 && t < 18 && vL > 5) aL = -7; else if (t >= 18 && vL < 25) aL = 2;
      if (t + 1e-9 >= nextSample) {
        const g = xL - xF; const gref = 5 + vF;
        const cmd = Math.max(-9, Math.min(2.5, 0.6 * (g - gref) + 1.5 * (vL - vF)));
        pending.push({ at: t + R, cmd }); nextSample += T;
      }
      while (pending.length && pending[0].at <= t + 1e-9) a = pending.shift().cmd;
      vL = Math.max(0, vL + aL * dt); xL += vL * dt;
      if (crashAt === null) { vF = Math.max(0, vF + a * dt); xF += vF * dt; }
      const g = xL - xF; minGap = Math.min(minGap, g);
      if (g <= 0 && crashAt === null) crashAt = t;
      if (step % 10 === 0) { pts.push([t, crashAt === null ? g : 0]); lead.push([t, vL]); }
    }
    return { pts, lead, minGap, crashAt };
  }
  W['acc-physics'] = function (c) {
    let T = 0.2, R = 0.1;
    const out = el('div'), status = el('div', { class: 'stats' });
    const rS = el('span');
    function draw() {
      if (R > T) R = T;
      const r = accSim(T, R);
      out.innerHTML = ''; status.innerHTML = '';
      plot(out, [{ pts: r.pts, color: 'var(--accent)' }, { pts: r.pts.map(p => [p[0], 0]), color: 'var(--bad)', dash: '4 4', width: 1 }],
        { ymin: -2, ymax: 40, xlabel: 'time (s)', marks: r.crashAt != null ? [{ x: r.crashAt, y: 0, label: 'collision' }] : [] });
      status.append(
        el('div', { class: 'stat' }, el('b', null, r.crashAt != null ? 'CRASH' : 'safe'), el('span', null, 'outcome')),
        el('div', { class: 'stat' }, el('b', null, Math.max(0, r.minGap).toFixed(1) + ' m'), el('span', null, 'minimum gap')),
        el('div', { class: 'stat' }, el('b', null, T.toFixed(2) + ' s'), el('span', null, 'sensing period T')),
        el('div', { class: 'stat' }, el('b', null, R.toFixed(2) + ' s'), el('span', null, 'reaction delay')));
    }
    const tIn = el('input', { type: 'range', min: 0.05, max: 2.5, step: 0.05, value: T });
    const rIn = el('input', { type: 'range', min: 0, max: 2.5, step: 0.05, value: R });
    tIn.addEventListener('input', () => { T = +tIn.value; if (R > T) { R = T; rIn.value = R; } draw(); });
    rIn.addEventListener('input', () => { R = Math.min(+rIn.value, T); rIn.value = R; draw(); });
    c.append(el('div', { class: 'controls' }, el('label', null, 'Sensing period T ', tIn), el('label', null, 'Reaction delay (response time) ', rIn)), status, out,
      el('div', { class: 'muted', style: { fontSize: '14px' } }, 'Gap (m) to the car in front. At t = 8 s the lead car brakes hard (−7 m/s²). The control law is identical in every run; only the timing changes.'));
    draw();
  };

  /* ---------- 2.4: the ACC task set under RR / RM / EDF ---------- */
  W['acc-schedulers'] = function (c, o) {
    const tasks = [{ O: 0, C: 4, D: 20, T: 20 }, { O: 0, C: 2, D: 10, T: 10 }, { O: 0, C: 3, D: 5, T: 5 }];
    let pol = o.policy || 'RR';
    const out = el('div'), verdict = el('div');
    function run() {
      out.innerHTML = '';
      const res = S().simulate(tasks, { policy: pol, horizon: 30 });
      verdict.innerHTML = res.misses.length
        ? `<span class="badge bad">${res.misses.length} deadline misses in [0,30)</span> First miss: job $J_{${res.misses[0].task + 1},${res.jobs[res.misses[0].job].k}}$ at $t=${res.misses[0].t}$. Late jobs keep running ("lateness"), so the next ones are delayed too.`
        : '<span class="badge ok">No deadline miss</span> The schedule repeats every $P = \\operatorname{lcm}(20,10,5) = 20$ units.';
      math(verdict);
      RT.gantt.player(out, res, { start: 0, autoplay: true });
    }
    c.append(el('div', { class: 'controls' }, el('label', null, 'Scheduler ', seg([['RR', 'Round-Robin'], ['RM', 'Rate Monotonic'], ['EDF', 'EDF']], pol, v => { pol = v; run(); }))), verdict, out);
    run();
  };

  /* ---------- 2.5.1–2.5.5: anatomy of a periodic / sporadic task ---------- */
  W['periodic-task'] = function (c) {
    let p = { O: 2, C: 3, D: 7, T: 10 }, sporadic = false, seed = 1;
    const out = el('div'), tbl = el('div');
    function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function run() {
      out.innerHTML = ''; tbl.innerHTML = '';
      const H = 44;
      const task = Object.assign({}, p);
      let rel = [];
      if (sporadic) { let t = p.O; seed = seedBase; while (t < H) { rel.push(t); t += p.T + Math.floor(rand() * 6); } task.releases = rel; }
      else { for (let t = p.O; t < H; t += p.T) rel.push(t); }
      const res = S().simulate([task], { policy: 'EDF', horizon: H });
      RT.gantt.draw(out, res, { cw: 15 });
      const rows = rel.slice(0, 4).map((r, k) => `<tr><td>$J_{1,${k + 1}}$</td><td>${sporadic ? r : `$${p.O}+${k}\\cdot${p.T} = ${r}$`}</td><td>${sporadic ? r + p.D : `$${r}+${p.D}=${r + p.D}$`}</td><td>$[${r}, ${r + p.D})$</td></tr>`).join('');
      tbl.innerHTML = `<table class="table"><tr><th>job</th><th>release ${sporadic ? '(≥ previous + T)' : '$O_i+(k-1)T_i$'}</th><th>absolute deadline</th><th>must get ${p.C} units in</th></tr>${rows}</table>` +
        (p.D > p.T ? '<div class="badge warn">D > T: consecutive job windows overlap — arbitrary deadline.</div>' : '');
      math(tbl);
    }
    let seedBase = 7;
    const ctl = el('div', { class: 'controls' },
      slider('O', 0, 9, p.O, v => { p.O = v; run(); }), slider('C', 1, 9, p.C, v => { p.C = Math.min(v, 99); run(); }),
      slider('D', 1, 15, p.D, v => { p.D = v; run(); }), slider('T', 2, 15, p.T, v => { p.T = v; run(); }),
      el('label', null, seg([['p', 'periodic'], ['s', 'sporadic']], 'p', v => { sporadic = v === 's'; run(); })));
    const resample = el('button', { class: 'btn ghost small', type: 'button' }, 'New sporadic arrivals');
    resample.addEventListener('click', () => { seedBase = Math.floor(Math.random() * 1e6) + 1; sporadic = true; run(); });
    c.append(ctl, el('div', { class: 'btn-row' }, resample), out, tbl);
    run();
  };

  /* ---------- 2.5.7: deadline classes + offsets ---------- */
  W['deadline-classes'] = function (c) {
    const venn = el('div'), info = el('div');
    let tasks = [{ O: 0, C: 1, D: 4, T: 4 }, { O: 0, C: 2, D: 6, T: 6 }];
    function render() {
      const cls = S().deadlineClass(tasks), sync = S().isSynchronous(tasks);
      venn.innerHTML = '';
      const svg = sv('svg', { viewBox: '0 0 300 200', width: 300, height: 200, class: 'gantt' });
      const ring = (r, name, active, y) => {
        svg.append(sv('circle', { cx: 150, cy: 100, r, fill: active ? 'var(--accent-soft)' : 'var(--surface-2)', stroke: active ? 'var(--accent)' : 'var(--border)', 'stroke-width': active ? 3 : 1.5 }));
        svg.append(sv('text', { x: 150, y, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': active ? 700 : 400 }, name));
      };
      ring(95, 'Arbitrary', cls === 'arbitrary', 24);
      ring(65, 'Constrained', cls === 'constrained', 56);
      ring(32, 'Implicit', cls === 'implicit', 104);
      venn.append(svg);
      const why = { implicit: '$D_i = T_i$ for every task.', constrained: '$D_i \\le T_i$ for every task, and $D_i < T_i$ for at least one.', arbitrary: 'at least one task has $D_i > T_i$.' }[cls];
      info.innerHTML = `<p>This set is <b>${cls}-deadline</b>: ${why}<br>It is also <b>${sync ? 'synchronous' : 'asynchronous'}</b>: ${sync ? 'all $O_i = 0$' : 'some $O_i \\ne 0$'}.</p>` +
        `<p class="muted">The highlighted ring is the smallest class that contains the set. It also belongs to every ring around it (implicit ⊂ constrained ⊂ arbitrary).</p>`;
      math(info);
    }
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; render(); }, { random: false, presets: { 'implicit': [{ C: 1, D: 4, T: 4 }, { C: 2, D: 6, T: 6 }], 'constrained': [{ C: 2, D: 4, T: 5 }, { C: 2, D: 4, T: 4 }], 'arbitrary': [{ C: 2, D: 7, T: 5 }, { C: 1, D: 3, T: 4 }], 'asynchronous': [{ O: 3, C: 1, D: 4, T: 4 }, { O: 0, C: 2, D: 6, T: 6 }] } });
    c.append(ed, el('div', { style: { display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' } }, venn, el('div', { style: { flex: 1, minWidth: '220px' } }, info)));
    render();
  };

  /* ---------- 2.5.8 / 2.5.11: FTP vs EDF on System 13 ---------- */
  W['ftp-vs-edf'] = function (c) {
    const tasks = [{ O: 0, C: 2, D: 4, T: 5 }, { O: 0, C: 2, D: 4, T: 4 }];
    const H = 22;
    const ftp = S().simulate(tasks, { policy: 'FTP', horizon: H });
    const edf = S().simulate(tasks, { policy: 'EDF', horizon: H });
    const a = el('div'), b = el('div'), strip = el('div');
    let t = H;
    function prio(res, tt) {
      const snap = res.snapshots[tt];
      if (!snap) return null;
      const tasksActive = [...new Set(snap.ready.map(j => j.task))];
      if (tasksActive.length < 2) return null;
      return snap.ready[0].task; // highest ranked task at this instant
    }
    function render() {
      a.innerHTML = ''; b.innerHTML = ''; strip.innerHTML = '';
      a.append(el('div', { class: 'eyebrow' }, 'FTP, τ1 ≻ τ2 (Fig 2.8)'));
      RT.gantt.draw(a, ftp, { cut: t, cw: 24 });
      b.append(el('div', { class: 'eyebrow' }, 'EDF (Fig 2.9)'));
      RT.gantt.draw(b, edf, { cut: t, cw: 24 });
      // priority strip: which TASK is on top when both have an active job
      const row = el('div', { style: { display: 'flex', marginLeft: '44px' } });
      for (let k = 0; k < H; k++) {
        const p = prio(edf, k);
        row.append(el('div', { title: `t=${k}`, style: { width: '24px', height: '18px', fontSize: '10px', textAlign: 'center', lineHeight: '18px', color: '#fff', background: p == null ? 'transparent' : taskColor(p), opacity: k < t ? 1 : .15, borderRight: '1px solid var(--surface)' } }, p == null ? '' : 'τ' + (p + 1)));
      }
      strip.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Under EDF, the task whose job has priority when both tasks have an active job:'), el('div', { class: 'scroll-x' }, row));
    }
    const range = el('input', { type: 'range', min: 0, max: H, value: t, style: { width: '100%', accentColor: 'var(--accent)' } });
    range.addEventListener('input', () => { t = +range.value; render(); });
    c.append(el('label', { class: 'muted', style: { fontSize: '14px' } }, 'Drag to replay both schedules together'), range, a, b, strip);
    render();
  };

  /* ---------- 2.5.6 / Lemma 14: utilisation and demand ---------- */
  W['demand'] = function (c) {
    let tasks = [{ O: 0, C: 3, D: 4, T: 4 }, { O: 0, C: 2, D: 5, T: 5 }];
    const out = el('div'), stats = el('div', { class: 'stats' }), note = el('div');
    function run() {
      out.innerHTML = ''; stats.innerHTML = '';
      const U = S().utilisation(tasks), P = S().hyperperiod(tasks);
      const Hm = Math.min(120, Math.max(20, 2 * P + S().maxOffset(tasks)));
      const pts = [], diag = [[0, 0], [Hm, Hm]];
      let cross = null;
      for (let t = 0; t <= Hm; t++) { const d = S().demandBy(tasks, t); pts.push([t, d]); if (t + 1 <= Hm) pts.push([t + 1, d]); if (cross === null && d > t) cross = { x: t, y: d }; }
      plot(out, [{ pts: diag, color: 'var(--muted)', dash: '5 4', width: 1.5 }, { pts, color: 'var(--accent)' }],
        { xmin: 0, xmax: Hm, ymin: 0, xlabel: 't', marks: cross ? [{ x: cross.x, y: cross.y, label: 'demand > t' }] : [] });
      stats.append(el('div', { class: 'stat' }, el('b', null, U.toFixed(3)), el('span', null, 'U(τ)')), el('div', { class: 'stat' }, el('b', null, cross ? 't = ' + cross.x : '—'), el('span', null, 'first t with demand > t')));
      note.innerHTML = cross
        ? `<span class="badge bad">Infeasible</span> Before time ${cross.x}, jobs with deadline $\\le ${cross.x}$ need ${cross.y} units of CPU, but only ${cross.x} units exist in $[0,${cross.x})$. No scheduler can meet all deadlines.`
        : (U > 1 ? '<span class="badge warn">U > 1</span> The crossing exists but lies beyond this window. Widen the window by shrinking the periods.' : '<span class="badge ok">Demand ≤ t on this window</span> This alone does not prove schedulability. The bound $U\\le 1$ is only <i>necessary</i>.');
      math(note);
    }
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { presets: { 'Overloaded, U = 1.15': [{ C: 3, D: 4, T: 4 }, { C: 2, D: 5, T: 5 }], 'ACC, U = 1': [{ C: 4, D: 20, T: 20 }, { C: 2, D: 10, T: 10 }, { C: 3, D: 5, T: 5 }], 'Light, U = 0.5': [{ C: 1, D: 4, T: 4 }, { C: 1, D: 4, T: 4 }] } });
    c.append(ed, stats, out, el('div', { class: 'muted', style: { fontSize: '14px' } }, 'Blue: demand $h(t)$ = total WCET of all jobs whose absolute deadline is ≤ t. Dashed: the line y = t, which is the CPU time available in [0, t).'), note);
    math(c); run();
  };

  /* ---------- 2.6: DAL calculator ---------- */
  W['dal'] = function (c) {
    const levels = { A: 1e-9, B: 1e-7, C: 1e-5 };
    let lv = 'A', fleet = 1000, hours = 3000;
    const out = el('div');
    function run() {
      const p = levels[lv];
      const years = 1 / (p * 24 * 365);
      const fleetHours = fleet * hours;
      const exp = p * fleetHours;
      out.innerHTML = `<div class="stats"><div class="stat"><b>${p.toExponential(0)}</b><span>max failure prob. / flight hour</span></div>` +
        `<div class="stat"><b>${Math.round(years).toLocaleString('en')} yrs</b><span>mean time between failures (one system, 24/7)</span></div>` +
        `<div class="stat"><b>${exp < 0.01 ? exp.toExponential(1) : exp.toFixed(2)}</b><span>expected failures per year, whole fleet</span></div></div>` +
        `<p class="muted" style="font-size:14px">$\\dfrac{1}{10^{${Math.round(Math.log10(p))}} \\times 24 \\times 365}\\approx ${Math.round(years).toLocaleString('en')}$ years. A fleet of ${fleet} aircraft flying ${hours} h/year logs ${fleetHours.toLocaleString('en')} h/year.</p>`;
      math(out);
    }
    c.append(el('div', { class: 'controls' }, el('label', null, 'DAL ', seg(['A', 'B', 'C'], lv, v => { lv = v; run(); })),
      slider('Fleet size', 1, 5000, fleet, v => { fleet = v; run(); }, 1), slider('Hours/aircraft/year', 100, 5000, hours, v => { hours = v; run(); }, 100)), out);
    run();
  };

  /* ---------- 2.6.1: why measuring is not enough for WCET ---------- */
  W['wcet'] = function (c) {
    // execution-time distribution: a main mode, a cache-miss mode, and a very rare worst-case path
    const modes = [{ w: 0.80, mu: 40, sd: 5 }, { w: 0.1995, mu: 58, sd: 4 }, { w: 0.0005, mu: 92, sd: 1.5 }];
    const BCET = 25, WCET = 96;
    function sample() {
      let r = Math.random(), m = modes[0];
      for (const x of modes) { if (r < x.w) { m = x; break; } r -= x.w; }
      let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random();
      const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      return Math.max(BCET, Math.min(WCET, m.mu + m.sd * z));
    }
    let runs = [];
    const out = el('div'), stats = el('div', { class: 'stats' });
    function render() {
      out.innerHTML = ''; stats.innerHTML = '';
      const bins = new Array(80).fill(0);
      runs.forEach(x => { bins[Math.min(79, Math.floor(x - 20))]++; });
      const maxB = Math.max(1, ...bins);
      const w = 640, h = 170, L = 20;
      const svg = sv('svg', { class: 'gantt', viewBox: `0 0 ${w} ${h}`, width: '100%', style: `max-width:${w}px` });
      const X = x => L + ((x - 20) / 80) * (w - 2 * L);
      bins.forEach((b, i) => { if (b) svg.append(sv('rect', { x: X(20 + i), y: 130 - (b / maxB) * 110, width: (w - 2 * L) / 80 - 1, height: (b / maxB) * 110, fill: 'var(--accent)' })); });
      svg.append(sv('line', { class: 'axis', x1: L, x2: w - L, y1: 130, y2: 130 }));
      const mark = (x, label, color) => { svg.append(sv('line', { x1: X(x), x2: X(x), y1: 14, y2: 134, stroke: color, 'stroke-width': 2, 'stroke-dasharray': '4 3' })); svg.append(sv('text', { x: X(x), y: 150, 'text-anchor': 'middle', 'font-size': 12, fill: color, 'font-weight': 700 }, label)); };
      mark(BCET, 'BCET', 'var(--muted)');
      mark(WCET, 'WCET', 'var(--bad)');
      if (runs.length) mark(Math.max(...runs), 'max observed', 'var(--ok)');
      out.append(svg);
      const mx = runs.length ? Math.max(...runs) : 0;
      stats.append(el('div', { class: 'stat' }, el('b', null, runs.length.toLocaleString('en')), el('span', null, 'measured runs')),
        el('div', { class: 'stat' }, el('b', null, runs.length ? mx.toFixed(1) : '—'), el('span', null, 'max observed')),
        el('div', { class: 'stat' }, el('b', null, WCET), el('span', null, 'true WCET')),
        el('div', { class: 'stat' }, el('b', null, runs.length ? ((1 - mx / WCET) * 100).toFixed(0) + '%' : '—'), el('span', null, 'underestimate')));
    }
    const btn = (n) => { const b = el('button', { class: 'btn ghost small', type: 'button' }, `+${n.toLocaleString('en')} runs`); b.addEventListener('click', () => { for (let i = 0; i < n; i++) runs.push(sample()); render(); }); return b; };
    const rst = el('button', { class: 'btn ghost small', type: 'button' }, 'Reset'); rst.addEventListener('click', () => { runs = []; render(); });
    c.append(el('div', { class: 'btn-row' }, btn(10), btn(100), btn(1000), btn(10000), rst), stats, out,
      el('div', { class: 'muted', style: { fontSize: '14px' } }, 'A rare execution path (≈ 1 run in 2000) takes much longer than usual. With few measurements, the maximum you observe is well below the true WCET. This is why the WCET C_i must be a safe upper bound obtained by analysis, not a measurement.'));
    render();
  };
})();
