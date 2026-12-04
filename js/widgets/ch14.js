/* Chapter 14 widgets: Ricart–Agrawala message simulator and the Byzantine generals simulator. */
(function () {
  'use strict';
  const { el, seg, slider, math, taskColor } = RT.ui;
  const W = RT.widgets = RT.widgets || {};
  const { sv, st } = RT.wkit;
  const D = () => RT.dist;

  /* ---------- Ricart–Agrawala ---------- */
  W['ricart-agrawala'] = function (c, o) {
    let n = o.n || 3, s, hist;
    const names = ['A', 'B', 'C', 'D', 'E'];
    const fig = el('div', { class: 'scroll-x' }), nodesBox = el('div', { class: 'ra-nodes' }), msgBox = el('div'), banner = el('div'), logBox = el('div', { class: 'ra-log mono' });
    const bReset = el('button', { class: 'btn ghost small', type: 'button' }, 'Reset'), bUndo = el('button', { class: 'btn ghost small', type: 'button' }, 'Undo'), bRand = el('button', { class: 'btn ghost small', type: 'button' }, 'Random action');
    bReset.addEventListener('click', () => { reset(); });
    bUndo.addEventListener('click', () => { if (hist.length) { s = hist.pop(); draw(); } });
    bRand.addEventListener('click', () => { const a = actions(); if (a.length) act(a[Math.floor(Math.random() * a.length)].fn); });
    const bDemo = el('button', { class: 'btn ghost small', type: 'button' }, 'Demo: A and B request at the same time');
    bDemo.addEventListener('click', () => { reset(); s = D().raRequest(s, 0); s = D().raRequest(s, 1); hist = [D().raInit(n)]; draw(); });
    c.append(el('div', { class: 'controls' }, el('label', null, 'Nodes ', seg(['3', '4', '5'], String(n), v => { n = +v; reset(); }))), el('div', { class: 'btn-row' }, bReset, bUndo, bRand, bDemo), banner, fig, nodesBox, msgBox,
      el('details', { open: true }, el('summary', { style: { cursor: 'pointer', fontWeight: 600 } }, 'Event log'), logBox));
    function reset() { s = D().raInit(n); hist = []; draw(); }
    function act(fn) { hist.push(s); s = fn(); draw(); }
    function actions() {
      const a = [];
      s.nodes.forEach((x, i) => { if (!x.req) a.push({ fn: () => D().raRequest(s, i) }); if (x.inCS) a.push({ fn: () => D().raRelease(s, i) }); });
      s.msgs.forEach(m => a.push({ fn: () => D().raDeliver(s, m.id) }));
      return a;
    }
    const pos = i => { const ang = -Math.PI / 2 + (2 * Math.PI * i) / n; return [260 + 170 * Math.cos(ang), 150 + 115 * Math.sin(ang)]; };
    function draw() {
      // figure
      const svg = sv('svg', { viewBox: '0 0 520 300', width: 520, height: 300, class: 'gantt', style: 'max-width:100%' });
      const defs = sv('defs', {});
      ['req', 'rep'].forEach(k => { const m = sv('marker', { id: 'ra' + k + uid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }); m.append(sv('path', { d: 'M0,0 L10,5 L0,10 z', fill: k === 'req' ? 'var(--t2)' : 'var(--ok)' })); defs.append(m); });
      svg.append(defs);
      const pairCount = {};
      s.msgs.forEach(m => {
        const [x1, y1] = pos(m.from), [x2, y2] = pos(m.to);
        const keyp = m.from + '-' + m.to; const k = pairCount[keyp] = (pairCount[keyp] || 0) + 1;
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux, off = 10 + 12 * (k - 1);
        const sx = x1 + ux * 34 + nx * off, sy = y1 + uy * 34 + ny * off, ex = x2 - ux * 34 + nx * off, ey = y2 - uy * 34 + ny * off;
        const col = m.type === 'request' ? 'var(--t2)' : 'var(--ok)';
        svg.append(sv('line', { x1: sx, y1: sy, x2: ex, y2: ey, stroke: col, 'stroke-width': 2, 'stroke-dasharray': m.type === 'reply' ? '5 3' : '', 'marker-end': `url(#ra${m.type === 'request' ? 'req' : 'rep'}${uid})` }));
        svg.append(sv('text', { x: (sx + ex) / 2 + nx * 9, y: (sy + ey) / 2 + ny * 9 + 4, 'text-anchor': 'middle', 'font-size': 11, fill: col, 'font-weight': 700 }, m.type === 'request' ? 'req ' + m.num : 'reply'));
      });
      s.nodes.forEach((x, i) => {
        const [cx, cy] = pos(i);
        const fill = x.inCS ? 'var(--ok-soft)' : x.req ? 'var(--warn-soft)' : 'var(--surface)', stroke = x.inCS ? 'var(--ok)' : x.req ? 'var(--warn)' : 'var(--border)';
        svg.append(sv('circle', { cx, cy, r: 30, fill, stroke, 'stroke-width': 2.5 }));
        svg.append(sv('text', { x: cx, y: cy - 3, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 700, fill: 'currentColor' }, names[i]));
        svg.append(sv('text', { x: cx, y: cy + 14, 'text-anchor': 'middle', 'font-size': 10.5, fill: 'currentColor' }, x.inCS ? 'in CS' : x.req ? `#${x.myNum}  ${x.replies}/${n - 1}` : 'idle'));
      });
      fig.innerHTML = ''; fig.append(svg);
      // node cards
      nodesBox.innerHTML = '';
      s.nodes.forEach((x, i) => {
        const b1 = el('button', { class: 'btn small', type: 'button', disabled: x.req }, 'request CS'); b1.addEventListener('click', () => act(() => D().raRequest(s, i)));
        const b2 = el('button', { class: 'btn ghost small', type: 'button', disabled: !x.inCS }, 'leave CS'); b2.addEventListener('click', () => act(() => D().raRelease(s, i)));
        nodesBox.append(el('div', { class: 'ra-node' + (x.inCS ? ' cs' : x.req ? ' wait' : '') },
          el('b', null, 'Node ' + names[i]),
          el('div', { class: 'mono', style: { fontSize: '12.5px' } }, `requestCS = ${x.req}`, el('br'), `myNum = ${x.myNum}  highestNum = ${x.highest}`, el('br'), `replies = ${x.replies}/${n - 1}`, el('br'), `deferred = {${x.deferred.map(j => names[j]).join(', ')}}`),
          el('div', { class: 'btn-row' }, b1, b2)));
      });
      // messages
      msgBox.innerHTML = '';
      if (s.msgs.length) {
        msgBox.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, 'Messages in transit. The network may deliver them in any order: pick one.'));
        msgBox.append(el('div', { class: 'btn-row' }, ...s.msgs.map(m => { const b = el('button', { class: 'btn ghost small', type: 'button' }, `deliver ${m.type === 'request' ? `request(${m.num}, ${names[m.from]})` : 'reply'} ${names[m.from]} → ${names[m.to]}`); b.addEventListener('click', () => act(() => D().raDeliver(s, m.id))); return b; })));
      }
      // banner
      const cs = D().raInCS(s);
      const sumDef = s.nodes.reduce((a, x) => a + x.deferred.length, 0);
      banner.innerHTML = '';
      banner.append(el('div', { class: 'stats' }, st(cs.length ? cs.map(i => names[i]).join(', ') : '—', 'in critical section'), st(s.msgs.length, 'messages in transit'), st(sumDef, 'deferred replies (all nodes)')));
      if (cs.length > 1) banner.append(el('div', { class: 'il-banner bad' }, 'Mutual exclusion violated!'));
      // log
      const txt = { request: e => `${names[e.i]} chooses myNum = ${e.num} and sends request(${e.num}, ${names[e.i]}) to all others`, reply: e => `${names[e.i]} replies to ${names[e.to]}`, defer: e => `${names[e.i]} defers its reply to ${names[e.to]} (its own request has priority)`, enter: e => `${names[e.i]} has all replies: enters its CS`, leave: e => `${names[e.i]} leaves its CS` + (e.replied.length ? ` and replies to deferred ${e.replied.map(j => names[j]).join(', ')}` : '') };
      logBox.innerHTML = s.log.length ? s.log.map((e, k) => `${k + 1}. ${txt[e.ev](e)}`).join('<br>') : '<span class="muted">Nothing yet. Press “request CS” on a node.</span>';
      bUndo.disabled = !hist.length;
    }
    const uid = Math.random().toString(36).slice(2, 7);
    reset();
  };

  /* ---------- Byzantine generals ---------- */
  const PRESETS = {
    'Figs 14.5–14.9: Basil crashes': { names: ['Basil', 'Leo', 'Zoe'], plan: ['A', 'R', 'A'], kind: ['crash', 'loyal', 'loyal'], r1: [['', 'A', '-'], [], []] },
    'Figs 14.10–14.11: Basil is a traitor (3 generals)': { names: ['Basil', 'Leo', 'Zoe'], plan: ['A', 'R', 'A'], kind: ['traitor', 'loyal', 'loyal'], r1: [['', 'A', 'A'], [], []], r2: [[[], ['', '', 'R'], ['', 'R', '']], [], []] },
    'Fig 14.12: Zoe is a traitor (4 generals)': { names: ['Basil', 'Theodora', 'Leo', 'Zoe'], plan: ['A', 'A', 'R', 'R'], kind: ['loyal', 'loyal', 'loyal', 'traitor'], r1: [[], [], [], ['R', 'A', 'R', '']], r2: [[], [], [], [['', 'R', 'A', ''], ['A', '', 'A', ''], ['R', 'R', '', '']]] },
    'Ex. 45, Table 19.1': { names: ['Basil', 'Zoe', 'Leo'], plan: ['A', 'R', 'A'], kind: ['loyal', 'loyal', 'loyal'] },
    'Ex. 45, Table 19.2': { names: ['Basil', 'Zoe', 'Leo'], plan: ['A', 'R', 'A'], kind: ['traitor', 'loyal', 'loyal'], r1: [['', 'A', 'R'], [], []] },
    'Ex. 45, Table 19.3': { names: ['Basil', 'Zoe', 'Leo', 'Kenobi'], plan: ['A', 'A', 'A', 'R'], kind: ['traitor', 'loyal', 'loyal', 'traitor'], r1: [['', 'A', 'A', 'R'], [], [], ['R', 'A', 'R', '']] },
    'Ex. 46, Tables 19.4–19.5': { names: ['Basil', 'Zoe', 'Leo', 'Kenobi'], plan: ['A', 'R', 'R', 'A'], kind: ['loyal', 'loyal', 'traitor', 'loyal'], r1: [[], [], ['R', 'A', '', 'R'], []] },
  };
  W['byzantine'] = function (c, o) {
    let sc, hideKinds = !!o.quizMode;
    const presetNames = o.presets || Object.keys(PRESETS);
    const sel = el('select', null, ...presetNames.map(k => el('option', { value: k }, k)));
    sel.addEventListener('change', () => load(sel.value));
    const editBox = el('div'), resBox = el('div');
    c.append(el('div', { class: 'controls' }, el('label', null, 'Scenario ', sel)), editBox, resBox);
    const deep = x => JSON.parse(JSON.stringify(x));
    function load(name) {
      const p = deep(PRESETS[name]);
      // materialise full matrices from the normalised scenario so that cells can be edited
      const nz = D().byzNormalize(p);
      sc = { names: p.names, plan: p.plan, kind: p.kind, r1: nz.r1, r2: nz.r2 };
      draw();
    }
    const cycle = v => (v === 'A' ? 'R' : v === 'R' ? '-' : 'A');
    const cell = (v, editable, onClick) => {
      const b = el(editable ? 'button' : 'span', { class: 'byz-cell ' + (v === 'A' ? 'a' : v === 'R' ? 'r' : 'n') + (editable ? ' ed' : ''), type: editable ? 'button' : null, title: editable ? 'click to change' : null }, v || '·');
      if (editable) b.addEventListener('click', onClick);
      return b;
    };
    function syncLoyal() { const nz = D().byzNormalize({ names: sc.names, plan: sc.plan, kind: sc.kind, r1: sc.r1, r2: sc.r2 }); sc.r1 = nz.r1; sc.r2 = nz.r2; }
    function draw() {
      syncLoyal();
      const n = sc.names.length;
      editBox.innerHTML = '';
      // generals
      const gt = el('table', { class: 'table' }, el('tr', null, el('th', null, 'General'), el('th', null, 'own plan'), el('th', null, 'behaviour')));
      sc.names.forEach((nm, i) => {
        const ks = el('select', null, ...['loyal', 'traitor', 'crash'].map(k => el('option', { value: k, selected: sc.kind[i] === k }, k)));
        ks.addEventListener('change', () => { sc.kind[i] = ks.value; if (ks.value === 'crash') for (let j = 0; j < n; j++) for (let g = 0; g < n; g++) if (sc.r2[i][j][g] !== '') sc.r2[i][j][g] = '-'; draw(); });
        gt.append(el('tr', null, el('td', null, el('b', null, nm)), el('td', null, cell(sc.plan[i], true, () => { sc.plan[i] = sc.plan[i] === 'A' ? 'R' : 'A'; draw(); })), el('td', null, hideKinds ? '?' : ks)));
      });
      // round 1
      const r1 = el('table', { class: 'table byz' }, el('tr', null, el('th', null, 'from \\ to'), ...sc.names.map(nm => el('th', null, nm))));
      sc.names.forEach((nm, i) => r1.append(el('tr', null, el('th', null, nm), ...sc.names.map((_, j) => el('td', null, i === j ? '' : cell(sc.r1[i][j], sc.kind[i] !== 'loyal', () => { sc.r1[i][j] = cycle(sc.r1[i][j]); draw(); }))))));
      editBox.append(el('div', { class: 'grid2' }, el('div', null, el('h4', null, 'Generals'), gt), el('div', null, el('h4', null, 'Round 1: plans sent'), el('div', { class: 'scroll-x' }, r1),
        el('div', { class: 'muted', style: { fontSize: '12.5px' } }, 'Loyal rows are fixed (they send their own plan). Click a cell of a traitor or crashed general to cycle A → R → – (nothing sent).'))));
      // round 2 (faulty generals only)
      const faulty = sc.names.map((_, i) => i).filter(i => sc.kind[i] !== 'loyal');
      if (faulty.length) {
        const wrap = el('div', null, el('h4', null, 'Round 2: what the faulty generals report'), el('div', { class: 'muted', style: { fontSize: '12.5px' } }, 'Loyal generals relay exactly what they received. Edit what each faulty general tells each recipient about the others.'));
        faulty.forEach(i => {
          const others = sc.names.map((_, g) => g).filter(g => g !== i);
          const t = el('table', { class: 'table byz' }, el('tr', null, el('th', null, `${sc.names[i]} tells \\ about`), ...others.map(g => el('th', null, sc.names[g]))));
          others.forEach(j => t.append(el('tr', null, el('th', null, sc.names[j]), ...others.map(g => el('td', null, g === j ? '' : cell(sc.r2[i][j][g], true, () => { sc.r2[i][j][g] = cycle(sc.r2[i][j][g]); draw(); }))))));
          wrap.append(el('div', { class: 'scroll-x' }, t));
        });
        editBox.append(wrap);
      }
      // results
      const out = D().byzOutcome({ names: sc.names, plan: sc.plan, kind: sc.kind, r1: sc.r1, r2: sc.r2 });
      resBox.innerHTML = '';
      const verdict = (ok, arr) => el('div', { class: 'il-banner ' + (ok ? 'ok' : 'bad') }, (ok ? 'Consensus: ' : 'No consensus: ') + arr.map(x => `${sc.names[x.i]} → ${x.decision}`).join(', '));
      resBox.append(el('div', { class: 'stats' }, st(n, 'generals n'), st(out.t, 'faulty generals t'), st(D().maxTraitors(n), '⌊(n−1)/3⌋ tolerated'), st(out.enough ? 'yes' : 'no', 'n ≥ 3t + 1 ?')));
      // one round
      const one = el('div', { class: 'byz-views' });
      out.one.forEach(v => {
        const t = el('table', { class: 'table' }, el('tr', null, el('th', { colspan: 2 }, `${sc.names[v.i]}’s point of view`)), el('tr', null, el('th', null, 'General'), el('th', null, 'received plan')));
        sc.names.forEach((nm, g) => t.append(el('tr', null, el('td', null, nm), el('td', null, cell(v.recv[g] || '-', false)))));
        t.append(el('tr', null, el('th', null, 'majority'), el('th', null, cell(v.decision, false))));
        one.append(t);
      });
      resBox.append(el('h4', null, 'One-round algorithm (Fig 14.4)'), el('div', { class: 'scroll-x' }, one), verdict(out.oneOK, out.one));
      // two rounds
      const two = el('div', { class: 'byz-views' });
      out.two.forEach(v => {
        const reporters = sc.names.map((_, h) => h).filter(h => h !== v.i);
        const t = el('table', { class: 'table' }, el('tr', null, el('th', { colspan: 3 + reporters.length }, sc.names[v.i])),
          el('tr', null, el('th', null, 'General'), el('th', null, 'Plan'), ...reporters.map(h => el('th', { class: 'muted' }, 'by ' + sc.names[h])), el('th', null, 'Majority')));
        v.rows.forEach(r => {
          t.append(el('tr', null, el('td', null, sc.names[r.g]), el('td', null, cell(r.plan || '-', false)),
            ...reporters.map(h => { const rep = r.reports.find(x => x.by === h); return el('td', null, rep ? cell(rep.val || '-', false) : ''); }),
            el('td', null, cell(r.maj, false))));
        });
        t.append(el('tr', null, el('th', { colspan: 2 + reporters.length }, 'final plan = majority'), el('th', null, cell(v.decision, false))));
        two.append(t);
      });
      resBox.append(el('h4', null, 'Two-round algorithm (Fig 14.7)'), el('div', { class: 'scroll-x' }, two), verdict(out.twoOK, out.two),
        el('div', { class: 'muted', style: { fontSize: '12.5px' } }, 'Majorities ignore “–” (no message). A tie gives R (retreat).'));
    }
    load(presetNames[0]);
  };

  /* ---------- Table 14.1: n ≥ 3t + 1 ---------- */
  W['byz-scaling'] = function (c) {
    let n = 7;
    const out = el('div');
    c.append(el('div', { class: 'controls' }, slider('Generals n ', 1, 25, n, v => { n = v; run(); })), out);
    function run() {
      const t = D().maxTraitors(n);
      out.innerHTML = '';
      out.append(el('div', { class: 'stats' }, st(t, 'max traitors t = ⌊(n−1)/3⌋'), st(t + 1, 'rounds needed (t + 1)'), st(n - t, 'loyal generals at least')));
      const rows = [];
      for (let k = 0; k <= 6; k++) rows.push(el('tr', { class: D().maxTraitors(n) === k ? 'sel' : '' }, el('td', null, k === 0 ? 3 : 3 * k + 1), el('td', null, k), el('td', null, k + 1)));
      out.append(el('table', { class: 'table' }, el('tr', null, el('th', null, 'generals n (minimum)'), el('th', null, 'traitors t'), el('th', null, 'rounds t + 1')), ...rows));
    }
    run();
  };
})();
