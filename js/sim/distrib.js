/* Distributed algorithms engine (syllabus Chapter 14): Ricart–Agrawala and Byzantine generals.
 * Works in the browser (window.RT.dist) and in Node (module.exports).
 */
(function (root) {
  'use strict';

  /* ---------- Ricart–Agrawala (Fig 14.2) ----------
   * Node state: {req (requestCS), myNum, highest (highestNum), deferred:[ids], replies, inCS}
   * Messages in transit: {id, type:'request'|'reply', from, to, num}
   */
  const lessRA = (n1, i, n2, j) => n1 < n2 || (n1 === n2 && i < j); // requestedNum ≪ myNum, ties by node id
  function raInit(n) {
    return { n, nodes: Array.from({ length: n }, () => ({ req: false, myNum: 0, highest: 0, deferred: [], replies: 0, inCS: false })), msgs: [], seq: 0, log: [] };
  }
  const raClone = s => JSON.parse(JSON.stringify(s));
  function send(s, type, from, to, num) { s.msgs.push({ id: ++s.seq, type, from, to, num }); }
  /** Main process, lines up to "await replies": node i asks for the critical section. */
  function raRequest(s0, i) {
    const s = raClone(s0), me = s.nodes[i];
    if (me.req) return s0;
    me.req = true; me.myNum = me.highest + 1; me.replies = 0;
    for (let j = 0; j < s.n; j++) if (j !== i) send(s, 'request', i, j, me.myNum);
    s.log.push({ ev: 'request', i, num: me.myNum });
    if (s.n === 1) me.inCS = true;
    return s;
  }
  /** Deliver one message in transit (any order: the network does not preserve order). */
  function raDeliver(s0, id) {
    const s = raClone(s0), k = s.msgs.findIndex(m => m.id === id);
    if (k < 0) return s0;
    const m = s.msgs.splice(k, 1)[0], rcv = s.nodes[m.to];
    if (m.type === 'request') {
      rcv.highest = Math.max(rcv.highest, m.num);
      if (!rcv.req || lessRA(m.num, m.from, rcv.myNum, m.to)) { send(s, 'reply', m.to, m.from); s.log.push({ ev: 'reply', i: m.to, to: m.from }); }
      else { rcv.deferred.push(m.from); s.log.push({ ev: 'defer', i: m.to, to: m.from }); }
    } else {
      rcv.replies++;
      if (rcv.replies === s.n - 1) { rcv.inCS = true; s.log.push({ ev: 'enter', i: m.to }); }
    }
    return s;
  }
  /** Node i leaves its critical section: requestCS ← false, reply to every deferred node. */
  function raRelease(s0, i) {
    const s = raClone(s0), me = s.nodes[i];
    if (!me.inCS) return s0;
    me.inCS = false; me.req = false;
    me.deferred.forEach(j => send(s, 'reply', i, j));
    s.log.push({ ev: 'leave', i, replied: me.deferred.slice() });
    me.deferred = [];
    return s;
  }
  const raInCS = s => s.nodes.map((x, i) => (x.inCS ? i : -1)).filter(i => i >= 0);

  /* ---------- Byzantine generals ----------
   * Scenario: {names, plan:['A'|'R'], kind:['loyal'|'traitor'|'crash'],
   *            r1[from][to] ∈ {'A','R','-'},  r2[from][to][about] ∈ {'A','R','-'}}
   * Loyal generals send their plan in round 1 and relay faithfully what they received in round 2.
   */
  function majority(vals) {
    let a = 0, r = 0;
    vals.forEach(x => { if (x === 'A') a++; else if (x === 'R') r++; });
    if (!a && !r) return '-';
    return a > r ? 'A' : 'R'; // tie → R
  }
  function byzNormalize(sc) {
    const n = sc.names.length;
    const r1 = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? '' : (sc.r1 && sc.r1[i] && sc.r1[i][j]) || sc.plan[i])));
    for (let i = 0; i < n; i++) if (sc.kind[i] === 'loyal') for (let j = 0; j < n; j++) if (j !== i) r1[i][j] = sc.plan[i];
    const r2 = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Array.from({ length: n }, (_, g) => {
      if (i === j || g === i || g === j) return '';
      if (sc.kind[i] === 'loyal') return r1[g][i];
      const given = sc.r2 && sc.r2[i] && sc.r2[i][j] && sc.r2[i][j][g];
      if (given) return given;
      return sc.kind[i] === 'crash' ? '-' : r1[g][i]; // a crashed general sends nothing more; a traitor relays the truth unless told otherwise
    })));
    return Object.assign({}, sc, { n, r1, r2 });
  }
  /** One-round algorithm (Fig 14.4) from general me's point of view. */
  function oneRound(sc, me) {
    const recv = sc.names.map((_, g) => (g === me ? sc.plan[me] : sc.r1[g][me]));
    return { recv, decision: majority(recv) };
  }
  /** Two-round algorithm (Fig 14.7): first vote per general, second vote on majorityPlan. */
  function twoRound(sc, me) {
    const rows = sc.names.map((_, g) => {
      if (g === me) return { g, plan: sc.plan[me], reports: [], maj: sc.plan[me] };
      const reports = sc.names.map((_, h) => (h === me || h === g ? null : { by: h, val: sc.r2[h][me][g] })).filter(Boolean);
      const maj = majority([sc.r1[g][me], ...reports.map(r => r.val)]);
      return { g, plan: sc.r1[g][me], reports, maj };
    });
    return { rows, decision: majority(rows.map(r => r.maj)) };
  }
  function byzOutcome(sc0) {
    const sc = byzNormalize(sc0);
    const loyal = sc.names.map((_, i) => i).filter(i => sc.kind[i] === 'loyal');
    const one = loyal.map(i => ({ i, ...oneRound(sc, i) })), two = loyal.map(i => ({ i, ...twoRound(sc, i) }));
    const agree = arr => arr.length > 0 && arr.every(x => x.decision === arr[0].decision);
    const t = sc.kind.filter(k => k !== 'loyal').length;
    return { sc, loyal, one, two, oneOK: agree(one), twoOK: agree(two), t, n: sc.n, enough: sc.n >= 3 * t + 1 };
  }
  /** Table 14.1: maximal number of traitors and rounds for n generals. */
  const maxTraitors = n => Math.floor((n - 1) / 3);

  const api = { lessRA, raInit, raRequest, raDeliver, raRelease, raInCS, majority, byzNormalize, oneRound, twoRound, byzOutcome, maxTraitors };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.RT = root.RT || {}; root.RT.dist = api; }
})(typeof window !== 'undefined' ? window : globalThis);
