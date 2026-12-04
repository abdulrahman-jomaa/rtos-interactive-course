/* Concurrency engine (syllabus Part V): interleavings, state diagrams and correctness checks.
 *
 * A protocol has global variables, optional semaphores and a list of processes. Each process is a list of
 * atomic statements (Definition 105). A state is (program counters, variables, locals, semaphores).
 * Semantics follow Ben-Ari / the syllabus:
 *  - every statement is atomic; one process executes one statement per step (interleaving, Def. 104);
 *  - "await c" busy-waits: when c is false the step leaves the state unchanged (a self-loop);
 *  - wait(S): if S.V > 0 then S.V−− else the process is added to S.L and becomes blocked (not executable);
 *    signal(S): if S.L = ∅ then S.V++ else one blocked process is woken (any of them for a set,
 *    the oldest for a FIFO queue) and continues after its wait.
 * Checks (exhaustive search of the reachable states):
 *  - mutual exclusion: two processes in their critical section at the same time;
 *  - deadlock: no process can make the state change, and not every process has terminated;
 *  - livelock: an infinite fair scenario where processes keep moving, someone wants to enter, nobody enters;
 *  - starvation of a process i: an infinite fair scenario where i wants to enter and never does.
 *  A scenario is fair when every process either executes infinitely often, or is blocked on a semaphore,
 *  or stays in its non-critical section (it may halt there).
 * Works in the browser (window.RT.conc) and in Node (module.exports).
 */
