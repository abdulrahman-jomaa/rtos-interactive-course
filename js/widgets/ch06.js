/* Part III widgets (Chapters 6, 7, 8 and the Chapter 17 exercises): multiprocessor scheduling. */
(function () {
  'use strict';
  const { el, seg, tex, math, taskColor } = RT.ui;
  const S = () => RT.sched;
  const W = RT.widgets = RT.widgets || {};
  const { sv, st } = RT.wkit;
  const T_ = i => tex('\\tau_{' + (i + 1) + '}');
  const P_ = p => tex('\\pi_{' + (p + 1) + '}');
  const setTex = idx => tex('\\{' + idx.map(i => '\\tau_{' + (i + 1) + '}').join(',') + '\\}');
  const norm = ts => ts.map(t => Object.assign({ O: 0 }, t, t.D == null ? { D: t.T } : {}));
  const capH = (ts, cap) => Math.min(cap || 240, S().hyperperiod(ts));
  const mSelect = (vals, init, cb) => { const s = el('select', null, ...vals.map(k => el('option', { value: k, selected: k === init }, k))); s.addEventListener('change', () => cb(+s.value)); return s; };

  function partitionText(ts, assign, m) {
    const parts = [];
    for (let p = 0; p < m; p++) {
      const idx = ts.map((_, i) => i).filter(i => assign[i] === p);
      const u = idx.reduce((s, i) => s + ts[i].C / ts[i].T, 0);
      parts.push(P_(p) + ': ' + (idx.length ? setTex(idx) : '∅') + ` <span class="muted">(U = ${u.toFixed(3)})</span>`);
    }
    const out = ts.map((_, i) => i).filter(i => assign[i] < 0);
    if (out.length) parts.push(`<span style="color:var(--bad)">not placed: ${setTex(out)}</span>`);
    return parts.join(' · ');
  }

  /* ---------- generic multiprocessor demo with variants ---------- */
  // opts: {tasks, m, variants:[{label, policy, order, partition ('FFD'|array), assign, tasks, m, k}], horizon, editable, presets, implicit, view}
  W['mp-demo'] = function (c, o) {
    let tasks = norm(o.tasks);
    const variants = o.variants;
    let vi = o.initial || 0, view = o.view || 'processors';
    const stats = el('div', { class: 'stats' }), note = el('div', { class: 'muted', style: { fontSize: '14px', margin: '4px 0' } }), out = el('div');
    if (o.editable) {
      const ed = el('div');
      RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { presets: o.presets, random: false, implicit: o.implicit, cols: o.implicit ? ['C', 'T'] : ['C', 'D', 'T'], max: 8 });
      c.append(ed);
    }
    const ctl = el('div', { class: 'controls' });
    if (variants.length > 1) ctl.append(el('label', null, 'Scheduler ', seg(variants.map(v => v.label), variants[vi].label, v => { vi = variants.findIndex(x => x.label === v); run(); })));
    ctl.append(el('label', null, 'Rows ', seg(['processors', 'tasks'], view, v => { view = v; run(); })));
    c.append(ctl, stats, note, out);
    function run() {
      const v = variants[vi];
      const ts = v.tasks ? norm(v.tasks) : tasks;
      const m = v.m || o.m || 2;
      const H = o.horizon || capH(ts, 120);
      const opts = { policy: v.policy, order: v.order, m, horizon: H, assign: v.assign || 'home' };
      let txt = '';
      if (v.partition) {
        let assign = v.partition;
        if (assign === 'FFD') { const b = S().binPack(ts, m, { fit: 'first', test: v.policy === 'RM' ? 'RM-LL' : 'EDF' }); assign = b.assign; txt = 'FFD partition: '; }
        else txt = 'Partition: ';
        opts.partition = assign;
        txt += partitionText(ts, assign, m);
      }
      if (v.policy === 'EDFk') {
        const tbl = S().edfkTable(ts); const k = v.k || tbl.kMin;
        opts.top = tbl.rows[k - 1].top;
        txt = `EDF<sup>(${k})</sup>: top priority for ` + (opts.top.length ? setTex(opts.top) : '∅ (plain global EDF)');
      }
      const res = S().simulate(ts, opts);
      stats.innerHTML = ''; out.innerHTML = '';
      const mig = S().migrations(res);
      stats.append(st(S().utilisation(ts).toFixed(3), 'U(τ)'), st(m, 'processors m'),
        st(res.misses.length ? 'miss at t=' + res.misses[0].t + ' (' + 'τ' + (res.misses[0].task + 1) + ')' : 'none', `deadline misses in [0,${H}]`),
        st(mig.length, 'migrations'), st(S().preemptions(res), 'preemptions'));
      const migTxt = mig.length ? ' Migrations: ' + mig.slice(0, 6).map(x => `${tex('J_{' + (x.task + 1) + ',' + res.jobs[x.job].k + '}')} ${P_(x.from)}→${P_(x.to)} at t=${x.t}`).join(', ') + (mig.length > 6 ? ', …' : '') + '.' : '';
      note.innerHTML = txt + migTxt;
      RT.gantt.player(out, res, { start: o.start != null ? o.start : H, view: view === 'processors' ? 'cpu' : 'task' });
      math(note);
    }
    run();
  };

  /* ---------- 6.2.2: identical / uniform / unrelated ---------- */
  W['platforms'] = function (c) {
    let kind = 'uniform';
    const out = el('div');
    const data = {
      identical: { note: 'All processors have the same capacity.', s: [[1, 1, 1], [1, 1, 1]] },
      uniform: { note: R => 'Each processor has its own speed s_j, the same for every job.', s: [[1, 2, 0.5], [1, 2, 0.5]] },
      unrelated: { note: 'The rate depends on the pair (job, processor).', s: [[1, 2, 0.5], [2, 0.5, 1]] },
    };
    const e = [6, 6];
    c.append(el('div', { class: 'controls' }, el('label', null, 'Platform ', seg(['identical', 'uniform', 'unrelated'], kind, v => { kind = v; render(); }))), out);
    function render() {
      out.innerHTML = '';
      const d = data[kind];
      const tbl = el('table', { class: 'table' }, el('tr', null, el('th', null, 'job (work = 6 units)'), ...[0, 1, 2].map(p => el('th', { html: P_(p) + ': rate → time to finish' }))));
      [0, 1].forEach(i => tbl.append(el('tr', null, el('td', { html: tex('J_' + (i + 1)) }), ...[0, 1, 2].map(p => el('td', { class: 'mono' }, `rate ${d.s[i][p]} → ${e[i] / d.s[i][p]} units`)))));
      out.append(el('div', { class: 'scroll-x' }, tbl), el('p', { class: 'muted', style: { fontSize: '14px' } },
        kind === 'identical' ? 'Definition 68: every processor executes one unit of work per time unit.' :
          kind === 'uniform' ? 'Definition 69: π_j has capacity s_j; running t units on it executes s_j × t units of work, for any job. Same column ⇒ same rate.' :
            'Definition 70: the rate s_{i,j} depends on the job and the processor. J1 is fastest on π2, J2 is fastest on π1. Identical ⊂ Uniform ⊂ Unrelated.'));
      math(out);
    }
    render();
  };

  /* ---------- incomparability lab: all partitions vs all global priority orders ---------- */
  W['incomparable'] = function (c, o) {
    const presets = o.presets;
    let key = o.initial || Object.keys(presets)[0];
    const sel = seg(Object.keys(presets), key, v => { key = v; run(); });
    const box = el('div'), view = el('div');
    c.append(el('div', { class: 'controls' }, el('label', null, 'System ', sel)), box, view);
    function show(title, res) {
      view.innerHTML = '';
      view.append(el('div', { style: { fontWeight: 600, margin: '8px 0 4px' }, html: title }));
      RT.gantt.player(view, res, { start: res.horizon, view: 'cpu' });
      math(view);
    }
    function run() {
      box.innerHTML = ''; view.innerHTML = '';
      const p = presets[key], ts = norm(p.tasks), m = p.m || 2, n = ts.length, H = capH(ts, 400);
      const local = p.local || 'EDF';
      // partitions up to renaming of processors: canonical assignments (first task on π1, ...)
      const parts = [];
      (function rec(i, a, used) {
        if (i === n) { parts.push(a.slice()); return; }
        for (let q = 0; q <= Math.min(used, m - 1); q++) { a[i] = q; rec(i + 1, a, Math.max(used, q + 1)); }
      })(0, [], 0);
      const pr = parts.map(a => {
        const res = S().simulate(ts, { policy: local, m, horizon: H, partition: a });
        return { a, res, ok: !res.misses.length };
      });
      const orders = S().permutations(ts.map((_, i) => i)).map(ord => {
        const res = S().simulate(ts, { policy: 'FTP', order: ord, m, horizon: H, assign: 'home' });
        return { ord, res, ok: !res.misses.length };
      });
      const gedf = S().simulate(ts, { policy: 'EDF', m, horizon: H, assign: 'home' });
      const t1 = el('table', { class: 'table' }, el('tr', null, el('th', null, 'partition (local ' + local + ')'), el('th', null, 'result')));
      pr.forEach(x => {
        const tr = el('tr', { style: { cursor: 'pointer' } }, el('td', { html: partitionText(ts, x.a, m) }), el('td', { style: { color: x.ok ? 'var(--ok)' : 'var(--bad)' } }, x.ok ? '✓ feasible' : `✗ miss at ${x.res.misses[0].t}`));
        tr.addEventListener('click', () => show('Partitioned ' + local + ': ' + partitionText(ts, x.a, m), x.res));
        t1.append(tr);
      });
      const t2 = el('table', { class: 'table' }, el('tr', null, el('th', null, 'global priority order'), el('th', null, 'result')));
      orders.forEach(x => {
        const tr = el('tr', { style: { cursor: 'pointer' } }, el('td', { html: RT.wkit.orderTex(x.ord) }), el('td', { style: { color: x.ok ? 'var(--ok)' : 'var(--bad)' } }, x.ok ? '✓ feasible' : `✗ miss at ${x.res.misses[0].t}`));
        tr.addEventListener('click', () => show('Global FTP ' + RT.wkit.orderTex(x.ord), x.res));
        t2.append(tr);
      });
      const tr = el('tr', { style: { cursor: 'pointer' } }, el('td', null, 'global EDF'), el('td', { style: { color: gedf.misses.length ? 'var(--bad)' : 'var(--ok)' } }, gedf.misses.length ? `✗ miss at ${gedf.misses[0].t}` : '✓ feasible'));
      tr.addEventListener('click', () => show('Global EDF', gedf)); t2.append(tr);
      const nP = pr.filter(x => x.ok).length, nG = orders.filter(x => x.ok).length;
      box.append(el('div', { class: 'stats' }, st(S().utilisation(ts).toFixed(3), 'U(τ)'), st(`${nP} / ${pr.length}`, 'feasible partitions'), st(`${nG} / ${orders.length}`, 'feasible global orders')),
        el('div', { class: 'muted', style: { fontSize: '13px' } }, `Synchronous periodic case simulated over [0, ${H}) on m = ${m} processors. Click any row to see its schedule.`),
        el('div', { class: 'grid2' }, el('div', { class: 'scroll-x' }, t1), el('div', { class: 'scroll-x', style: { maxHeight: '320px', overflowY: 'auto' } }, t2)));
      math(box);
      const first = pr.find(x => x.ok) || orders.find(x => x.ok);
      if (first) first.a ? show('Partitioned ' + local + ': ' + partitionText(ts, first.a, m), first.res) : show('Global FTP ' + RT.wkit.orderTex(first.ord), first.res);
    }
    run();
  };

  /* ---------- 7.1: bin-packing heuristics, step by step ---------- */
  W['bin-packing'] = function (c, o) {
    const presets = {
      'Figure 7.1': { m: 4, tasks: [75, 70, 60, 50, 35, 20, 10].map(u => ({ C: u, T: 100 })) },
      'System 118 (m = 3)': { m: 3, tasks: [[1, 5], [3, 12], [1, 10], [5, 20], [2, 10], [5, 20], [25, 30], [1, 20]].map(([C, T]) => ({ C, T })) },
      'RM worst case (m = 3)': { m: 3, tasks: [42, 42, 42, 42].map(C => ({ C, T: 100 })), test: 'RM-LL' },
      'System 77 (m = 2)': { m: 2, tasks: [[2, 3], [3, 4], [4, 12], [3, 12]].map(([C, T]) => ({ C, T })) },
    };
    let pk = o.preset || Object.keys(presets)[0];
    let tasks = norm(presets[pk].tasks), m = presets[pk].m, fit = o.fit || 'first', sort = 'dec', test = presets[pk].test || 'EDF', step = 0, result;
    const ed = el('div'), ctl = el('div', { class: 'controls' }), ctl2 = el('div', { class: 'btn-row' }), pic = el('div'), log = el('div', { class: 'info-panel' }), sim = el('div');
    let editor;
    const mBox = el('span');
    function buildCtl() {
      ctl.innerHTML = ''; mBox.innerHTML = '';
      mBox.append(mSelect([1, 2, 3, 4, 5, 6], m, v => { m = v; reset(); }));
      ctl.append(el('label', null, 'm ', mBox),
        el('label', null, 'Fit ', seg(['first', 'best', 'worst', 'next'], fit, v => { fit = v; reset(); })),
        el('label', null, 'Order ', seg(['dec', 'inc', 'none'], sort, v => { sort = v; reset(); })),
        el('label', null, 'Processor test ', seg(['EDF', 'RM-LL'], test, v => { test = v; reset(); })));
    }
    const presetSel = el('select', null, ...Object.keys(presets).map(k => el('option', { value: k, selected: k === pk }, k)));
    presetSel.addEventListener('change', () => { pk = presetSel.value; const p = presets[pk]; tasks = norm(p.tasks); m = p.m; test = p.test || 'EDF'; editor.set(tasks); buildCtl(); reset(); });
    editor = RT.taskEditor(ed, tasks, ts => { tasks = ts.map(t => Object.assign(t, { D: t.T })); reset(); }, { cols: ['C', 'T'], implicit: true, random: false, max: 8 });
    const bStep = el('button', { class: 'btn small', type: 'button' }, 'Place next task'), bAll = el('button', { class: 'btn ghost small', type: 'button' }, 'Place all'), bReset = el('button', { class: 'btn ghost small', type: 'button' }, 'Reset');
    bStep.addEventListener('click', () => { if (step < result.steps.length) { step++; render(); } });
    bAll.addEventListener('click', () => { step = result.steps.length; render(); });
    bReset.addEventListener('click', () => { step = 0; render(); });
    ctl2.append(bStep, bAll, bReset);
    c.append(el('div', { class: 'controls' }, el('label', null, 'Example ', presetSel)), ed, ctl, el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Fit rules (§7.1.1): first = first processor where it fits · best = fitting processor with the MAXIMUM load · worst = fitting processor with the MINIMUM load · next = current processor, else move on (never back). Test "RM-LL" admits a processor while U ≤ n(2^{1/n} − 1).'), ctl2, pic, log, sim);
    buildCtl();
    function reset() { result = S().binPack(tasks, m, { fit, sort, test }); step = 0; render(); }
    function render() {
      pic.innerHTML = ''; log.innerHTML = ''; sim.innerHTML = '';
      const placed = result.steps.slice(0, step);
      const bins = Array.from({ length: m }, () => []);
      placed.forEach(s => { if (s.chosen >= 0) bins[s.chosen].push(s.task); });
      // SVG bars
      const w = Math.max(260, 70 + m * 90), h = 240, B = 26, Tp = 10, L = 40;
      const Y = u => h - B - u * (h - B - Tp) / 1.0;
      const svg = sv('svg', { class: 'gantt', viewBox: `0 0 ${w} ${h}`, width: '100%', style: `max-width:${w}px` });
      [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(u => { svg.append(sv('line', { class: 'grid', x1: L, x2: w - 8, y1: Y(u), y2: Y(u) })); svg.append(sv('text', { class: 'tick', x: L - 6, y: Y(u) + 4, 'text-anchor': 'end' }, u.toFixed(1))); });
      for (let p = 0; p < m; p++) {
        const x = L + 12 + p * 90;
        let acc = 0;
        bins[p].forEach(i => {
          const u = tasks[i].C / tasks[i].T;
          svg.append(sv('rect', { x, y: Y(acc + u), width: 60, height: Y(acc) - Y(acc + u), fill: taskColor(i), stroke: '#fff', 'stroke-width': 1 }));
          if (Y(acc) - Y(acc + u) > 13) svg.append(sv('text', { class: 'blk-lbl', x: x + 30, y: (Y(acc) + Y(acc + u)) / 2 + 4, 'text-anchor': 'middle' }, 'τ' + (i + 1)));
          acc += u;
        });
        const cap = test === 'RM-LL' ? S().llBound(Math.max(1, bins[p].length)) : 1;
        svg.append(sv('line', { x1: x - 4, x2: x + 64, y1: Y(cap), y2: Y(cap), stroke: '#d9480f', 'stroke-width': 2, 'stroke-dasharray': '5 3' }));
        svg.append(sv('text', { class: 'tick', x: x + 30, y: h - 8, 'text-anchor': 'middle' }, 'π' + (p + 1) + ' · ' + acc.toFixed(2)));
      }
      pic.append(svg);
      // log
      const lines = placed.map(s => {
        const tried = s.tried.map(x => `${P_(x.p)} (load ${x.load.toFixed(2)}) ${x.fits ? 'fits' : 'no'}`).join(', ');
        return `${T_(s.task)} (U = ${s.u.toFixed(3)}): ${tried} ⇒ ` + (s.chosen >= 0 ? `<b>${P_(s.chosen)}</b>` : '<b style="color:var(--bad)">no processor: partitioning fails</b>');
      });
      const nextS = result.steps[step];
      log.innerHTML = (lines.length ? lines.map((l, i) => `${i + 1}. ${l}`).join('<br>') : 'Press “Place next task”.') + (nextS ? `<div class="muted" style="margin-top:6px">Next: ${T_(nextS.task)}</div>` : '');
      if (step === result.steps.length) {
        if (result.ok) {
          sim.append(el('div', { style: { fontWeight: 600, margin: '8px 0 4px' } }, `Every task placed. Partitioned ${test === 'RM-LL' ? 'RM' : 'EDF'} schedule of the synchronous periodic case:`));
          const H = capH(tasks, 120);
          const res = S().simulate(tasks, { policy: test === 'RM-LL' ? 'RM' : 'EDF', m, partition: result.assign, horizon: H });
          sim.append(el('div', { class: 'stats' }, st(res.misses.length ? 'miss at ' + res.misses[0].t : 'none', `misses in [0,${H}]`), st(0, 'migrations (partitioned)')));
          RT.gantt.player(sim, res, { start: H, view: 'cpu', info: false });
        } else sim.append(el('div', { style: { color: 'var(--bad)', fontWeight: 600 } }, 'The heuristic failed on this platform. Try another fit rule or order, or one more processor.'));
      }
      math(log); math(sim);
    }
    reset();
  };

  /* ---------- 8.1.1: no online optimal scheduler (Theorem 80), as a game against an adversary ---------- */
  function solve(jobs, m, t0, rem0, H) {
    const memo = new Map();
    function rec(t, rem) {
      if (rem.every(x => x === 0)) return [];
      if (t >= H) return null;
      for (let i = 0; i < jobs.length; i++) if (rem[i] > 0 && (t >= jobs[i].d || rem[i] > jobs[i].d - t)) return null;
      const k = t + ':' + rem.join(',');
      if (memo.has(k)) return memo.get(k);
      const act = jobs.map((j, i) => i).filter(i => jobs[i].r <= t && rem[i] > 0);
      const size = Math.min(m, act.length);
      const subsets = [];
      (function comb(s, a) { if (a.length === size) { subsets.push(a.slice()); return; } for (let x = s; x < act.length; x++) { a.push(act[x]); comb(x + 1, a); a.pop(); } })(0, []);
      let ans = null;
      for (const sub of subsets) {
        const r2 = rem.slice(); sub.forEach(i => r2[i]--);
        const rest = rec(t + 1, r2);
        if (rest) { ans = [sub].concat(rest); break; }
      }
      memo.set(k, ans);
      return ans;
    }
    return rec(t0, rem0);
  }
  function jobGrid(jobs, sched, H, cut) {
    const tbl = el('table', { class: 'table mono', style: { textAlign: 'center' } }, el('tr', null, el('th'), ...Array.from({ length: H }, (_, t) => el('th', null, t))));
    for (let p = 0; p < 2; p++) {
      const tr = el('tr', null, el('th', { html: P_(p) }));
      for (let t = 0; t < H; t++) {
        const j = sched[t] && sched[t][p];
        tr.append(el('td', { style: j != null ? { background: taskColor(j), color: '#fff', fontWeight: 600, borderLeft: t === cut ? '3px solid var(--bad)' : '' } : { borderLeft: t === cut ? '3px solid var(--bad)' : '' } }, j != null ? jobs[j].name : ''));
      }
      tbl.append(tr);
    }
    return el('div', { class: 'scroll-x' }, tbl);
  }
  W['online-adversary'] = function (c) {
    const base = [{ name: 'J1', r: 0, e: 2, d: 4 }, { name: 'J2', r: 0, e: 2, d: 4 }, { name: 'J3', r: 0, e: 4, d: 8 }];
    const pairs = { 'J1 + J2': [0, 1], 'J1 + J3': [0, 2], 'J2 + J3': [1, 2] };
    let s0 = 'J1 + J3', s1 = 'J1 + J3';
    const out = el('div');
    const go = el('button', { class: 'btn small', type: 'button' }, 'Let the adversary release its jobs');
    c.append(el('p', { class: 'muted', style: { fontSize: '14px' } }, 'At t = 0 you know only J1 = (e 2, d 4), J2 = (e 2, d 4), J3 = (e 4, d 8). m = 2. Choose what runs in slots 0 and 1 (discrete version of the proof).'),
      el('div', { class: 'controls' }, el('label', null, 'Slot 0 ', seg(Object.keys(pairs), s0, v => { s0 = v; out.innerHTML = ''; })), el('label', null, 'Slot 1 ', seg(Object.keys(pairs), s1, v => { s1 = v; out.innerHTML = ''; }))), el('div', { class: 'btn-row' }, go), out);
    go.addEventListener('click', () => {
      out.innerHTML = '';
      const mine = [pairs[s0], pairs[s1]];
      const ranJ3 = mine.some(x => x.includes(2));
      const jobs = base.map(j => Object.assign({}, j));
      if (ranJ3) jobs.push({ name: 'J4', r: 2, e: 2, d: 4 }, { name: 'J5', r: 2, e: 2, d: 4 });
      else jobs.push({ name: "J4'", r: 4, e: 4, d: 8 }, { name: "J5'", r: 4, e: 4, d: 8 });
      const rem = jobs.map(j => j.e);
      mine.forEach(sub => sub.forEach(i => rem[i]--));
      const cont = solve(jobs, 2, 2, rem, 8);
      const clair = solve(jobs, 2, 0, jobs.map(j => j.e), 8);
      const left = jobs.map((j, i) => `${j.name}: ${rem[i]}`).join(', ');
      out.append(el('div', { class: 'info-panel', html: ranJ3 ?
        `You ran J3 in [0,2), so J1 or J2 is unfinished at 2. The adversary releases <b>J4, J5 = (r 2, e 2, d 4)</b>. Remaining work at t = 2: ${left}.` :
        `You kept J3 waiting in [0,2). The adversary waits until 4 and releases <b>J4', J5' = (r 4, e 4, d 8)</b>: both processors are then full until 8. Remaining work at t = 2: ${left}.` }));
      if (cont) { out.append(el('div', null, 'Your best continuation:')); out.append(jobGrid(jobs, mine.concat(cont), 8, 2)); }
      else {
        out.append(el('div', { style: { color: 'var(--bad)', fontWeight: 700, margin: '6px 0' } }, 'No continuation from t = 2 meets every deadline (exhaustive search). Your first two slots:'));
        out.append(jobGrid(jobs, mine, 8, 2));
      }
      out.append(el('div', { style: { marginTop: '8px' } }, 'A clairvoyant scheduler that knew the future releases:'));
      out.append(clair ? jobGrid(jobs, clair, 8, -1) : el('div', null, 'infeasible'));
      out.append(el('p', { class: 'muted', style: { fontSize: '14px' } }, 'Whatever you choose, the adversary picks the release pattern that punishes it, yet each pattern alone is feasible. No online algorithm can be optimal for m > 1 (Theorem 80).'));
      math(out);
    });
  };

  /* ---------- 8.1.2: scheduling anomaly (System 83) ---------- */
  W['anomaly'] = function (c) {
    let T1 = 4, C2 = 3;
    const out = el('div'), scan = el('div'), stats = el('div', { class: 'stats' });
    c.append(el('div', { class: 'controls' }, RT.ui.slider('T₁', 3, 10, T1, v => { T1 = v; run(); }), RT.ui.slider('C₂', 1, 3, C2, v => { C2 = v; run(); })), stats, scan, out);
    const mk = (t1, c2) => [{ O: 0, C: 1, D: 2, T: t1 }, { O: 0, C: c2, D: 3, T: 5 }, { O: 0, C: 7, D: 8, T: 20 }];
    const miss = (t1, c2) => { const ts = mk(t1, c2); return S().simulate(ts, { policy: 'DM', m: 2, horizon: capH(ts, 400) }).misses; };
    function run() {
      const ts = mk(T1, C2), H = Math.min(40, capH(ts, 400));
      const res = S().simulate(ts, { policy: 'DM', m: 2, horizon: H, assign: 'home' });
      const all = miss(T1, C2);
      stats.innerHTML = ''; scan.innerHTML = ''; out.innerHTML = '';
      stats.append(st(S().utilisation(ts).toFixed(3), 'U(τ)'), st(all.length ? `miss at t=${all[0].t} (τ${all[0].task + 1})` : 'none', 'global DM, m = 2, full hyperperiod'));
      const row = el('tr', null, el('th', { html: tex('T_1') }), ...[3, 4, 5, 6, 7, 8, 9, 10].map(t => el('td', { class: 'mono', style: { color: miss(t, C2).length ? 'var(--bad)' : 'var(--ok)', fontWeight: t === T1 ? 700 : 400 } }, t + (miss(t, C2).length ? ' ✗' : ' ✓'))));
      scan.append(el('div', { class: 'scroll-x' }, el('table', { class: 'table' }, row)), el('div', { class: 'muted', style: { fontSize: '13px' } }, `Each cell: is System 83 with this T₁ (and C₂ = ${C2}) schedulable by global DM on 2 processors? Larger T₁ means lower utilisation, yet the result is not monotone.`));
      RT.gantt.player(out, res, { start: H, view: 'cpu' });
      math(scan);
    }
    run();
  };

  /* ---------- 8.2.1: PFAIR ---------- */
  W['pfair'] = function (c, o) {
    let tasks = norm(o.tasks || [{ C: 1, T: 5 }, { C: 1, T: 4 }, { C: 8, T: 8 }]);
    let m = o.m || 2, pol = 'PFAIR', sel = 0;
    const presets = {
      'Dhall-type set (global EDF fails)': [{ C: 1, T: 5 }, { C: 1, T: 4 }, { C: 8, T: 8 }],
      'U = m exactly: 3 tasks of U = 2/3': [{ C: 2, T: 3 }, { C: 2, T: 3 }, { C: 2, T: 3 }],
      'System 119 (Ex. 33–34)': [{ C: 14, T: 19 }, { C: 1, T: 3 }, { C: 2, T: 7 }, { C: 1, T: 5 }, { C: 1, T: 10 }],
    };
    const ed = el('div'), stats = el('div', { class: 'stats' }), win = el('div'), plotBox = el('div'), out = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts.map(t => Object.assign(t, { D: t.T })); sel = Math.min(sel, tasks.length - 1); run(); }, { cols: ['C', 'T'], implicit: true, random: false, presets, max: 6 });
    const taskSel = el('span');
    c.append(ed, el('div', { class: 'controls' }, el('label', null, 'm ', mSelect([1, 2, 3, 4], m, v => { m = v; run(); })), el('label', null, 'Scheduler ', seg(['PFAIR', 'EDF'], pol, v => { pol = v; run(); })), el('label', null, 'Lag of ', taskSel)), stats, plotBox, win, out);
    function run() {
      const P = S().hyperperiod(tasks);
      const H = P >= 20 ? Math.min(P, 60) : P * Math.ceil(20 / P);
      const res = S().simulate(tasks, { policy: pol === 'EDF' ? 'EDF' : 'PFAIR', m, horizon: H });
      const f = S().globalFeasible(tasks, m);
      stats.innerHTML = ''; plotBox.innerHTML = ''; win.innerHTML = ''; out.innerHTML = ''; taskSel.innerHTML = '';
      taskSel.append(seg(tasks.map((_, i) => 'τ' + (i + 1)), 'τ' + (sel + 1), v => { sel = +v.slice(1) - 1; run(); }));
      const lagsAll = tasks.map((_, i) => S().lagSeries(res, i));
      const worst = Math.max(...lagsAll.flat().map(Math.abs));
      stats.append(st(f.U.toFixed(3) + ' ≤ ' + m + (f.ok ? ' ✓' : ' ✗'), 'Theorem 90: U ≤ m, Umax ≤ 1'), st(res.misses.length ? 'miss at ' + res.misses[0].t : 'none', `misses in [0,${H}]`),
        st(worst.toFixed(2), 'max |lag| (all tasks)'), st(S().preemptions(res), 'preemptions'), st(S().migrations(res).length, 'migrations'));
      // allocation staircase vs fluid line ±1
      const tk = tasks[sel], U = tk.C / tk.T, lag = lagsAll[sel];
      const alloc = lag.map((l, t) => U * t - l);
      const stair = []; alloc.forEach((a, t) => { if (t) stair.push([t, alloc[t - 1]]); stair.push([t, a]); });
      RT.plot(plotBox, [
        { pts: [[0, -1], [H, U * H - 1]], color: '#c92a2a', width: 1.2, dash: '4 3' },
        { pts: [[0, 1], [H, U * H + 1]], color: '#c92a2a', width: 1.2, dash: '4 3' },
        { pts: [[0, 0], [H, U * H]], color: '#868e96', width: 1.5 },
        { pts: stair, color: taskColor(sel), width: 2.5 },
      ], { xmin: 0, xmax: H, ymin: -1, ymax: Math.ceil(U * H + 1), xlabel: 't', h: 220 });
      plotBox.append(el('div', { class: 'muted', style: { fontSize: '13px' }, html: `Grey: ideal fluid allocation $U_{${sel + 1}}\\cdot t$ (Definition 85). Coloured: units actually received by $\\tau_{${sel + 1}}$. Red dashed: $\\pm1$ band. PFAIR (Definition 88) keeps the staircase strictly inside the band.` }));
      const subs = [];
      const pp = S().pfairParams(tk);
      for (let j = 1; j <= Math.min(tk.C * 2, 12); j++) { const s = pp.sub(j); subs.push(`${tex('j=' + j)}: [${s.r}, ${s.d})${s.b ? ' b=1' : ''}`); }
      win.append(el('div', { class: 'muted', style: { fontSize: '13px' }, html: `Windows of ${T_(sel)}'s first unit-subtasks (unit $j$ must run in $[\\lfloor (j-1)/U\\rfloor, \\lceil j/U\\rceil)$): ` + subs.join(' · ') }));
      RT.gantt.player(out, res, { start: H, view: 'cpu' });
      math(plotBox); math(win);
    }
    run();
  };

  /* ---------- 8.2.2–8.2.3: what each test says, plus simulations ---------- */
  W['global-tests'] = function (c, o) {
    let tasks = norm(o.tasks || [{ C: 9, T: 10 }, { C: 14, T: 19 }, { C: 1, T: 3 }, { C: 2, T: 7 }, { C: 1, T: 5 }]);
    let m = o.m || 3;
    const presets = {
      'System 95': [{ C: 9, T: 10 }, { C: 14, T: 19 }, { C: 1, T: 3 }, { C: 2, T: 7 }, { C: 1, T: 5 }],
      'System 119 (Ex. 33–34)': [{ C: 14, T: 19 }, { C: 1, T: 3 }, { C: 2, T: 7 }, { C: 1, T: 5 }, { C: 1, T: 10 }],
      'System 118 (Ex. 31–32)': [[1, 5], [3, 12], [1, 10], [5, 20], [2, 10], [5, 20], [25, 30], [1, 20]].map(([C, T]) => ({ C, T })),
      'Dhall-type set': [{ C: 1, T: 5 }, { C: 1, T: 4 }, { C: 8, T: 8 }],
    };
    const ed = el('div'), tbl = el('div'), kt = el('div'), view = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts.map(t => Object.assign(t, { D: t.T })); run(); }, { cols: ['C', 'T'], implicit: true, random: false, presets, max: 8 });
    c.append(ed, el('div', { class: 'controls' }, el('label', null, 'Processors m ', mSelect([1, 2, 3, 4, 5, 6, 8, 16], m, v => { m = v; run(); }))), tbl, kt, view);
    function show(title, res) { view.innerHTML = ''; view.append(el('div', { style: { fontWeight: 600, margin: '8px 0 4px' }, html: title })); RT.gantt.player(view, res, { start: res.horizon, view: 'cpu' }); math(view); }
    function run() {
      tbl.innerHTML = ''; kt.innerHTML = ''; view.innerHTML = '';
      const P = S().hyperperiod(tasks), H = Math.min(P, 600);
      const f = S().globalFeasible(tasks, m), g = S().globalEdfTest(tasks, m), ff = S().ffduTest(tasks, m), k = S().edfkTable(tasks);
      const kOn = k.rows.reduce((a, b) => (b.m <= m && (!a || b.m < a.m) ? b : a), null) || k.rows[k.kMin - 1];
      const yes = b => `<b style="color:${b ? 'var(--ok)' : 'var(--bad)'}">${b ? 'yes' : 'no'}</b>`;
      const sims = [
        ['global EDF', { policy: 'EDF' }],
        ['global RM', { policy: 'RM' }],
        [`EDF<sup>(${kOn.k})</sup>`, { policy: 'EDFk', top: kOn.top }],
        ['partitioned EDF (FFD)', { policy: 'EDF', partition: S().binPack(tasks, m).assign }],
        ['PFAIR', { policy: 'PFAIR' }],
      ].map(([name, opt]) => ({ name, res: S().simulate(tasks, Object.assign({ m, horizon: H, assign: 'home' }, opt)) }));
      const t = el('table', { class: 'table' }, el('tr', null, el('th', null, 'result'), el('th', null, 'condition with these numbers'), el('th', null, 'holds?'), el('th', null, 'meaning')));
      const add = (name, cond, ok, meaning) => t.append(el('tr', null, el('td', { html: name }), el('td', { html: cond }), el('td', { html: yes(ok) }), el('td', { class: 'muted', html: meaning })));
      add('Theorem 84 / 90', `$U=${f.U.toFixed(3)}\\le m=${m}$, $U_{\\max}=${f.Umax.toFixed(3)}\\le1$`, f.ok, 'exact: feasible (a PFAIR schedule exists) iff it holds');
      add('Theorem 91 (global EDF)', `$U\\le m-(m-1)U_{\\max}=${g.bound.toFixed(3)}$`, g.ok, `sufficient only; smallest m that passes: ${isFinite(g.mMin) ? g.mMin : '∞'}`);
      add('Theorem 78 (FFDU)', `$U\\le (m+1)/2=${ff.bound}$, $U_{\\max}\\le1$`, ff.ok, 'sufficient only: if it fails, try FFDU anyway');
      add('Corollary 94 (EDF<sup>(k)</sup>)', `$m_{\\min}=${k.mMin}$ with $k=${k.kMin}$`, k.mMin <= m, 'sufficient: schedulable if m ≥ m_min');
      tbl.append(el('div', { class: 'scroll-x' }, t));
      const t2 = el('table', { class: 'table' }, el('tr', null, el('th', null, `simulation, synchronous periodic, [0, ${H})` + (H < P ? ` (P = ${P}, truncated)` : '')), el('th', null, 'misses'), el('th', null, 'migrations'), el('th', null, 'preemptions')));
      sims.forEach(s => { const tr = el('tr', { style: { cursor: 'pointer' } }, el('td', { html: s.name }), el('td', { html: s.res.misses.length ? `<span style="color:var(--bad)">miss at ${s.res.misses[0].t}</span>` : '<span style="color:var(--ok)">none</span>' }), el('td', null, S().migrations(s.res).length), el('td', null, S().preemptions(s.res))); tr.addEventListener('click', () => show(s.name, s.res)); t2.append(tr); });
      tbl.append(el('div', { class: 'scroll-x' }, t2), el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Click a simulation row to see its schedule. A simulation without misses is evidence for the periodic case only: because of anomalies, it does not prove sporadic schedulability (§8.1.2).'));
      const t3 = el('table', { class: 'table' }, el('tr', null, el('th', { html: tex('k') }), el('th', { html: tex('U(\\tau_k)') }), el('th', { html: tex('U(\\tau^{(k+1)})') }), el('th', { html: tex('\\frac{U(\\tau^{(k+1)})}{1-U(\\tau_k)}') }), el('th', { html: tex('m=(k-1)+\\lceil\\cdot\\rceil') })));
      k.rows.forEach(r => t3.append(el('tr', { class: r.k === k.kMin ? 'sel' : '' }, el('td', null, r.k), el('td', { class: 'mono' }, r.uk.toFixed(3)), el('td', { class: 'mono' }, r.rest.toFixed(3)), el('td', { class: 'mono' }, isFinite(r.raw) ? r.raw.toFixed(3) : '∞'), el('td', { class: 'mono' }, r.m + (r.raw === 0 ? ' (EDF part needs ≥ 1)' : '')))));
      kt.append(el('div', { style: { fontWeight: 600, margin: '10px 0 4px' }, html: 'EDF<sup>(k)</sup> table (tasks re-indexed by decreasing utilisation: ' + k.order.map(i => 'τ' + (i + 1)).join(', ') + ')' }), el('div', { class: 'scroll-x' }, t3));
      math(tbl); math(kt);
      show(sims[0].name, sims[0].res);
    }
    run();
  };
})();
