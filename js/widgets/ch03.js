/* Chapter 3 widgets (FTP) + generic schedule demo reused by chapters 4–5. */
(function () {
  'use strict';
  const { el, seg, slider, tex, math, taskColor } = RT.ui;
  const S = () => RT.sched;
  const W = RT.widgets = RT.widgets || {};
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text != null) n.textContent = text; return n; };
  const st = (b, s) => el('div', { class: 'stat' }, el('b', null, String(b)), el('span', null, s));
  const T_ = i => tex('\\tau_{' + (i + 1) + '}');
  const orderTex = order => tex(order.map(i => '\\tau_{' + (i + 1) + '}').join('\\succ '));
  RT.wkit = { sv, st, orderTex };

  /** Parse "3 1 2" (1-based task numbers, highest priority first) into an index order. */
  function parseOrder(txt, n) {
    const a = (txt.match(/\d+/g) || []).map(x => +x - 1);
    if (a.length !== n || new Set(a).size !== n || a.some(x => x < 0 || x >= n)) return null;
    return a;
  }

  /* ---------- generic: schedule demo with variants ---------- */
  // opts: {tasks, variants:[{label, policy, order}], horizon, editable, presets, showIdle, showPre, showResp, start, cols}
  W['sched-demo'] = function (c, o) {
    let tasks = o.tasks.map(t => Object.assign({ O: 0 }, t));
    const variants = o.variants || [{ label: o.policy || 'RM', policy: o.policy || 'RM', order: o.order }];
    let vi = 0;
    const stats = el('div', { class: 'stats' }), extra = el('div'), out = el('div');
    if (o.editable) {
      const ed = el('div');
      RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { presets: o.presets, random: o.random !== false, cols: o.cols });
      c.append(ed);
    }
    if (variants.length > 1) c.append(el('div', { class: 'controls' }, el('label', null, 'Scheduler ', seg(variants.map(v => v.label), variants[0].label, v => { vi = variants.findIndex(x => x.label === v); run(); }))));
    c.append(stats, extra, out);
    function run() {
      const v = variants[vi];
      const H = o.horizon || Math.min(160, S().feasHorizon(tasks));
      if (v.order && v.order.length !== tasks.length) v.order = null;
      const res = S().simulate(tasks, { policy: v.policy, order: v.order, horizon: H });
      stats.innerHTML = ''; extra.innerHTML = ''; out.innerHTML = '';
      stats.append(st(S().utilisation(tasks).toFixed(3), 'U(τ)'), st(res.misses.length ? 'miss at t=' + res.misses[0].t : 'none', `deadline misses in [0,${H}]`));
      if (o.showPre) stats.append(st(S().preemptions(res), 'preemptions'));
      if (o.showIdle) stats.append(st(S().idlePoints(res).join(', '), 'idle points'));
      if (o.showResp !== false) {
        const tbl = el('table', { class: 'table' }, el('tr', null, el('th', null, 'task'), el('th', null, 'response times of its jobs (in order)'), el('th', null, 'max'), el('th', { html: tex('D_i') })));
        tasks.forEach((t, i) => {
          const rs = res.responseTimes.filter(x => x.task === i);
          const miss = res.jobs.filter(j => j.task === i && j.missed).length;
          const worst = rs.length ? Math.max(...rs.map(x => x.R)) : '–';
          tbl.append(el('tr', null, el('td', { html: T_(i) }), el('td', { class: 'mono' }, rs.slice(0, 10).map(x => x.R).join(', ') + (rs.length > 10 ? ', …' : '')),
            el('td', { class: 'mono', style: { color: miss || worst > t.D ? 'var(--bad)' : '' } }, worst), el('td', { class: 'mono' }, t.D)));
        });
        extra.append(el('div', { class: 'scroll-x' }, tbl));
      }
      RT.gantt.player(out, res, { start: o.start != null ? Math.min(o.start, H) : H });
      math(extra);
    }
    run();
  };

  /* ---------- 3.3.1 critical instant ---------- */
  W['critical-instant'] = function (c) {
    // τ1, τ2 higher priority with adjustable offsets; τ3's first job released at 0 (the job under study)
    const base = [{ C: 1, D: 4, T: 4 }, { C: 2, D: 6, T: 6 }, { O: 0, C: 3, D: 12, T: 12 }];
    let o1 = 2, o2 = 3;
    const out = el('div'), stats = el('div', { class: 'stats' }), heat = el('div');
    function R(a, b) {
      const tasks = [Object.assign({ O: a }, base[0]), Object.assign({ O: b }, base[1]), base[2]];
      const res = S().simulate(tasks, { policy: 'FTP', order: [0, 1, 2], horizon: 24 });
      const j = res.jobs.find(x => x.task === 2 && x.k === 1);
      return { r: j.finish - j.r, res };
    }
    // full grid of offsets
    const grid = [];
    for (let a = 0; a < 4; a++) { grid[a] = []; for (let b = 0; b < 6; b++) grid[a][b] = R(a, b).r; }
    const mx = Math.max(...grid.flat());
    function render() {
      const { r, res } = R(o1, o2);
      out.innerHTML = ''; stats.innerHTML = ''; heat.innerHTML = '';
      stats.append(st(r, 'response time of J3,1'), st(mx, 'max over all offsets'), st(grid[0][0], 'synchronous case'));
      RT.gantt.draw(out, res, { cut: 24 });
      const tbl = el('table', { class: 'table' }, el('tr', null, el('th', { html: tex('O_1\\backslash O_2') }), ...[0, 1, 2, 3, 4, 5].map(b => el('th', null, b))));
      grid.forEach((row, a) => tbl.append(el('tr', null, el('th', null, a), ...row.map((v, b) => el('td', { class: 'mono', style: { textAlign: 'center', background: a === o1 && b === o2 ? 'var(--accent-soft)' : v === mx ? 'var(--bad-soft)' : '', fontWeight: v === mx ? 700 : 400 } }, v)))));
      heat.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Response time of J3,1 for every combination of offsets (red = maximum):'), el('div', { class: 'scroll-x' }, tbl));
      math(heat);
    }
    c.append(el('div', { class: 'controls' },
      slider('O₁ (offset of τ1)', 0, 3, o1, v => { o1 = v; render(); }),
      slider('O₂ (offset of τ2)', 0, 5, o2, v => { o2 = v; render(); })), stats, out, heat);
    render();
  };

  /* ---------- fixed-point plot (RTA / busy period) ---------- */
  function fixedPointPlot(container, Wf, iters, o) {
    const last = iters[iters.length - 1];
    let X = Math.max(o.D || 0, last, iters[0]) + Math.max(3, Math.ceil(0.25 * Math.max(o.D || 0, last)));
    X = Math.ceil(X / 5) * 5; // 5 ticks → whole numbers
    const stair = [[0, Wf(0)]];
    for (let t = 1; t <= X; t++) stair.push([t - 1, Wf(t)], [t, Wf(t)]);
    const cob = [[iters[0], 0]];
    for (let k = 0; k < iters.length - 1; k++) cob.push([iters[k], iters[k + 1]], [iters[k + 1], iters[k + 1]]);
    const ymax = Math.ceil(Math.max(X, ...stair.map(p => p[1])) / 5) * 5;
    const series = [
      { pts: [[0, 0], [X, X]], color: 'var(--muted)', dash: '5 4', width: 1.5 },
      { pts: stair, color: 'var(--accent)', width: 2 },
      { pts: cob, color: 'var(--bad)', width: 1.5, dash: '3 3' },
    ];
    if (o.D) series.push({ pts: [[o.D, 0], [o.D, ymax]], color: 'var(--warn, #c80)', width: 1.5, dash: '2 2' });
    RT.plot(container, series, { xmin: 0, xmax: X, ymin: 0, ymax, h: 240, xlabel: 't', marks: o.fixed != null ? [{ x: o.fixed, y: o.fixed, color: 'var(--ok)', label: (o.name || 'R') + ' = ' + o.fixed }] : [] });
  }
  RT.fixedPointPlot = fixedPointPlot;

  /* ---------- 3.3.2 response time analysis stepper ---------- */
  W['rta'] = function (c, o) {
    let tasks = (o.tasks || [{ C: 2, D: 8, T: 8 }, { C: 3, D: 11, T: 11 }, { C: 5, D: 15, T: 15 }]).map(t => Object.assign({ O: 0 }, t));
    let pol = o.policy || 'RM', custom = '', target = tasks.length - 1, shown = 1;
    const ctrl = el('div', { class: 'controls' }), body = el('div'), sum = el('div'), plotBox = el('div');
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; target = Math.min(target, tasks.length - 1); shown = 1; render(); }, { cols: ['C', 'D', 'T'], presets: o.presets });
    const ordIn = el('input', { type: 'text', placeholder: 'e.g. 3 1 2', style: { width: '90px' } });
    ordIn.addEventListener('change', () => { custom = ordIn.value; pol = 'FTP'; shown = 1; render(); });
    c.append(ed, el('div', { class: 'controls' }, el('label', null, 'Priorities ', seg(['RM', 'DM'], pol, v => { pol = v; ordIn.value = ''; shown = 1; render(); })), el('label', null, 'or custom order (highest first) ', ordIn)), ctrl, body, plotBox, sum);
    function render() {
      ctrl.innerHTML = ''; body.innerHTML = ''; sum.innerHTML = ''; plotBox.innerHTML = '';
      const order = pol === 'FTP' ? parseOrder(custom, tasks.length) : null;
      if (pol === 'FTP' && !order) { body.append(el('div', { class: 'muted' }, 'Custom order must list each task number once, e.g. "3 1 2".')); return; }
      const ranks = S().ftpRanks(tasks, pol, order);
      const hp = S().hpSets(ranks);
      const byRank = tasks.map((_, i) => i).sort((a, b) => ranks[a] - ranks[b]);
      ctrl.append(el('label', null, 'Analyse ', seg(tasks.map((_, i) => 'τ' + (i + 1)), 'τ' + (target + 1), v => { target = +v.slice(1) - 1; shown = 1; render(); })));
      const ti = tasks[target], H = hp[target];
      const res = S().rta(tasks, target, H, { full: true });
      const it = res.iters;
      body.append(el('p', { html: `Priority order: ${orderTex(byRank)}. Higher-priority tasks of ${T_(target)}: ${H.length ? H.map(T_).join(', ') : 'none (it is the highest)'}.` }));
      const lines = el('div', { class: 'info-panel' });
      const n = Math.min(shown, it.length);
      for (let k = 0; k < n; k++) {
        let s;
        if (k === 0) s = `w_0 = C_{${target + 1}} = ${it[0]}`;
        else {
          const w = it[k - 1];
          const terms = H.map(j => `\\lceil ${w}/${tasks[j].T}\\rceil\\cdot ${tasks[j].C}`).join(' + ');
          s = `w_{${k}} = ${ti.C}${H.length ? ' + ' + terms : ''} = ${it[k]}`;
          if (it[k] === it[k - 1]) s += `\\quad(= w_{${k - 1}}\\ \\Rightarrow\\ \\text{fixed point})`;
          else if (it[k] > ti.D) s += `\\quad(> D_{${target + 1}} = ${ti.D}\\ \\Rightarrow\\ \\text{stop: deadline miss})`;
        }
        lines.append(el('div', { html: tex(s) }));
        if (k > 0 && it[k] > ti.D) break;
      }
      body.append(lines);
      const exceeded = it.slice(0, n).some(w => w > ti.D);
      const done = n >= it.length || exceeded;
      if (!done) {
        const b = el('button', { class: 'btn small', type: 'button' }, 'Next iteration');
        b.addEventListener('click', () => { shown++; render(); });
        const all = el('button', { class: 'btn ghost small', type: 'button' }, 'Iterate to the end');
        all.addEventListener('click', () => { shown = it.length; render(); });
        body.append(el('div', { class: 'btn-row' }, b, all));
      } else {
        body.append(el('p', { html: res.converged && !exceeded ? `Fixed point reached: $r^1_{${target + 1}} = ${res.R}$ ${res.R <= ti.D ? '$\\le' : '$>'} D_{${target + 1}} = ${ti.D}$, so ${T_(target)} ${res.R <= ti.D ? '<b style="color:var(--ok)">meets</b>' : '<b style="color:var(--bad)">misses</b>'} its deadline.` : `The iterate exceeded $D_{${target + 1}}$: ${T_(target)} is <b style="color:var(--bad)">not schedulable</b> with this priority order.` }));
      }
      const Wf = t => ti.C + H.reduce((s, j) => s + Math.ceil(t / tasks[j].T) * tasks[j].C, 0);
      fixedPointPlot(plotBox, Wf, it.slice(0, n), { D: ti.D, fixed: done && res.converged ? res.R : null, name: 'r' });
      plotBox.append(el('div', { class: 'muted', style: { fontSize: '13px' }, html: 'Blue staircase: $W(t)=C_i+\\sum_{j\\in hp(i)}\\lceil t/T_j\\rceil C_j$ (work released by $\\tau_i$ and higher-priority tasks in $[0,t)$). Grey: $y=t$. Red: the iteration (cobweb). Orange: $D_i$. The response time is the first point where the staircase touches the diagonal.' }));
      // summary of all tasks
      const all = tasks.map((_, i) => S().rta(tasks, i, hp[i]));
      const tbl = el('table', { class: 'table' }, el('tr', null, el('th', null, 'task'), el('th', null, 'rank'), el('th', { html: tex('r^1_i') }), el('th', { html: tex('D_i') }), el('th', null, 'ok?')));
      tasks.forEach((t, i) => tbl.append(el('tr', null, el('td', { html: T_(i) }), el('td', null, ranks[i] + 1), el('td', { class: 'mono' }, all[i].R == null ? `> ${t.D}` : all[i].R), el('td', { class: 'mono' }, t.D), el('td', null, all[i].ok ? '✓' : '✗'))));
      const okAll = all.every(x => x.ok);
      sum.append(el('div', { class: 'eyebrow' }, 'All tasks (Theorem 29)'), el('div', { class: 'scroll-x' }, tbl),
        el('p', { html: S().isSynchronous(tasks) && S().deadlineClass(tasks) !== 'arbitrary' ? (okAll ? '<span class="badge ok">schedulable</span> every $r^1_i\\le D_i$.' : '<span class="badge bad">not schedulable</span> with this order.') : '<span class="badge warn">careful</span> Theorem 29 needs synchronous, constrained deadlines.' }));
      math(c);
    }
    render();
  };

  /* ---------- 3.3.3 Liu & Layland bound ---------- */
  W['ll-bound'] = function (c) {
    let tasks = [{ C: 1, D: 4, T: 4 }, { C: 1, D: 5, T: 5 }, { C: 2, D: 10, T: 10 }].map(t => Object.assign({ O: 0 }, t));
    const plotBox = el('div'), verdict = el('div'), mc = el('div');
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts.map(t => Object.assign(t, { D: t.T, O: 0 })); render(); }, { cols: ['C', 'T'], implicit: true });
    function render() {
      plotBox.innerHTML = ''; verdict.innerHTML = '';
      const n = tasks.length, U = S().utilisation(tasks), B = S().llBound(n);
      const pts = []; for (let k = 1; k <= 12; k++) pts.push([k, S().llBound(k)]);
      RT.plot(plotBox, [{ pts, color: 'var(--accent)' }, { pts: [[1, Math.LN2], [12, Math.LN2]], color: 'var(--muted)', dash: '4 4', width: 1.5 }, { pts: [[1, 1], [12, 1]], color: 'var(--bad)', dash: '2 3', width: 1 }],
        { xmin: 1, xmax: 12, ymin: 0.6, ymax: 1.05, h: 200, xlabel: 'n', marks: [{ x: n, y: Math.min(U, 1.05), color: U <= B ? 'var(--ok)' : U <= 1 ? 'var(--warn, #c80)' : 'var(--bad)', label: 'your U' }] });
      const all = S().rtaAll(tasks, 'RM');
      const exact = all.every(x => x.ok);
      verdict.innerHTML = `<p>$n=${n}$, $U(\\tau)=${U.toFixed(4)}$, bound $n(\\sqrt[n]{2}-1)=${B.toFixed(4)}$. ` +
        (U <= B ? '<span class="badge ok">U ≤ bound</span> RM-schedulable for sure (Theorem 33).' : U <= 1 ? '<span class="badge warn">bound < U ≤ 1</span> the test is <b>inconclusive</b>: we must run the exact test.' : '<span class="badge bad">U > 1</span> not schedulable by anything (Lemma 14).') +
        `</p><p>Exact answer from response-time analysis: ${exact ? '<b style="color:var(--ok)">RM-schedulable</b>' : '<b style="color:var(--bad)">not RM-schedulable</b>'} (r = ${all.map(x => x.R == null ? '∞' : x.R).join(', ')}).</p>`;
      math(verdict);
    }
    const btn = el('button', { class: 'btn small', type: 'button' }, 'Run the experiment (3 000 random sets)');
    btn.addEventListener('click', () => {
      mc.innerHTML = '';
      const bins = []; for (let u = 0.5; u <= 1.0001; u += 0.05) bins.push(+u.toFixed(2));
      const periods = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 20];
      const pts = [];
      bins.forEach(u => {
        let ok = 0, tot = 0;
        for (let k = 0; k < 250 && tot < 250; k++) {
          let rest = u; const us = [];
          for (let i = 1; i < 3; i++) { const nx = rest * Math.pow(Math.random(), 1 / (3 - i)); us.push(rest - nx); rest = nx; }
          us.push(rest);
          const ts = us.map(x => { const T = periods[Math.floor(Math.random() * periods.length)]; return { O: 0, C: Math.max(1, Math.round(x * T)), T, D: T }; });
          ts.forEach(t => { t.D = t.T; });
          const U = S().utilisation(ts);
          if (Math.abs(U - u) > 0.03 || U > 1) continue;
          tot++; if (S().rtaAll(ts, 'RM').every(x => x.ok)) ok++;
        }
        if (tot) pts.push([u, ok / tot]);
      });
      RT.plot(mc, [{ pts, color: 'var(--accent)' }, { pts: [[S().llBound(3), 0], [S().llBound(3), 1]], color: 'var(--ok)', dash: '4 3', width: 1.5 }], { xmin: 0.5, xmax: 1, ymin: 0, ymax: 1.05, h: 200, xlabel: 'U(τ)' });
      mc.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Fraction of random 3-task implicit-deadline synchronous sets that RM schedules, by utilisation. Green line: the n = 3 bound (0.7798). Left of it the curve is always at 1 (a theorem); right of it the answer depends on the periods.'));
    });
    c.append(ed, plotBox, verdict, el('div', { class: 'btn-row' }, btn), mc);
    render();
  };

  /* ---------- busy period λ / L ---------- */
  W['busy-period'] = function (c, o) {
    let tasks = (o.tasks || [{ C: 52, D: 110, T: 100 }, { C: 52, D: 154, T: 140 }]).map(t => Object.assign({ O: 0 }, t));
    const name = o.name || '\\lambda';
    const box = el('div'), plotBox = el('div');
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts.map(t => Object.assign(t, { O: 0 })); render(); }, { cols: ['C', 'D', 'T'], presets: o.presets });
    function render() {
      box.innerHTML = ''; plotBox.innerHTML = '';
      const U = S().utilisation(tasks);
      if (U > 1) { box.append(el('p', { html: `$U(\\tau)=${U.toFixed(3)}>1$: the processor never becomes idle, the iteration diverges and there is no busy-period end. (The system is infeasible anyway.)` })); math(box); return; }
      const bp = S().busyPeriod(tasks);
      const it = bp.iters;
      const lines = it.map((w, k) => k === 0 ? `w_0=\\sum_i C_i=${w}` : `w_{${k}}=` + tasks.map(t => `\\lceil ${it[k - 1]}/${t.T}\\rceil\\cdot${t.C}`).join('+') + `=${w}` + (w === it[k - 1] ? '\\ \\checkmark' : ''));
      box.append(el('div', { class: 'info-panel' }, ...lines.map(s => el('div', { html: tex(s) }))));
      const res = S().simulate(tasks, { policy: 'EDF', horizon: Math.min(400, bp.L + 6) });
      const idle = S().idlePoints(res).filter(x => x > 0);
      box.append(el('p', { html: `$${name} = ${bp.L}$. Check against a simulation of the synchronous schedule: the first idle point after $0$ is at $t=${idle[0]}$ ${idle[0] === bp.L ? '✓' : ''}. Any work-conserving scheduler gives the same idle points (Lemma 27), so this holds for every FTP order and for EDF.` }));
      fixedPointPlot(plotBox, t => tasks.reduce((s, tk) => s + Math.ceil(t / tk.T) * tk.C, 0), it, { fixed: bp.L, name: name === '\\lambda' ? 'λ' : 'L' });
      plotBox.append(el('div', { class: 'muted', style: { fontSize: '13px' }, html: 'Staircase: $\\sum_i\\lceil t/T_i\\rceil C_i$, the work released in $[0,t)$. The busy period ends at the first $t>0$ where the processor has caught up with all released work.' }));
      math(box); math(plotBox);
    }
    c.append(ed, box, plotBox);
    render();
  };

  /* ---------- 3.6 S_n and feasibility intervals ---------- */
  W['sn-timeline'] = function (c, o) {
    let tasks = (o.tasks || [{ O: 0, C: 7, D: 10, T: 10 }, { O: 0, C: 1, D: 16, T: 16 }, { O: 4, C: 3, D: 15, T: 15 }]).map(t => Object.assign({ O: 0 }, t));
    const pic = el('div'), info = el('div');
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; render(); }, { random: false, presets: { 'System 47': [{ O: 0, C: 7, D: 10, T: 10 }, { O: 0, C: 1, D: 16, T: 16 }, { O: 4, C: 3, D: 15, T: 15 }], 'System 113': [{ O: 10, C: 1, D: 2, T: 3 }, { O: 5, C: 2, D: 5, T: 5 }, { O: 0, C: 3, D: 10, T: 15 }], 'Fig 3.6 shape': [{ O: 6, C: 1, D: 6, T: 6 }, { O: 4, C: 1, D: 7, T: 7 }, { O: 2, C: 1, D: 6, T: 6 }, { O: 0, C: 1, D: 5, T: 5 }] } });
    function render() {
      pic.innerHTML = ''; info.innerHTML = '';
      const order = tasks.map((_, i) => i);
      const Sv = S().startS(tasks, order);
      const n = tasks.length, Sn = Sv[n - 1], P = S().hyperperiod(tasks), Om = S().maxOffset(tasks);
      const X = Math.max(Sn, Om) + Math.max(...tasks.map(t => t.T)) + 2;
      const w = 640, L = 40, rowH = 30, h = n * rowH + 30;
      const x = t => L + (t / X) * (w - L - 10);
      const svg = sv('svg', { class: 'gantt', viewBox: `0 0 ${w} ${h}`, width: '100%', style: `max-width:${w}px` });
      tasks.forEach((t, i) => {
        const y = 14 + i * rowH;
        svg.append(sv('text', { x: 6, y: y + 4, 'font-size': 13, 'font-style': 'italic' }, 'τ' + (i + 1)));
        svg.append(sv('line', { x1: x(t.O), x2: x(X), y1: y, y2: y, stroke: taskColor(i), 'stroke-width': 2 }));
        for (let r = t.O; r <= X; r += t.T) svg.append(sv('line', { x1: x(r), x2: x(r), y1: y - 6, y2: y + 6, stroke: taskColor(i), 'stroke-width': 2 }));
        svg.append(sv('circle', { cx: x(Sv[i]), cy: y, r: 8, fill: 'none', stroke: 'var(--bad)', 'stroke-width': 2 }));
        svg.append(sv('text', { x: x(Sv[i]) + 10, y: y - 6, 'font-size': 11, fill: 'var(--bad)' }, 'S' + (i + 1) + '=' + Sv[i]));
        if (i > 0) svg.append(sv('line', { x1: x(Sv[i - 1]), x2: x(Sv[i - 1]), y1: y - rowH + 8, y2: y, stroke: 'var(--muted)', 'stroke-dasharray': '2 3' }));
      });
      const ya = n * rowH + 8;
      svg.append(sv('line', { class: 'axis', x1: L, x2: w - 10, y1: ya, y2: ya }));
      for (let t = 0; t <= X; t += Math.max(1, Math.round(X / 12))) svg.append(sv('text', { class: 'tick', x: x(t), y: ya + 14, 'text-anchor': 'middle' }, t));
      pic.append(svg);
      // periodicity check by simulation (priorities = index order)
      const H = Math.min(2000, Sn + 2 * P);
      const res = S().simulate(tasks, { policy: 'FTP', horizon: H });
      let periodic = res.misses.length === 0 && H === Sn + 2 * P;
      if (periodic) for (let t = Sn; t < Sn + P; t++) { const a = res.slots[t][0], b = res.slots[t + P][0]; if ((a === null) !== (b === null) || (a !== null && res.jobs[a].task !== res.jobs[b].task)) { periodic = false; break; } }
      const sTxt = Sv.map((v, i) => i === 0 ? `S_1=O_1=${v}` : `S_{${i + 1}}=O_{${i + 1}}+\\left\\lceil\\frac{(S_{${i}}-O_{${i + 1}})^+}{T_{${i + 1}}}\\right\\rceil T_{${i + 1}}=${tasks[i].O}+\\left\\lceil\\frac{${Math.max(0, Sv[i - 1] - tasks[i].O)}}{${tasks[i].T}}\\right\\rceil ${tasks[i].T}=${v}`);
      info.innerHTML = `<div class="info-panel">${sTxt.map(s => '<div>' + tex(s) + '</div>').join('')}</div>` +
        `<p>$P=${P}$, $O_{\\max}=${Om}$. Feasibility interval of Corollary 46: $[0,S_n+P)=[0,${Sn + P})$, length ${Sn + P}. Leung–Merrill (Theorem 44) simulates up to $O_{\\max}+2P=${Om + 2 * P}$.</p>` +
        (S().deadlineClass(tasks) === 'arbitrary' ? '<p><span class="badge warn">note</span> Theorem 45 assumes constrained deadlines.</p>' : '') +
        `<p>Simulation with ${orderTex(order)}: ${res.misses.length ? `<b style="color:var(--bad)">deadline miss at t=${res.misses[0].t}</b>, so the theorem's hypothesis (feasible) fails.` : periodic ? `no miss, and the schedule on $[${Sn},${Sn + P})$ repeats exactly on $[${Sn + P},${Sn + 2 * P})$ ✓ (periodic from $S_n$ with period $P$).` : 'window too long to check here.'}</p>`;
      math(info);
    }
    c.append(ed, pic, info, el('p', { class: 'muted', style: { fontSize: '13px' } }, 'Priorities follow the task numbering (τ1 highest). Ticks are releases, red circles are the S_i: the first release of τ_i at or after S_{i−1}.'));
    render();
  };

  /* ---------- 3.7.1 Audsley ---------- */
  W['audsley'] = function (c, o) {
    const presets = {
      'System 48': [{ O: 10, C: 1, D: 12, T: 12 }, { O: 0, C: 6, D: 12, T: 12 }, { O: 0, C: 3, D: 8, T: 8 }],
      'System 113 (Ex. 13)': [{ O: 10, C: 1, D: 2, T: 3 }, { O: 5, C: 2, D: 5, T: 5 }, { O: 0, C: 3, D: 10, T: 15 }],
      'System 111 (Ex. 9–10)': [{ C: 3, D: 5, T: 5 }, { C: 2, D: 8, T: 9 }, { C: 1, D: 4, T: 11 }],
    };
    let tasks = presets[o.preset || 'System 48'].map(t => Object.assign({ O: 0 }, t));
    const out = el('div'), detail = el('div'), orders = el('div');
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { random: false, presets });
    function run() {
      out.innerHTML = ''; detail.innerHTML = ''; orders.innerHTML = '';
      const a = S().audsley(tasks);
      let sims = 0;
      const list = el('div');
      a.steps.forEach(stp => {
        const row = el('div', { class: 'info-panel', style: { marginBottom: '6px' } });
        row.append(el('div', { html: `<b>Level ${stp.level}</b> (lowest free priority) — candidates ${stp.remaining.map(T_).join(', ')}` }));
        const btns = el('div', { class: 'btn-row' });
        stp.tried.forEach(tr => {
          sims++;
          const b = el('button', { class: 'btn small ' + (tr.viable ? '' : 'ghost'), type: 'button', style: { borderColor: tr.viable ? 'var(--ok)' : 'var(--bad)' }, html: `${T_(tr.task)} ${tr.viable ? '✓ viable' : '✗ misses at t=' + tr.missAt}` });
          b.addEventListener('click', () => {
            detail.innerHTML = '';
            const v = S().lowestViable(tasks, stp.remaining, tr.task);
            detail.append(el('div', { class: 'eyebrow' }, `Test: τ${tr.task + 1} lowest among {${stp.remaining.map(i => 'τ' + (i + 1)).join(', ')}}; the others above it, deadlines soft`));
            detail.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, `Rows are renumbered within the subset: row k = ${stp.remaining.map((i, k) => `τ${k + 1}→τ${i + 1}`).join(', ')}.`));
            RT.gantt.player(detail, v.res, { start: v.res.horizon });
          });
          btns.append(b);
        });
        row.append(btns);
        list.append(row);
        math(row);
      });
      out.append(list);
      out.append(el('p', { html: a.order ? `Result: ${orderTex(a.order)} is a feasible FTP assignment. Simulations run: <b>${sims}</b> (worst case $n(n+1)/2=${tasks.length * (tasks.length + 1) / 2}$) instead of $n!=${[...Array(tasks.length).keys()].reduce((p, k) => p * (k + 1), 1)}$.` : `<b style="color:var(--bad)">No lowest-priority viable task</b> at some level ⇒ by Theorem 50 no FTP assignment is feasible. Simulations run: ${sims}.` }));
      if (tasks.length <= 5) {
        const b = el('button', { class: 'btn ghost small', type: 'button' }, `Check all ${[...Array(tasks.length).keys()].reduce((p, k) => p * (k + 1), 1)} priority orders (brute force)`);
        b.addEventListener('click', () => {
          orders.innerHTML = '';
          const all = S().allOrders(tasks);
          const rm = S().ftpRanks(tasks, 'RM'), dm = S().ftpRanks(tasks, 'DM');
          const toOrder = r => tasks.map((_, i) => i).sort((x, y) => r[x] - r[y]).join();
          const tbl = el('table', { class: 'table' }, el('tr', null, el('th', null, 'order (highest first)'), el('th', null, 'feasible?'), el('th', null, '')));
          all.forEach(x => tbl.append(el('tr', null, el('td', { html: orderTex(x.order) }), el('td', null, x.feasible ? '✓' : `✗ (miss τ${x.firstMiss.task + 1} at ${x.firstMiss.t})`),
            el('td', { class: 'muted' }, [x.order.join() === toOrder(rm) ? 'RM' : '', x.order.join() === toOrder(dm) ? 'DM' : '', a.order && x.order.join() === a.order.join() ? 'Audsley' : ''].filter(Boolean).join(' · ')))));
          orders.append(el('div', { class: 'scroll-x' }, tbl));
          math(orders);
        });
        out.append(el('div', { class: 'btn-row' }, b));
      }
      out.append(el('p', { class: 'muted', style: { fontSize: '13px' } }, 'Click a candidate to see the simulation that decided it (over a feasibility interval of the subset).'));
      math(out);
    }
    c.append(ed, out, orders, detail);
    run();
  };
})();
