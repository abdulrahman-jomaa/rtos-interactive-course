/* Part V widgets (Chapters 10–13, 18): interleaving explorer with state diagram and exhaustive checks. */
(function () {
  'use strict';
  const { el, seg, math, taskColor } = RT.ui;
  const W = RT.widgets = RT.widgets || {};
  const { sv, st } = RT.wkit;
  const C = () => RT.conc;

  /* ---------- the interleaving explorer ---------- */
  // opts: {protocol, popts, choices:[[id, label, popts?]], analyse (default true), diagram (default auto), maxDiagram}
  W['interleave'] = function (c, o) {
    const choices = o.choices || [[o.protocol, null, o.popts]];
    let ci = 0, P, cur, hist, pendingWake = null, analysis = null, showDiagram = o.diagram === true;
    const top = el('div', { class: 'controls' });
    if (choices.length > 1) top.append(el('label', null, 'Protocol ', seg(choices.map((x, k) => [String(k), x[1] || C().protocol(x[0], x[2]).title]), '0', v => { ci = +v; load(); })));
    const bReset = el('button', { class: 'btn ghost small', type: 'button' }, 'Reset'), bUndo = el('button', { class: 'btn ghost small', type: 'button' }, 'Undo'),
      bRand = el('button', { class: 'btn ghost small', type: 'button' }, 'Random step'), bRun = el('button', { class: 'btn ghost small', type: 'button' }, '10 random steps');
    bReset.addEventListener('click', () => { hist = []; cur = C().initState(P); draw(); });
    bUndo.addEventListener('click', () => { if (hist.length) { cur = hist.pop().before; draw(); } });
    bRand.addEventListener('click', () => { randomStep(); draw(); });
    bRun.addEventListener('click', () => { for (let k = 0; k < 10; k++) if (!randomStep()) break; draw(); });
    const head = el('div', { class: 'muted', style: { fontSize: '14px' } });
    const banner = el('div'), procsBox = el('div', { class: 'il-procs' }), varsBox = el('div', { class: 'il-vars mono' }), wakeBox = el('div');
    const histBox = el('div', { class: 'scroll-x' }), anaBox = el('div'), diaBox = el('div');
    c.append(top, head, el('div', { class: 'btn-row' }, bReset, bUndo, bRand, bRun), banner, procsBox, wakeBox, varsBox,
      el('details', { class: 'il-hist', open: true }, el('summary', null, 'Scenario so far (each line is one atomic statement)'), histBox), anaBox, diaBox);

    function load() {
      const ch = choices[ci];
      P = C().protocol(ch[0], ch[2]); hist = []; cur = C().initState(P); analysis = null; pendingWake = null;
      head.innerHTML = `${P.title} · syllabus p.${P.page}` + (P.fifo ? ' · semaphore queue is FIFO' : P.sems ? ' · blocked processes form a <b>set</b>: signal may wake any of them' : '');
      anaBox.innerHTML = '';
      if (o.analyse !== false) {
        const b = el('button', { class: 'btn small', type: 'button' }, 'Analyse all interleavings');
        b.addEventListener('click', () => { analysis = C().analyse(P); renderAnalysis(); drawDiagram(); });
        anaBox.append(el('div', { class: 'btn-row' }, b));
      }
      draw();
    }
    const enabled = i => C().successors(P, cur, i);
    function doStep(i, succ, auto) {
      hist.push({ pid: i, pc: cur.pc[i], before: cur, woke: succ.woke });
      cur = succ.state;
    }
    function stepProc(i) {
      const ss = enabled(i); if (!ss.length) return;
      if (ss.length > 1) { pendingWake = { i, ss }; draw(); return; }
      pendingWake = null; doStep(i, ss[0]); draw();
    }
    function randomStep() {
      const opts = [];
      P.procs.forEach((_, i) => enabled(i).forEach(s => opts.push([i, s])));
      const real = opts.filter(x => !x[1].self);
      const pool = real.length ? (Math.random() < 0.85 ? real : opts) : opts;
      if (!pool.length) return false;
      const [i, s] = pool[Math.floor(Math.random() * pool.length)];
      doStep(i, s); return true;
    }
    function status(i) {
      if (C().done(P, cur, i)) return ['terminated', 'muted'];
      if (cur.b[i]) return ['blocked', 'bad'];
      if (C().inCS(P, cur, i)) return ['in critical section', 'cs'];
      return ['', ''];
    }
    function draw() {
      // processes
      procsBox.innerHTML = '';
      P.procs.forEach((p, i) => {
        const [stx, cls] = status(i);
        const lines = p.code.map((s, k) => {
          const isCur = cur.pc[i] === k && !C().done(P, cur, i);
          const row = el('div', { class: 'il-line' + (isCur ? ' cur' : '') + (s.cs ? ' csl' : '') }, el('span', { class: 'il-lab' }, C().label(P, i, k).replace(/^.*·/, '') + ':'), el('span', null, s.t));
          if (isCur) row.addEventListener('click', () => stepProc(i));
          return row;
        });
        const ss = enabled(i);
        const btn = el('button', { class: 'btn small', type: 'button', style: { background: taskColor(i), borderColor: taskColor(i) }, disabled: !ss.length }, `step ${p.name}`);
        btn.addEventListener('click', () => stepProc(i));
        const willWait = ss.length === 1 && ss[0].self;
        procsBox.append(el('div', { class: 'il-proc' + (cls ? ' ' + cls : ''), style: { borderTopColor: taskColor(i) } },
          el('div', { class: 'il-ph' }, el('b', null, p.name), stx ? el('span', { class: 'il-st' }, stx) : null),
          el('div', { class: 'il-code' }, ...lines, p.loop === false ? null : el('div', { class: 'il-line muted' }, el('span', { class: 'il-lab' }, ''), el('span', null, '(loop forever)'))),
          el('div', { class: 'btn-row' }, btn, willWait ? el('span', { class: 'muted', style: { fontSize: '12.5px' } }, 'condition false: the step changes nothing') : null)));
      });
      // pending choice for signal on a set
      wakeBox.innerHTML = '';
      if (pendingWake) {
        wakeBox.append(el('div', { class: 'info-panel' }, `signal with several blocked processes: which one does ${P.procs[pendingWake.i].name} wake? `,
          ...pendingWake.ss.map(s => { const b = el('button', { class: 'btn ghost small', type: 'button' }, P.procs[s.woke].name); b.addEventListener('click', () => { const pw = pendingWake; pendingWake = null; doStep(pw.i, s); draw(); }); return b; })));
      }
      // variables
      varsBox.textContent = 'State: (' + C().describe(P, cur) + ')' + localsText();
      // banner
      const inCS = P.procs.map((_, i) => i).filter(i => C().inCS(P, cur, i));
      const anyMove = P.procs.some((_, i) => enabled(i).some(s => !s.self));
      const allDone = P.procs.every((_, i) => C().done(P, cur, i));
      const bad = P.bad && P.bad(cur);
      let msg = '', cls = '';
      if (inCS.length > 1) { msg = `Mutual exclusion violated: ${inCS.map(i => P.procs[i].name).join(' and ')} are both in their critical section.`; cls = 'bad'; }
      else if (bad) { msg = 'Error: ' + bad + '.'; cls = 'bad'; }
      else if (allDone) { msg = 'All processes have terminated.'; cls = 'ok'; }
      else if (!anyMove) { msg = 'Deadlock: no process can execute a statement that changes the state.'; cls = 'bad'; }
      banner.innerHTML = msg ? `<div class="il-banner ${cls}">${msg}</div>` : '';
      // history
      histBox.innerHTML = '';
      if (!hist.length) histBox.append(el('div', { class: 'muted' }, 'No step yet. Click the step buttons (or the highlighted line) to choose the interleaving yourself.'));
      else {
        const t = el('table', { class: 'table' }, el('tr', null, el('th', null, '#'), el('th', null, 'process'), el('th', null, 'statement executed'), el('th', null, 'state after')));
        hist.forEach((h, k) => {
          const after = k + 1 < hist.length ? hist[k + 1].before : cur;
          const s = P.procs[h.pid].code[h.pc];
          t.append(el('tr', { class: h.loopStart ? 'sel' : '' }, el('td', null, k + 1), el('td', { style: { color: taskColor(h.pid), fontWeight: 700 } }, P.procs[h.pid].name),
            el('td', { class: 'mono' }, C().label(P, h.pid, h.pc) + ': ' + s.t.trim() + (h.woke != null ? `  (wakes ${P.procs[h.woke].name})` : '')),
            el('td', { class: 'mono' }, C().describe(P, after))));
        });
        histBox.append(t);
      }
      bUndo.disabled = !hist.length;
      if (showDiagram) drawDiagram();
    }
    function localsText() {
      const parts = [];
      P.procs.forEach((p, i) => { const L = cur.L[i]; if (L && Object.keys(L).length) parts.push(p.name + ': ' + Object.entries(L).map(([k, v]) => k + '=' + v).join(' ')); });
      return parts.length ? '   locals — ' + parts.join(' · ') : '';
    }
    function replay(steps, loopFrom) {
      const G = analysis.G;
      hist = steps.map((s, k) => ({ pid: s.pid, pc: G.states[s.from].pc[s.pid], before: G.states[s.from], woke: s.woke, loopStart: loopFrom != null && k >= loopFrom }));
      cur = steps.length ? G.states[steps[steps.length - 1].to] : C().initState(P);
      draw();
    }
    function renderAnalysis() {
      const a = analysis;
      anaBox.innerHTML = '';
      const yes = (b, good) => `<b style="color:${b === good ? 'var(--ok)' : 'var(--bad)'}">${b ? 'yes' : 'no'}</b>`;
      const stats = el('div', { class: 'stats' }, st(a.states, 'reachable states'), st(a.edges, 'transitions'));
      anaBox.append(el('h4', null, 'Exhaustive analysis'), stats);
      if (P.boundNote && a.bounded) anaBox.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, `The state space is infinite (${P.boundNote.replace(/ explored.*/, '')} grow without bound); it is ${P.boundNote}. A violation found is real; “no” means none within that bound.`));
      const t = el('table', { class: 'table' });
      const row = (name, verdict, res, note, isLasso) => {
        const td = el('td');
        if (res) { const b = el('button', { class: 'btn ghost small', type: 'button' }, 'show scenario'); b.addEventListener('click', () => { if (isLasso) { replay([...res.prefix, ...res.cycle, ...res.cycle], res.prefix.length); } else replay(res.path); histBox.scrollIntoView({ block: 'nearest' }); }); td.append(b); }
        t.append(el('tr', null, el('td', null, name), el('td', { html: verdict }), td, el('td', { class: 'muted', style: { fontSize: '13px' }, html: note || '' })));
      };
      if (a.hasCS) row('Mutual exclusion violated?', yes(!!a.mutex, false), a.mutex, a.mutex ? `shortest scenario: ${a.mutex.path.length} steps` : 'never two processes in the CS');
      if (P.bad) row('Error state reachable?', yes(!!a.bad, false), a.bad, a.bad ? a.bad.msg : 'never');
      row('Deadlock?', yes(!!a.deadlock, false), a.deadlock, a.deadlock ? 'a state where nobody can change anything' : (a.terminates ? 'the only stop is normal termination' : ''));
      if (a.hasCS) {
        row('Livelock?', yes(!!a.livelock, false), a.livelock, a.livelock ? 'the highlighted steps repeat forever: everyone keeps moving, nobody enters' : '', true);
        P.procs.forEach((p, i) => { if (a.starvation[i] !== undefined) row(`Starvation of ${p.name}?`, yes(!!a.starvation[i], false), a.starvation[i], a.starvation[i] ? `${p.name} wants to enter, the highlighted steps repeat forever, ${p.name} never enters` : '', true); });
      }
      if (a.finals && a.finals.length) anaBox.append(el('p', null, el('b', null, 'Possible final states: '), el('span', { class: 'mono' }, a.finals.map(f => '(' + f + ')').join('  or  '))));
      anaBox.append(t, el('div', { class: 'muted', style: { fontSize: '12.5px' } }, 'Infinite scenarios are fair: each process either keeps executing (a busy-waiting await counts), is blocked on a semaphore, or stays in its non-critical section, where it may halt.'));
      if (a.states <= (o.maxDiagram || 60)) {
        const b = el('button', { class: 'btn ghost small', type: 'button' }, showDiagram ? 'Hide state diagram' : 'Show state diagram');
        b.addEventListener('click', () => { showDiagram = !showDiagram; b.textContent = showDiagram ? 'Hide state diagram' : 'Show state diagram'; drawDiagram(); });
        anaBox.append(el('div', { class: 'btn-row' }, b));
      } else anaBox.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, `The state diagram has ${a.states} states: too many to draw legibly.`));
      math(anaBox);
    }
    function drawDiagram() {
      diaBox.innerHTML = '';
      if (!showDiagram) return;
      if (!analysis) analysis = C().analyse(P);
      const G = analysis.G;
      if (G.states.length > (o.maxDiagram || 60)) return;
      // BFS layers
      const depth = new Array(G.states.length).fill(-1); depth[0] = 0; const q = [0];
      for (let h = 0; h < q.length; h++) G.out[q[h]].forEach(e => { if (depth[e.to] < 0) { depth[e.to] = depth[q[h]] + 1; q.push(e.to); } });
      const layers = []; depth.forEach((d, s) => { (layers[d] = layers[d] || []).push(s); });
      const nw = 118, nh = 40, gx = 26, gy = 46;
      const maxW = Math.max(...layers.map(l => l.length));
      const width = maxW * (nw + gx) + 20, height = layers.length * (nh + gy) + 10;
      const pos = [];
      layers.forEach((l, d) => l.forEach((s, k) => { const off = (maxW - l.length) * (nw + gx) / 2; pos[s] = { x: 10 + off + k * (nw + gx), y: 8 + d * (nh + gy) }; }));
      const svg = sv('svg', { viewBox: `0 0 ${width} ${height}`, width, height, class: 'gantt', style: 'max-width:none' });
      const defs = sv('defs', {});
      P.procs.forEach((_, i) => { const m = sv('marker', { id: 'ar' + i + '-' + uid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }); m.append(sv('path', { d: 'M0,0 L10,5 L0,10 z', fill: taskColor(i) })); defs.append(m); });
      svg.append(defs);
      const curKey = C().key(cur);
      G.edges.forEach(e => {
        if (e.self) return;
        const a = pos[e.from], b = pos[e.to];
        const x1 = a.x + nw / 2 + (e.pid - (P.procs.length - 1) / 2) * 10, y1 = a.y + nh, x2 = b.x + nw / 2 + (e.pid - (P.procs.length - 1) / 2) * 10, y2 = b.y;
        let d;
        if (depth[e.to] > depth[e.from]) d = `M${x1},${y1} L${x2},${y2}`;
        else { const side = b.x >= a.x ? 1 : -1; const xa = a.x + (side > 0 ? nw : 0), xb = b.x + (side > 0 ? nw : 0); const bend = side * (30 + 10 * Math.abs(depth[e.from] - depth[e.to])); d = `M${xa},${a.y + nh / 2} C${xa + bend},${a.y + nh / 2} ${xb + bend},${b.y + nh / 2} ${xb},${b.y + nh / 2}`; }
        svg.append(sv('path', { d, fill: 'none', stroke: taskColor(e.pid), 'stroke-width': 1.4, opacity: 0.8, 'marker-end': `url(#ar${e.pid}-${uid})` }));
      });
      G.states.forEach((s, k) => {
        const p = pos[k]; let nCS = 0; P.procs.forEach((_, i) => { if (C().inCS(P, s, i)) nCS++; });
        const isCur = C().key(s) === curKey, dead = analysis.deadlock && analysis.deadlock.state === k;
        const g = sv('g', { style: 'cursor:pointer' });
        g.append(sv('rect', { x: p.x, y: p.y, width: nw, height: nh, rx: 8, fill: nCS > 1 || dead ? 'var(--bad-soft)' : isCur ? 'var(--accent-soft)' : 'var(--surface)', stroke: isCur ? 'var(--accent)' : nCS > 1 || dead ? 'var(--bad)' : 'var(--border)', 'stroke-width': isCur ? 2.5 : 1.2 }));
        const txt = C().describe(P, s).split(', ');
        const pcs = txt.slice(0, P.procs.length).join(', '), vs = txt.slice(P.procs.length).map(x => x.replace(/^(\w+) = /, '')).join(', ');
        g.append(sv('text', { x: p.x + nw / 2, y: p.y + 16, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: 'currentColor' }, pcs));
        g.append(sv('text', { x: p.x + nw / 2, y: p.y + 31, 'text-anchor': 'middle', 'font-size': 10.5, fill: 'currentColor' }, vs.replace(/true/g, 'T').replace(/false/g, 'F')));
        g.addEventListener('click', () => replay(C().pathTo(G, k)));
        svg.append(g);
      });
      diaBox.append(el('h4', null, 'State diagram'), el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Each box: program counters, then variables (T/F = true/false). Arrow colour = process that moves. Self-loops (a false await) are not drawn. Click a state to jump there by a shortest scenario. Red: mutual exclusion violated or deadlock. Blue outline: current state.'),
        el('div', { class: 'scroll-x' }, svg));
    }
    const uid = Math.random().toString(36).slice(2, 8);
    load();
  };

  /* ---------- process states (Fig 13.1) ---------- */
  W['process-states'] = function (c) {
    const states = { inactive: [60, 70], ready: [220, 70], running: [400, 70], blocked: [310, 170], completed: [560, 70] };
    const edges = [['inactive', 'ready', 'activated'], ['ready', 'running', 'scheduled'], ['running', 'ready', 'preempted'], ['running', 'completed', 'ends'], ['running', 'blocked', 'wait(S), V = 0'], ['blocked', 'ready', 'signal(S) wakes it']];
    let sel = null;
    const svg = sv('svg', { viewBox: '0 0 640 220', width: '100%', style: 'max-width:640px', class: 'gantt' });
    const info = el('div', { class: 'info-panel' }, 'Click a state.');
    const notes = { inactive: 'Created but not yet started.', ready: 'Could run, waiting for a processor.', running: 'Executing on the processor. A wait(S) with S.V = 0 blocks it.', blocked: 'Waiting in the set (or queue) S.L of a semaphore. Only a signal(S) by another process makes it ready again: it is not scheduled meanwhile, so it does not waste processor time (unlike a busy-waiting await).', completed: 'Terminated.' };
    const m = sv('marker', { id: 'psar', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }); m.append(sv('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--muted)' }));
    const defs = sv('defs', {}); defs.append(m); svg.append(defs);
    edges.forEach(([a, b, lab]) => {
      const [x1, y1] = states[a], [x2, y2] = states[b];
      const back = a === 'running' && b === 'ready';
      const dy = back ? 14 : (a === 'ready' && b === 'running' ? -6 : 0);
      const dx = x2 - x1, dyy = y2 - y1, len = Math.hypot(dx, dyy), ux = dx / len, uy = dyy / len;
      const sx = x1 + ux * 52, sy = y1 + uy * 20 + dy, ex = x2 - ux * 52, ey = y2 - uy * 20 + dy;
      svg.append(sv('line', { x1: sx, y1: sy, x2: ex, y2: ey, stroke: 'var(--muted)', 'stroke-width': 1.5, 'marker-end': 'url(#psar)' }));
      svg.append(sv('text', { x: (sx + ex) / 2, y: (sy + ey) / 2 + (back ? 14 : -6), 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--muted)' }, lab));
    });
    const draw = () => {
      svg.querySelectorAll('g.ps').forEach(n => n.remove());
      for (const k in states) {
        const [x, y] = states[k], g = sv('g', { class: 'ps', style: 'cursor:pointer' });
        g.append(sv('rect', { x: x - 50, y: y - 18, width: 100, height: 36, rx: 18, fill: sel === k ? 'var(--accent-soft)' : 'var(--surface)', stroke: sel === k ? 'var(--accent)' : 'var(--border)', 'stroke-width': 1.5 }));
        g.append(sv('text', { x, y: y + 5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: 'currentColor' }, k));
        g.addEventListener('click', () => { sel = k; info.textContent = k + ': ' + notes[k]; draw(); });
        svg.append(g);
      }
    };
    draw();
    c.append(svg, info);
  };
})();
