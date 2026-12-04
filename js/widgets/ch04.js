/* Chapter 4 widgets (EDF). */
(function () {
  'use strict';
  const { el, seg, tex, math, taskColor } = RT.ui;
  const S = () => RT.sched;
  const W = RT.widgets = RT.widgets || {};
  const { sv, st } = RT.wkit;

  /* ---------- 4.1.1: the exchange argument of Theorem 52, animated ---------- */
  W['edf-exchange'] = function (c) {
    const presets = {
      'System 67, start from the LLF schedule': { tasks: [{ O: 0, C: 4, D: 8, T: 10 }, { O: 0, C: 5, D: 9, T: 10 }], policy: 'LLF', H: 10 },
      'System 13, start from FTP τ1 ≻ τ2 (Fig 2.8)': { tasks: [{ O: 0, C: 2, D: 4, T: 5 }, { O: 0, C: 2, D: 4, T: 4 }], policy: 'FTP', H: 20 },
      'Three tasks, start from FTP τ2 ≻ τ1 ≻ τ3': { tasks: [{ O: 0, C: 1, D: 4, T: 4 }, { O: 0, C: 2, D: 6, T: 6 }, { O: 0, C: 2, D: 12, T: 12 }], policy: 'FTP', order: [1, 0, 2], H: 12 },
    };
    let key = Object.keys(presets)[0];
    let base, sigma, i, log, edfSlots;
    const chart = el('div'), info = el('div', { class: 'info-panel' }), ctrl = el('div', { class: 'btn-row' });
    function reset() {
      const p = presets[key];
      base = S().simulate(p.tasks, { policy: p.policy, order: p.order, horizon: p.H });
      sigma = base.slots.map(s => s[0]);
      const e = S().simulate(p.tasks, { policy: 'EDF', horizon: p.H });
      edfSlots = e.slots.map(s => s[0] === null ? null : base.jobs.findIndex(j => j.task === e.jobs[s[0]].task && j.k === e.jobs[s[0]].k));
      i = 0; log = [];
      render();
    }
    function edfAt(t) {
      // active jobs at t in sigma: released, with work still scheduled at or after t
      const cand = base.jobs.filter(j => j.r <= t && sigma.slice(t).includes(j.id));
      cand.sort((a, b) => a.d - b.d || a.task - b.task || a.k - b.k);
      return cand[0] ? cand[0].id : null;
    }
    function step() {
      if (i >= sigma.length) return;
      const e = edfAt(i);
      const cur = sigma[i];
      if (e === null || e === cur) log.unshift(`t=${i}: σ(${i}) already equals EDF(${i}) — nothing to change.`);
      else {
        const t2 = sigma.indexOf(e, i + 1);
        const J = id => id === null ? 'idle' : `J${base.jobs[id].task + 1},${base.jobs[id].k}`;
        log.unshift(`t=${i}: σ runs ${J(cur)} but EDF picks ${J(e)} (d=${base.jobs[e].d}). Swap slot ${i} with slot ${t2}, where σ ran ${J(e)}.`);
        sigma[t2] = cur; sigma[i] = e;
      }
      i++;
      render();
    }
    function render() {
      chart.innerHTML = '';
      const jobs = base.jobs.map(j => Object.assign({}, j, { missed: false }));
      const res = Object.assign({}, base, { jobs, slots: sigma.map(x => [x]), misses: [] });
      RT.gantt.draw(chart, res, { cut: base.horizon });
      const svg = chart.querySelector('svg');
      if (svg && i < sigma.length) {
        const cw = Math.max(12, Math.min(30, Math.floor(860 / Math.max(base.horizon, 1))));
        const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        r.setAttribute('x', 44 + i * cw); r.setAttribute('y', 2); r.setAttribute('width', cw); r.setAttribute('height', svg.getAttribute('height') - 26);
        r.setAttribute('fill', 'var(--accent)'); r.setAttribute('opacity', .12);
        svg.insertBefore(r, svg.firstChild);
      }
      const same = edfSlots.every((x, t) => x === sigma[t]);
      info.innerHTML = `<b>σ<sup>(${i})</sup></b>: slots before ${i} agree with EDF; every deadline still met. ${same ? '<span class="badge ok">σ is now exactly the EDF schedule</span>' : ''}<br>` + log.slice(0, 6).map(s => `<div class="muted">${s}</div>`).join('');
    }
    const nb = el('button', { class: 'btn small', type: 'button' }, 'Next step (i → i+1)');
    nb.addEventListener('click', step);
    const ab = el('button', { class: 'btn ghost small', type: 'button' }, 'Run to the end');
    ab.addEventListener('click', () => { while (i < sigma.length) step(); });
    const rb = el('button', { class: 'btn ghost small', type: 'button' }, 'Reset');
    rb.addEventListener('click', reset);
    const sel = el('select', null, ...Object.keys(presets).map(k => el('option', { value: k }, k)));
    sel.addEventListener('change', () => { key = sel.value; reset(); });
    ctrl.append(sel, nb, ab, rb);
    c.append(ctrl, chart, info);
    reset();
  };

  /* ---------- Theorem 53: processor sharing ---------- */
  W['processor-sharing'] = function (c) {
    let tasks = [{ O: 0, C: 2, D: 4, T: 4 }, { O: 0, C: 3, D: 7, T: 7 }];
    const pic = el('div'), txt = el('div');
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts.map(t => Object.assign(t, { D: t.T, O: 0 })); render(); }, { cols: ['C', 'T'], implicit: true, random: false });
    function render() {
      pic.innerHTML = ''; txt.innerHTML = '';
      const U = S().utilisation(tasks);
      const H = Math.min(28, S().hyperperiod(tasks));
      const cw = 22, L = 44, h = 120, w = L + H * cw + 10;
      const svg = sv('svg', { class: 'gantt', width: w, height: h + 24, viewBox: `0 0 ${w} ${h + 24}` });
      for (let t = 0; t < H; t++) {
        let y = h;
        tasks.forEach((tk, i) => {
          const hh = (tk.C / tk.T) * (h - 10);
          svg.append(sv('rect', { x: L + t * cw + 1, y: y - hh, width: cw - 2, height: hh, fill: taskColor(i), opacity: .85 }));
          y -= hh;
        });
        if (t % 2 === 0) svg.append(sv('text', { class: 'tick', x: L + t * cw, y: h + 16, 'text-anchor': 'middle' }, t));
      }
      svg.append(sv('line', { class: 'axis', x1: L, x2: w - 10, y1: h, y2: h }));
      svg.append(sv('line', { x1: L, x2: w - 10, y1: h - (h - 10), y2: h - (h - 10), stroke: 'var(--bad)', 'stroke-dasharray': '3 3' }));
      svg.append(sv('text', { class: 'tick', x: 4, y: 14 }, '1 CPU'));
      pic.append(el('div', { class: 'scroll-x' }, svg));
      txt.innerHTML = `<p>Each unit of time is cut into infinitesimal pieces and every task $\\tau_i$ gets the fraction $U(\\tau_i)=C_i/T_i$ of it. Total height ${U.toFixed(3)} ${U <= 1 ? '≤ 1: the shares fit on one processor' : '> 1: the shares do <b>not</b> fit'}. Over any job window of length $T_i$, $\\tau_i$ receives exactly $U(\\tau_i)\\,T_i=C_i$ units, so every job finishes exactly at its deadline.</p>`;
      math(txt);
    }
    c.append(ed, pic, txt);
    render();
  };

  /* ---------- Definition 60 / Theorem 61: configurations ---------- */
  W['edf-config'] = function (c) {
    const presets = {
      'System 62 (U > 1)': [{ O: 0, C: 2, D: 4, T: 4 }, { O: 2, C: 3, D: 7, T: 4 }],
      'Feasible asynchronous': [{ O: 0, C: 1, D: 4, T: 4 }, { O: 2, C: 3, D: 7, T: 6 }],
      'System 116 (Ex. 18)': [{ O: 1, C: 1, D: 5, T: 2 }, { O: 2, C: 2, D: 15, T: 8 }, { O: 3, C: 1, D: 3, T: 4 }, { O: 4, C: 5, D: 15, T: 16 }],
    };
    let tasks = presets['System 62 (U > 1)'].map(t => Object.assign({}, t));
    const stats = el('div', { class: 'stats' }), tbl = el('div'), out = el('div');
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { random: false, presets });
    function run() {
      stats.innerHTML = ''; tbl.innerHTML = ''; out.innerHTML = '';
      const P = S().hyperperiod(tasks), Om = S().maxOffset(tasks), U = S().utilisation(tasks);
      const a = Om + P, b = Om + 2 * P;
      const H = Math.min(400, b + Math.max(...tasks.map(t => t.D)) + P);
      const res = S().simulate(tasks, { policy: 'EDF', horizon: H });
      const ca = S().configuration(res, a), cb = S().configuration(res, b);
      const inWin = res.misses.filter(m => m.t < b);
      const same = JSON.stringify(ca) === JSON.stringify(cb);
      stats.append(st(U.toFixed(3), 'U(τ)'), st(P, 'P'), st(Om, 'O_max'), st(inWin.length ? 'yes, t=' + inWin[0].t : 'no', `miss in [0,${b})`), st(same ? 'equal' : 'differ', 'C(Omax+P) vs C(Omax+2P)'));
      const t = el('table', { class: 'table' }, el('tr', null, el('th', null, 'task'), el('th', { html: tex(`(\\gamma,\\alpha,\\beta)\\ \\text{at}\\ ${a}`) }), el('th', { html: tex(`(\\gamma,\\alpha,\\beta)\\ \\text{at}\\ ${b}`) })));
      tasks.forEach((_, i) => t.append(el('tr', null, el('td', { html: tex('\\tau_{' + (i + 1) + '}') }), el('td', { class: 'mono', style: { color: JSON.stringify(ca[i]) !== JSON.stringify(cb[i]) ? 'var(--bad)' : '' } }, '(' + ca[i].join(', ') + ')'), el('td', { class: 'mono' }, '(' + cb[i].join(', ') + ')'))));
      tbl.append(el('div', { class: 'scroll-x' }, t));
      const ok = !inWin.length && same;
      tbl.append(el('p', { html: `Theorem 61 verdict: ${ok ? '<span class="badge ok">feasible</span> no miss in $[0,O_{\\max}+2P)$ and the two configurations are equal.' : '<span class="badge bad">not feasible</span> ' + (inWin.length ? 'a deadline is missed inside the window.' : 'no miss inside the window, but the configurations differ: the backlog keeps growing.')}${res.misses.length && !inWin.length ? ` (The simulation, continued, does miss at $t=${res.misses[0].t}$.)` : ''}` }));
      RT.gantt.player(out, res, { start: H });
      math(tbl);
    }
    c.append(ed, stats, tbl, out, el('p', { class: 'muted', style: { fontSize: '13px' }, html: '$\\gamma_i$: time since the last release of $\\tau_i$; $\\alpha_i$: number of active jobs; $\\beta_i$: CPU time already received by the oldest active job.' }));
    run();
  };
})();
