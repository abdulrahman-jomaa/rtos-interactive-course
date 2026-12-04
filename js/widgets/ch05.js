/* Chapter 5 widgets (LLF) and the Chapter 16 simulator trace. */
(function () {
  'use strict';
  const { el, seg, tex, math, taskColor } = RT.ui;
  const S = () => RT.sched;
  const W = RT.widgets = RT.widgets || {};
  const { st } = RT.wkit;

  /* ---------- laxity over time ---------- */
  W['laxity-plot'] = function (c, o) {
    let tasks = (o.tasks || [{ O: 0, C: 4, D: 8, T: 10 }, { O: 0, C: 5, D: 9, T: 10 }]).map(t => Object.assign({ O: 0 }, t));
    let pol = 'LLF';
    const H = o.horizon || 10;
    const stats = el('div', { class: 'stats' }), plotBox = el('div'), out = el('div');
    const ed = el('div');
    if (o.editable) RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { random: false, presets: o.presets });
    c.append(ed, el('div', { class: 'controls' }, el('label', null, 'Scheduler ', seg(['EDF', 'LLF'], pol, v => { pol = v; run(); }))), stats, plotBox, out);
    function run() {
      stats.innerHTML = ''; plotBox.innerHTML = ''; out.innerHTML = '';
      const res = S().simulate(tasks, { policy: pol, horizon: H });
      stats.append(st(S().preemptions(res), 'preemptions'), st(res.misses.length ? 'yes' : 'none', 'deadline misses'));
      const series = res.jobs.filter(j => j.C > 0).map(j => {
        const pts = [];
        for (let t = j.r; t <= Math.min(H, j.finish == null ? H : j.finish); t++) {
          const snap = res.snapshots[t];
          const rj = snap && snap.ready.find(x => x.id === j.id);
          if (rj) pts.push([t, rj.laxity]);
          else if (t === j.finish) pts.push([t, j.d - t]);
        }
        return { pts, color: taskColor(j.task), width: 2.5 };
      }).filter(s => s.pts.length > 1);
      const ys = series.flatMap(s => s.pts.map(p => p[1]));
      const y0 = Math.min(0, Math.floor(Math.min(...ys) / 5) * 5), y1 = Math.max(5, Math.ceil(Math.max(...ys) / 5) * 5);
      RT.plot(plotBox, series, { xmin: 0, xmax: H, ymin: y0, ymax: y1, xlabel: 't', h: 200 });
      plotBox.append(el('div', { class: 'muted', style: { fontSize: '13px' }, html: 'Laxity $\\ell_J(t)=d-t-(e-\\epsilon_J(t))$ of each job, coloured by task. A running job keeps its laxity constant; a waiting job loses one unit per time unit. Under LLF the lines keep crossing, and every crossing is a preemption.' }));
      RT.gantt.player(out, res, { start: H });
      math(plotBox);
    }
    run();
  };

  /* ---------- Chapter 16: constant-step simulation trace ---------- */
  W['sim-trace'] = function (c, o) {
    let tasks = (o.tasks || [{ O: 0, C: 1, D: 5, T: 5 }, { O: 0, C: 2, D: 4, T: 8 }, { O: 0, C: 1, D: 3, T: 10 }, { O: 0, C: 5, D: 15, T: 20 }]).map(t => Object.assign({ O: 0 }, t));
    let pol = 'EDF';
    const H = o.horizon || 20;
    const box = el('div'), stats = el('div', { class: 'stats' });
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { random: false });
    c.append(ed, el('div', { class: 'controls' }, el('label', null, 'Priority function P ', seg(['RM', 'DM', 'EDF', 'LLF'], pol, v => { pol = v; run(); }))), stats, box);
    function run() {
      box.innerHTML = ''; stats.innerHTML = '';
      const res = S().simulate(tasks, { policy: pol, horizon: H, onMiss: 'stop' });
      const J = id => { const j = res.jobs[id]; return `J${j.task + 1},${j.k}`; };
      const lines = [];
      const events = new Set();
      for (let t = 0; t <= res.horizon; t++) {
        const parts = [];
        const rel = res.jobs.filter(j => j.r === t);
        if (rel.length) { parts.push('release ' + rel.map(j => J(j.id)).join(', ')); events.add(t); }
        if (res.jobs.some(j => j.d === t)) events.add(t);
        const miss = res.misses.filter(m => m.t === t);
        if (miss.length) { parts.push(`<b style="color:var(--bad)">deadline_missed → Error (${miss.map(m => J(m.job)).join(', ')})</b>`); lines.push([t, parts]); break; }
        if (t === res.horizon) break;
        const id = res.slots[t][0];
        if (id === null) parts.push('<span class="muted">P(t, jobs) = None → idle</span>');
        else {
          const before = res.snapshots[t].ready.find(x => x.id === id).rem;
          parts.push(`elect ${J(id)}; c: ${before} → ${before - 1}` + (before - 1 === 0 ? ' → <b>complete</b>, removed' : ''));
          if (before - 1 === 0) events.add(t + 1);
        }
        lines.push([t, parts]);
      }
      const tbl = el('table', { class: 'table mono', style: { fontSize: '13px' } }, el('tr', null, el('th', null, 't'), el('th', null, 'loop body')));
      lines.forEach(([t, p]) => tbl.append(el('tr', null, el('td', null, t), el('td', { html: p.join(' · ') }))));
      stats.append(st(lines.length, 'loop iterations (δt = 1)'), st(events.size, 'distinct event instants'), st(res.misses.length ? 'stopped at ' + res.stoppedAt : 'ok', 'result'));
      box.append(el('div', { class: 'scroll-x', style: { maxHeight: '340px', overflowY: 'auto' } }, tbl));
    }
    run();
  };
})();