(function (root) {
  'use strict';

  /* ---------- statement builders ---------- */
  const S = {
    ncs: (t) => ({ t: t || 'non-critical section', kind: 'ncs', exec: () => undefined }),
    cs: (t) => ({ t: t || 'critical section', kind: 'cs', cs: true, exec: () => undefined }),
    do: (t, fn, o) => Object.assign({ t, kind: 'do', exec: (v, L, me) => { const r = fn(v, L, me); return typeof r === 'number' ? r : undefined; } }, o),
    await: (t, cond, o) => Object.assign({ t, kind: 'await', exec: (v, L, me) => (cond(v, L, me) ? undefined : false) }, o),
    br: (t, cond, elseTo, o) => Object.assign({ t, kind: 'br', exec: (v, L, me) => (cond(v, L, me) ? undefined : elseTo) }, o),
    wait: (sem, o) => Object.assign({ t: 'wait(' + sem + ')', kind: 'wait', sem }, o),
    signal: (sem, o) => Object.assign({ t: 'signal(' + sem + ')', kind: 'signal', sem }, o),
  };
  const clone = x => JSON.parse(JSON.stringify(x));

  function initState(P) {
    const n = P.procs.length;
    const sems = {};
    for (const k in (P.sems || {})) sems[k] = { V: P.sems[k], L: [] };
    return { pc: new Array(n).fill(0), v: clone(P.vars || {}), L: P.procs.map(p => clone(p.locals || {})), b: new Array(n).fill(false), s: sems };
  }
  const key = st => JSON.stringify(st);
  const done = (P, st, i) => st.pc[i] >= P.procs[i].code.length;
  const stmt = (P, st, i) => P.procs[i].code[st.pc[i]];
  const inCS = (P, st, i) => !done(P, st, i) && !!stmt(P, st, i).cs;

  /** Sections of each process: 'ncs', 'pre', 'cs', 'post' per statement index (null when the process has no critical section). */
  function sections(P) {
    return P.procs.map(p => {
      const ci = p.code.findIndex(x => x.cs);
      if (ci < 0) return null;
      const ni = p.code.findIndex(x => x.kind === 'ncs');
      return p.code.map((x, k) => (k === ni ? 'ncs' : k === ci ? 'cs' : k < ci && k > ni ? 'pre' : k > ci ? 'post' : 'pre'));
    });
  }

  /** All successors of state st for process i: [{state, self}] (several when a signal can wake different processes). */
  function successors(P, st, i) {
    if (done(P, st, i) || st.b[i]) return [];
    const p = P.procs[i], s = p.code[st.pc[i]];
    const adv = (ns, to) => { ns.pc[i] = to == null ? st.pc[i] + 1 : to; if (ns.pc[i] >= p.code.length && p.loop !== false) ns.pc[i] = 0; return ns; };
    if (s.kind === 'wait') {
      const ns = clone(st), sem = ns.s[s.sem];
      if (sem.V > 0) { sem.V--; return [{ state: adv(ns) }]; }
      sem.L.push(i); ns.b[i] = true; // blocked: it will continue after the wait when woken
      return [{ state: ns }];
    }
    if (s.kind === 'signal') {
      const sem = st.s[s.sem];
      if (!sem.L.length) { const ns = clone(st); ns.s[s.sem].V++; return [{ state: adv(ns) }]; }
      const choices = P.fifo ? [0] : sem.L.map((_, k) => k);
      return choices.map(k => {
        const ns = clone(st), q = ns.s[s.sem].L.splice(k, 1)[0];
        ns.b[q] = false; ns.pc[q] = ns.pc[q] + 1;
        if (ns.pc[q] >= P.procs[q].code.length && P.procs[q].loop !== false) ns.pc[q] = 0;
        return { state: adv(ns), woke: q };
      });
    }
    const ns = clone(st);
    const r = s.exec(ns.v, ns.L[i], i);
    if (r === false) return [{ state: st, self: true }];
    adv(ns, r);
    const self = key(ns) === key(st);
    return [{ state: self ? st : ns, self }];
  }

  /* ---------- exhaustive exploration ---------- */
  function explore(P, opts) {
    opts = opts || {};
    const max = opts.maxStates || P.maxStates || 30000;
    const init = initState(P), n = P.procs.length;
    const states = [init], idx = new Map([[key(init), 0]]), parent = [null], edges = [], out = [[]], frontier = new Set();
    let truncated = false;
    for (let h = 0; h < states.length; h++) {
      const st = states[h];
      for (let i = 0; i < n; i++) {
        for (const sc of successors(P, st, i)) {
          if (P.bound && !P.bound(sc.state)) { frontier.add(h); continue; }
          const k = key(sc.state);
          let to = idx.get(k);
          if (to == null) {
            if (states.length >= max) { truncated = true; frontier.add(h); continue; }
            to = states.length; states.push(sc.state); idx.set(k, to); parent.push({ from: h, pid: i, woke: sc.woke }); out.push([]);
          }
          const e = { from: h, to, pid: i, self: to === h, woke: sc.woke };
          edges.push(e); out[h].push(e);
        }
      }
    }
    return { P, states, edges, out, parent, frontier, truncated, n };
  }

  /** Path (list of steps) from the initial state to state s, following BFS parents (a shortest scenario). */
  function pathTo(G, s) {
    const steps = [];
    while (G.parent[s]) { const p = G.parent[s]; steps.push({ pid: p.pid, from: p.from, to: s, woke: p.woke }); s = p.from; }
    return steps.reverse();
  }
  /** Shortest path inside a set of states (allowed) from a to b, using non-self edges. */
  function innerPath(G, allowed, a, b) {
    if (a === b) return [];
    const prev = new Map([[a, null]]), q = [a];
    for (let h = 0; h < q.length; h++) {
      const u = q[h];
      for (const e of G.out[u]) {
        if (e.self || !allowed.has(e.to) || prev.has(e.to)) continue;
        prev.set(e.to, e); if (e.to === b) { const p = []; let x = e; while (x) { p.push({ pid: x.pid, from: x.from, to: x.to, woke: x.woke }); x = prev.get(x.from); } return p.reverse(); }
        q.push(e.to);
      }
    }
    return null;
  }

  /** Tarjan's SCCs on the subgraph induced by `allowed` (iterative). Returns arrays of state indices. */
  function sccs(G, allowed) {
    let index = 0; const idx = new Map(), low = new Map(), on = new Set(), stack = [], res = [];
    for (const s0 of allowed) {
      if (idx.has(s0)) continue;
      const work = [[s0, 0]]; idx.set(s0, index); low.set(s0, index); index++; stack.push(s0); on.add(s0);
      while (work.length) {
        const top = work[work.length - 1], u = top[0], es = G.out[u];
        if (top[1] < es.length) {
          const e = es[top[1]++]; const w = e.to;
          if (!allowed.has(w)) continue;
          if (!idx.has(w)) { idx.set(w, index); low.set(w, index); index++; stack.push(w); on.add(w); work.push([w, 0]); }
          else if (on.has(w)) low.set(u, Math.min(low.get(u), idx.get(w)));
        } else {
          work.pop();
          if (work.length) { const p = work[work.length - 1][0]; low.set(p, Math.min(low.get(p), low.get(u))); }
          if (low.get(u) === idx.get(u)) { const comp = []; let w; do { w = stack.pop(); on.delete(w); comp.push(w); } while (w !== u); res.push(comp); }
        }
      }
    }
    return res;
  }

  /** Is the SCC (with its internal edges) a fair infinite scenario? Returns the internal edges or null. */
  function fairCycle(G, comp, secs) {
    const set = new Set(comp), P = G.P;
    const inner = [];
    comp.forEach(u => G.out[u].forEach(e => { if (set.has(e.to)) inner.push(e); }));
    if (!inner.length) return null;
    for (let j = 0; j < G.n; j++) {
      if (inner.some(e => e.pid === j)) continue;
      if (comp.some(u => G.states[u].b[j])) continue; // blocked on a semaphore
      if (comp.every(u => done(P, G.states[u], j))) continue;
      if (secs[j] && comp.every(u => !done(P, G.states[u], j) && secs[j][G.states[u].pc[j]] === 'ncs')) continue; // halted in its NCS
      return null;
    }
    return inner;
  }
  /** Build a lasso (prefix + cycle) through a fair SCC, using at least one edge of every process that moves. */
  function lasso(G, comp, inner) {
    const set = new Set(comp), s0 = comp.reduce((a, b) => (pathTo(G, a).length <= pathTo(G, b).length ? a : b));
    const cycle = []; let cur = s0;
    const pids = [...new Set(inner.map(e => e.pid))];
    for (const j of pids) {
      const e = inner.find(x => x.pid === j && !x.self) || inner.find(x => x.pid === j);
      const p = innerPath(G, set, cur, e.from); if (!p) return null;
      cycle.push(...p, { pid: e.pid, from: e.from, to: e.to, woke: e.woke }); cur = e.to;
    }
    const back = innerPath(G, set, cur, s0); if (!back) return null;
    cycle.push(...back);
    return { prefix: pathTo(G, s0), cycle };
  }

  /** Run every check. Returns {states, edges, mutex, deadlock, livelock, starvation[], bad, truncated}. */
  function analyse(P, opts) {
    const G = explore(P, opts), secs = sections(P), n = G.n;
    const res = { G, states: G.states.length, edges: G.edges.filter(e => !e.self).length, truncated: G.truncated, bounded: G.frontier.size > 0, hasCS: secs.some(Boolean) };
    // safety: first reachable bad state (BFS order = shortest scenario)
    const firstBad = pred => { for (let s = 0; s < G.states.length; s++) if (pred(G.states[s])) return { state: s, path: pathTo(G, s) }; return null; };
    res.mutex = res.hasCS ? firstBad(st => { let c = 0; for (let i = 0; i < n; i++) if (inCS(P, st, i)) c++; return c >= 2; }) : null;
    res.bad = P.bad ? firstBad(st => !!P.bad(st)) : null;
    if (res.bad) res.bad.msg = P.bad(G.states[res.bad.state]);
    // deadlock: no non-self move, not all terminated, not on the exploration frontier
    res.deadlock = null;
    for (let s = 0; s < G.states.length && !res.deadlock; s++) {
      if (G.frontier.has(s)) continue;
      const st = G.states[s];
      if (G.out[s].some(e => !e.self)) continue;
      let allDone = true; for (let i = 0; i < n; i++) if (!done(P, st, i)) allDone = false;
      if (allDone) continue;
      res.deadlock = { state: s, path: pathTo(G, s) };
    }
    const finals = G.states.filter(st => st.pc.every((_, i) => done(P, st, i)));
    res.terminates = finals.length > 0;
    res.finals = [...new Set(finals.map(st => Object.entries(st.v).map(([k, x]) => k + ' = ' + fmtVal(x)).join(', ')))];
    if (!res.hasCS) { res.livelock = null; res.starvation = []; return res; }
    const trying = (st, i) => secs[i] && !done(P, st, i) && secs[i][st.pc[i]] === 'pre';
    // livelock: fair cycle with no process in CS, someone trying throughout, and real (non-self) moves
    const noCS = new Set(); G.states.forEach((st, s) => { let c = false; for (let i = 0; i < n; i++) if (inCS(P, st, i)) c = true; if (!c) noCS.add(s); });
    res.livelock = null;
    for (const comp of sccs(G, noCS)) {
      const inner = fairCycle(G, comp, secs);
      if (!inner || !inner.some(e => !e.self)) continue;
      let someone = false; for (let i = 0; i < n; i++) if (comp.every(u => trying(G.states[u], i))) someone = true;
      if (!someone) continue;
      // a livelock needs at least one trying process that keeps moving (not merely blocked)
      if (!inner.some(e => !e.self && trying(G.states[e.from], e.pid))) continue;
      res.livelock = lasso(G, comp, inner); if (res.livelock) break;
    }
    res.starvation = [];
    for (let i = 0; i < n; i++) {
      if (!secs[i]) { res.starvation.push(null); continue; }
      const allowed = new Set(); G.states.forEach((st, s) => { if (trying(st, i)) allowed.add(s); });
      let found = null;
      for (const comp of sccs(G, allowed)) {
        const inner = fairCycle(G, comp, secs);
        if (!inner) continue;
        found = lasso(G, comp, inner); if (found) break;
      }
      res.starvation.push(found);
    }
    return res;
  }

  /* ---------- describing states ---------- */
  function fmtVal(x) { return Array.isArray(x) ? '[' + x.map(fmtVal).join(', ') + ']' : typeof x === 'boolean' ? (x ? 'true' : 'false') : String(x); }
  function label(P, i, pc) {
    const p = P.procs[i], pre = p.prefix || p.name;
    const shared = P.procs.filter(x => (x.prefix || x.name) === pre).length > 1;
    const l = pc >= p.code.length ? 'end' : pre + (pc + 1);
    return shared ? p.name + '·' + l : (pc >= p.code.length ? p.name + '·end' : l);
  }
  function describe(P, st) {
    const parts = P.procs.map((p, i) => label(P, i, st.pc[i]) + (st.b[i] ? '(blocked)' : ''));
    for (const k in st.v) parts.push(k + ' = ' + fmtVal(st.v[k]));
    for (const k in st.s) parts.push(k + ' = (' + st.s[k].V + ', ' + (st.s[k].L.length ? '{' + st.s[k].L.map(q => P.procs[q].name).join(',') + '}' : '∅') + ')');
    return parts.join(', ');
  }

  /* ---------- protocol library ---------- */
  const two = (mk) => [mk('p', 'q', 'wantp', 'wantq', 1, 2), mk('q', 'p', 'wantq', 'wantp', 2, 1)];
  const B = (st, lim, ...keys) => keys.every(k => (Array.isArray(st.v[k]) ? st.v[k].every(x => x <= lim) : st.v[k] <= lim));
  const lex = (a, i, b, j) => a < b || (a === b && i < j); // (a, i) ≪ (b, j)
  const PROTOCOLS = {
    trivial: () => ({
      title: 'Trivial concurrent program (Fig 10.2)', page: 80, vars: { n: 0 },
      procs: [
        { name: 'p', loop: false, code: [S.do('n ← k1   (k1 = 1)', v => { v.n = 1; })] },
        { name: 'q', loop: false, code: [S.do('n ← k2   (k2 = 2)', v => { v.n = 2; })] },
      ],
    }),
    'incr-atomic': () => ({
      title: 'n ← n + 1 in both processes (atomic)', page: 81, vars: { n: 0 },
      procs: ['p', 'q'].map(nm => ({ name: nm, loop: false, code: [S.do('n ← n + 1', v => { v.n++; })] })),
    }),
    'incr-split': () => ({
      title: 'n ← n + 1 split into load and store', page: 81, vars: { n: 0 },
      procs: ['p', 'q'].map(nm => ({ name: nm, loop: false, locals: { temp: 0 }, code: [S.do('temp ← n', (v, L) => { L.temp = v.n; }), S.do('n ← temp + 1', (v, L) => { v.n = L.temp + 1; })] })),
    }),
    first: () => ({
      title: 'First attempt', page: 85, vars: { turn: 1 },
      procs: two((me, o, w, wo, a, b) => ({ name: me, code: [S.ncs(), S.await(`await turn = ${a}`, v => v.turn === a), S.cs(), S.do(`turn ← ${b}`, v => { v.turn = b; })] })),
    }),
    'first-simple': () => ({
      title: 'First attempt (simplified)', page: 85, vars: { turn: 1 },
      procs: two((me, o, w, wo, a, b) => ({ name: me, code: [S.await(`await turn = ${a}`, v => v.turn === a), S.do(`turn ← ${b}`, v => { v.turn = b; }, { cs: true })] })),
    }),
    second: () => ({
      title: 'Second attempt', page: 86, vars: { wantp: false, wantq: false },
      procs: two((me, o, w, wo) => ({ name: me, code: [S.ncs(), S.await(`await ${wo} = false`, v => !v[wo]), S.do(`${w} ← true`, v => { v[w] = true; }), S.cs(), S.do(`${w} ← false`, v => { v[w] = false; })] })),
    }),
    'second-simple': () => ({
      title: 'Second attempt (simplified)', page: 86, vars: { wantp: false, wantq: false },
      procs: two((me, o, w, wo) => ({ name: me, code: [S.await(`await ${wo} = false`, v => !v[wo]), S.do(`${w} ← true`, v => { v[w] = true; }), S.do(`${w} ← false`, v => { v[w] = false; }, { cs: true })] })),
    }),
    third: () => ({
      title: 'Third attempt', page: 87, vars: { wantp: false, wantq: false },
      procs: two((me, o, w, wo) => ({ name: me, code: [S.ncs(), S.do(`${w} ← true`, v => { v[w] = true; }), S.await(`await ${wo} = false`, v => !v[wo]), S.cs(), S.do(`${w} ← false`, v => { v[w] = false; })] })),
    }),
    'third-simple': () => ({
      title: 'Third attempt (simplified)', page: 87, vars: { wantp: false, wantq: false },
      procs: two((me, o, w, wo) => ({ name: me, code: [S.do(`${w} ← true`, v => { v[w] = true; }), S.await(`await ${wo} = false`, v => !v[wo]), S.do(`${w} ← false`, v => { v[w] = false; }, { cs: true })] })),
    }),
    fourth: () => ({
      title: 'Fourth attempt', page: 87, vars: { wantp: false, wantq: false },
      procs: two((me, o, w, wo) => ({ name: me, code: [S.ncs(), S.do(`${w} ← true`, v => { v[w] = true; }), S.br(`while ${wo}`, v => v[wo], 5), S.do(`    ${w} ← false`, v => { v[w] = false; }), S.do(`    ${w} ← true`, v => { v[w] = true; return 2; }), S.cs(), S.do(`${w} ← false`, v => { v[w] = false; })] })),
    }),
    dekker: () => ({
      title: 'Dekker’s algorithm', page: 88, vars: { wantp: false, wantq: false, turn: 1 },
      procs: two((me, o, w, wo, a, b) => ({ name: me, code: [S.ncs(), S.do(`${w} ← true`, v => { v[w] = true; }), S.br(`while ${wo}`, v => v[wo], 7), S.br(`    if turn = ${b}`, v => v.turn === b, 2), S.do(`        ${w} ← false`, v => { v[w] = false; }), S.await(`        await turn = ${a}`, v => v.turn === a), S.do(`        ${w} ← true`, v => { v[w] = true; return 2; }), S.cs(), S.do(`turn ← ${b}`, v => { v.turn = b; }), S.do(`${w} ← false`, v => { v[w] = false; })] })),
    }),
    bakery2: (o) => {
      const lim = (o && o.bound) || 4;
      return {
        title: 'Bakery algorithm, 2 processes', page: 89, vars: { np: 0, nq: 0 }, bound: st => B(st, lim, 'np', 'nq'), boundNote: `tickets explored up to ${lim}`,
        procs: [
          { name: 'p', code: [S.ncs(), S.do('np ← nq + 1', v => { v.np = v.nq + 1; }), S.await('await nq = 0 or np ≤ nq', v => v.nq === 0 || v.np <= v.nq), S.cs(), S.do('np ← 0', v => { v.np = 0; })] },
          { name: 'q', code: [S.ncs(), S.do('nq ← np + 1', v => { v.nq = v.np + 1; }), S.await('await np = 0 or nq < np', v => v.np === 0 || v.nq < v.np), S.cs(), S.do('nq ← 0', v => { v.nq = 0; })] },
        ],
      };
    },
    bakeryN: (o) => {
      const N = (o && o.N) || 3, lim = (o && o.bound) || 3;
      const nextOther = (j, me) => { j++; if (j === me) j++; return j; };
      return {
        title: `Bakery algorithm, ${N} processes (atomic max)`, page: 89, vars: { number: new Array(N).fill(0) }, bound: st => B(st, lim, 'number'), boundNote: `tickets explored up to ${lim}`,
        procs: Array.from({ length: N }, (_, i) => ({
          name: 'P' + (i + 1), prefix: 'p', locals: { j: 0 }, code: [
            S.ncs(),
            S.do('number[i] ← 1 + max(number)', (v, L, me) => { v.number[me] = 1 + Math.max(...v.number); L.j = nextOther(-1, me); }),
            S.do('for all other processes j', (v, L) => (L.j >= N ? 4 : undefined)),
            S.await('    await number[j] = 0 or number[i] ≪ number[j]', (v, L, me) => v.number[L.j] === 0 || lex(v.number[me], me, v.number[L.j], L.j)),
            S.cs(),
            S.do('number[i] ← 0', (v, L, me) => { v.number[me] = 0; L.j = 0; }),
          ],
        })).map(p => { // after a successful await, move to the next j and go back to the "for all" line
          const aw = p.code[3], ex = aw.exec;
          aw.exec = (v, L, me) => { if (ex(v, L, me) === false) return false; L.j = nextOther(L.j, me); return 2; };
          return p;
        }),
      };
    },
    'bakery-nochoosing': (o) => bakeryNonAtomic(false, o),
    'bakery-choosing': (o) => bakeryNonAtomic(true, o),
    sem2: () => ({
      title: 'Critical section with a semaphore (2 processes)', page: 92, vars: {}, sems: { S: 1 },
      procs: ['p', 'q'].map(nm => ({ name: nm, code: [S.ncs(), S.wait('S'), S.cs(), S.signal('S')] })),
    }),
    semN: (o) => {
      const N = (o && o.N) || 3;
      return {
        title: `Critical section with a semaphore (${N} processes, ${o && o.fifo ? 'FIFO queue' : 'set'})`, page: 93, vars: {}, sems: { S: 1 }, fifo: !!(o && o.fifo),
        procs: Array.from({ length: N }, (_, i) => ({ name: 'P' + (i + 1), prefix: 'p', code: [S.ncs(), S.wait('S'), S.cs(), S.signal('S')] })),
      };
    },
    mergesort: () => ({
      title: 'Merge sort synchronised with semaphores (Fig 13.5)', page: 94, vars: { sorted1: false, sorted2: false, merged: false }, sems: { S1: 0, S2: 0 },
      procs: [
        { name: 'sort1', prefix: 'p', loop: false, code: [S.do('sort 1st half of A', v => { v.sorted1 = true; }), S.signal('S1')] },
        { name: 'sort2', prefix: 'q', loop: false, code: [S.do('sort 2nd half of A', v => { v.sorted2 = true; }), S.signal('S2')] },
        { name: 'merge', prefix: 'r', loop: false, code: [S.wait('S1'), S.wait('S2'), S.do('merge the two halves', v => { v.merged = true; })] },
      ],
      bad: st => (st.pc[2] === 2 && !(st.v.sorted1 && st.v.sorted2) ? 'merge would start before both halves are sorted' : null),
    }),
    'mergesort-nosem': () => ({
      title: 'Merge sort WITHOUT semaphores', page: 94, vars: { sorted1: false, sorted2: false, merged: false },
      procs: [
        { name: 'sort1', prefix: 'p', loop: false, code: [S.do('sort 1st half of A', v => { v.sorted1 = true; })] },
        { name: 'sort2', prefix: 'q', loop: false, code: [S.do('sort 2nd half of A', v => { v.sorted2 = true; })] },
        { name: 'merge', prefix: 'r', loop: false, code: [S.do('merge the two halves', v => { v.merged = true; })] },
      ],
      bad: st => (st.pc[2] === 0 && !(st.v.sorted1 && st.v.sorted2) ? 'merge can start before both halves are sorted' : null),
    }),
    'prodcons-inf': (o) => {
      const lim = (o && o.bound) || 3;
      return {
        title: 'Producer–consumer, infinite buffer', page: 95, vars: { buffer: 0 }, sems: { notEmpty: 0 }, bound: st => st.v.buffer <= lim && st.s.notEmpty.V <= lim, boundNote: `buffer explored up to ${lim} items`,
        procs: [
          { name: 'producer', prefix: 'p', code: [S.do('d ← produce', () => { }), S.do('append(d, buffer)', v => { v.buffer++; }), S.signal('notEmpty')] },
          { name: 'consumer', prefix: 'q', code: [S.wait('notEmpty'), S.do('d ← take(buffer)', v => { v.buffer--; }), S.do('consume(d)', () => { })] },
        ],
        bad: st => (st.v.buffer < 0 ? 'take from an empty buffer' : null),
      };
    },
    'prodcons-fin': (o) => {
      const N = (o && o.N) || 2;
      return {
        title: `Producer–consumer, finite buffer (N = ${N})`, page: 95, vars: { buffer: 0 }, sems: { notEmpty: 0, notFull: N }, N,
        procs: [
          { name: 'producer', prefix: 'p', code: [S.do('d ← produce', () => { }), S.wait('notFull'), S.do('append(d, buffer)', v => { v.buffer++; }), S.signal('notEmpty')] },
          { name: 'consumer', prefix: 'q', code: [S.wait('notEmpty'), S.do('d ← take(buffer)', v => { v.buffer--; }), S.signal('notFull'), S.do('consume(d)', () => { })] },
        ],
        bad: st => (st.v.buffer < 0 ? 'take from an empty buffer' : st.v.buffer > N ? 'append to a full buffer (overflow)' : null),
      };
    },
    'prodcons-nofull': (o) => {
      const N = (o && o.N) || 2;
      return {
        title: `Finite buffer (N = ${N}) WITHOUT the notFull semaphore`, page: 95, vars: { buffer: 0 }, sems: { notEmpty: 0 }, bound: st => st.v.buffer <= N + 1 && st.s.notEmpty.V <= N + 1,
        procs: [
          { name: 'producer', prefix: 'p', code: [S.do('d ← produce', () => { }), S.do('append(d, buffer)', v => { v.buffer++; }), S.signal('notEmpty')] },
          { name: 'consumer', prefix: 'q', code: [S.wait('notEmpty'), S.do('d ← take(buffer)', v => { v.buffer--; }), S.do('consume(d)', () => { })] },
        ],
        bad: st => (st.v.buffer < 0 ? 'take from an empty buffer' : st.v.buffer > N ? 'append to a full buffer (overflow)' : null),
      };
    },
  };

  /** Bakery for N processes where max is computed by reading number[k] one at a time (not atomic). */
  function bakeryNonAtomic(withChoosing, o) {
    const N = (o && o.N) || 2, lim = (o && o.bound) || 3;
    return {
      title: `Bakery, ${N} processes, max not atomic, ${withChoosing ? 'with' : 'WITHOUT'} choosing[]`, page: 90,
      vars: withChoosing ? { choosing: new Array(N).fill(false), number: new Array(N).fill(0) } : { number: new Array(N).fill(0) },
      bound: st => B(st, lim, 'number'), boundNote: `tickets explored up to ${lim}`,
      procs: Array.from({ length: N }, (_, i) => {
        const code = [S.ncs()];
        if (withChoosing) code.push(S.do('choosing[i] ← true', (v, L, me) => { v.choosing[me] = true; }));
        const iMax = code.length;
        // reads one number[k] per step, then writes number[i]
        code.push(S.do('number[i] ← 1 + max(number)   (one read per step)', (v, L, me) => {
          if (L.k < N) { L.mx = Math.max(L.mx, v.number[L.k]); L.k++; return iMax; }
          v.number[me] = 1 + L.mx; L.k = 0; L.mx = 0;
        }));
        if (withChoosing) code.push(S.do('choosing[i] ← false', (v, L, me) => { v.choosing[me] = false; }));
        const iFor = code.length;
        let iCS;
        code.push(S.do('for all other processes j', (v, L, me) => { if (L.j === me) L.j++; if (L.j >= N) { L.j = 0; return iCS; } }));
        if (withChoosing) code.push(S.await('    await choosing[j] = false', (v, L) => !v.choosing[L.j]));
        code.push(S.await('    await number[j] = 0 or number[i] ≪ number[j]', (v, L, me) => v.number[L.j] === 0 || lex(v.number[me], me, v.number[L.j], L.j)));
        const aw = code[code.length - 1], ex = aw.exec;
        aw.exec = (v, L, me) => { if (ex(v, L, me) === false) return false; L.j++; return iFor; };
        iCS = code.length;
        code.push(S.cs(), S.do('number[i] ← 0', (v, L, me) => { v.number[me] = 0; }));
        return { name: 'P' + (i + 1), prefix: 'p', locals: { j: 0, k: 0, mx: 0 }, code };
      }),
    };
  }

  function protocol(id, opts) { const f = PROTOCOLS[id]; if (!f) throw new Error('unknown protocol ' + id); const P = f(opts || {}); P.id = id; return P; }

  const api = { S, protocol, PROTOCOLS: Object.keys(PROTOCOLS), initState, successors, explore, analyse, pathTo, sections, describe, label, inCS, done, key, fmtVal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.RT = root.RT || {}; root.RT.conc = api; }
})(typeof window !== 'undefined' ? window : globalThis);
