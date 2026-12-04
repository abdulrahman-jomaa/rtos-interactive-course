// Node tests for the scheduling engine, checked against syllabus figures.
const S = require('../js/sim/scheduler.js');
let fail = 0;
const eq = (name, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : `\n  got ${JSON.stringify(a)}\n  exp ${JSON.stringify(b)}`)); };
const trace = (r) => r.slots.map(s => s[0] === null ? '.' : String(r.jobs[s[0]].task + 1)).join('');

// Fig 2.4: ACC with RM  (tau1: C4 T20, tau2: C2 T10, tau3: C3 T5)
const acc = [{O:0,C:4,D:20,T:20},{O:0,C:2,D:10,T:10},{O:0,C:3,D:5,T:5}];
eq('Fig2.4 ACC RM', trace(S.simulate(acc,{policy:'RM',horizon:20})), '33322333113332233311');
eq('ACC U = 1', S.utilisation(acc), 1);
eq('ACC RR misses', S.simulate(acc,{policy:'RR',horizon:30}).misses.length > 0, true);
// Fig 2.8: FTP tau1 > tau2, tau1:(T5,D4,C2) tau2:(T4,D4,C2)
const s13 = [{O:0,C:2,D:4,T:5},{O:0,C:2,D:4,T:4}];
eq('Fig2.8 FTP', trace(S.simulate(s13,{policy:'FTP',horizon:24})), '11222112221122.1122.1122');
// Fig 2.9: EDF on System 13
eq('Fig2.9 EDF', trace(S.simulate(s13,{policy:'EDF',horizon:22})), '11222211221122.1122.11');
// Response times from 2.5.10: J11=2, J21=4, J22=4
const r = S.simulate(s13,{policy:'FTP',horizon:20});
eq('Response times', r.responseTimes.filter(x=>x.k<=2).map(x=>[x.task+1,x.k,x.R]), [[1,1,2],[2,1,4],[2,2,4],[1,2,2]]);
eq('hyperperiod', S.hyperperiod(s13), 20);
eq('classes', [S.deadlineClass(acc), S.deadlineClass(s13), S.deadlineClass([{C:1,D:6,T:5}])], ['implicit','constrained','arbitrary']);
// Global EDF, 2 processors: every slot uses at most 2 CPUs and no job runs on two CPUs at once
const g = S.simulate([{O:0,C:2,D:3,T:3},{O:0,C:2,D:3,T:3},{O:0,C:2,D:3,T:3}],{policy:'EDF',m:2,horizon:6});
eq('global no parallel job', g.slots.every(s => s[0]===null || s[0]!==s[1]), true);
// demandBy: U>1 eventually exceeds t
const over = [{O:0,C:3,D:4,T:4},{O:0,C:2,D:5,T:5}];
eq('demand exceeds', S.demandBy(over,20) > 20, true);

// ---- Chapter 3–5 analysis ----
const mk = a => a.map(([O,C,D,T])=>({O,C,D,T}));
const s24 = mk([[0,2,5,5],[0,3,10,10]]);
eq('Fig3.1 idle points', S.idlePoints(S.simulate(s24,{policy:'RM',horizon:10})), [0,5,7,8,9,10]);
const s30 = mk([[0,2,8,8],[0,3,11,11],[0,5,15,15]]);
eq('Fig3.2 trace', trace(S.simulate(s30,{policy:'RM',horizon:15})), '112223331132223');
eq('Eq3.2 r3 iterations', S.rtaAll(s30,'RM')[2].iters, [5,10,12,15,15]);
const s36 = mk([[0,52,110,100],[0,52,154,140]]);
eq('Fig3.3 RM miss at 154', S.simulate(s36,{policy:'RM',horizon:300}).misses.map(m=>m.t), [154]);
eq('Fig3.4 swapped R(J11),R(J12)', S.simulate(s36,{policy:'FTP',order:[1,0],horizon:300}).responseTimes.filter(x=>x.task===0).slice(0,2).map(x=>x.R), [104,108]);
const s47 = mk([[0,7,10,10],[0,1,16,16],[4,3,15,15]]);
eq('System47 S and P', [S.startS(s47,[0,1,2]), S.hyperperiod(s47)], [[0,0,4],240]);
const s48 = mk([[10,1,12,12],[0,6,12,12],[0,3,8,8]]);
eq('Fig3.8 feasible order', S.simulate(s48,{policy:'FTP',order:[2,1,0],horizon:40}).misses.length, 0);
eq('Fig3.9 DM miss at 12', S.simulate(s48,{policy:'DM',horizon:40}).misses[0].t, 12);
eq('Audsley System48', S.audsley(s48).order, [2,1,0]);
const s113 = mk([[10,1,2,3],[5,2,5,5],[0,3,10,15]]);
eq('Audsley System113', S.audsley(s113).order, [0,1,2]);
eq('System113 S', S.startS(s113,[0,1,2]), [10,10,15]);
eq('System111 no FTP order', S.allOrders(mk([[0,3,5,5],[0,2,8,9],[0,1,4,11]])).some(o=>o.feasible), false);
eq('Fig4.1 R(J24)=6', S.simulate(mk([[0,2,4,4],[0,3,7,7]]),{policy:'EDF',horizon:28}).responseTimes.filter(x=>x.task===1).map(x=>x.R), [5,5,5,6]);
const s62 = S.simulate(mk([[0,2,4,4],[2,3,7,4]]),{policy:'EDF',horizon:22});
eq('Fig4.2 miss 21, beta2(6)=2, beta2(10)=1', [s62.misses[0].t, S.configuration(s62,6)[1][2], S.configuration(s62,10)[1][2]], [21,2,1]);
const s67 = mk([[0,4,8,10],[0,5,9,10]]);
eq('Fig5.1/5.2 preemptions', [S.preemptions(S.simulate(s67,{policy:'EDF',horizon:10})), trace(S.simulate(s67,{policy:'LLF',horizon:10})), S.preemptions(S.simulate(s67,{policy:'LLF',horizon:10}))], [0,'121212122.',6]);
eq('busy period System36', S.busyPeriod(s36).L, 260);
eq('C=0 task handled', S.simulate(mk([[0,0,10,10],[0,3,15,15],[0,4,20,20]]),{policy:'RM',horizon:60}).misses.length, 0);
eq('Ex5 coprime RM fails', S.rtaAll(mk([[0,1,3,3],[0,1,4,4],[0,2,5,5]]),'RM')[2].ok, false);

// ---------- Part III ----------
const row = (r, p) => r.slots.map(s => s[p] === null ? '.' : String(r.jobs[s[p]].task + 1)).join('');
const imp = a => a.map(([C, T]) => ({ O: 0, C, D: T, T }));
const g62 = S.simulate(mk([[0,1,4,4],[0,3,5,5],[0,7,20,20]]), { policy: 'DM', m: 2, horizon: 20, assign: 'home' });
eq('Fig6.2 global DM, 2 migrations', [row(g62, 0), row(g62, 1), S.migrations(g62).length], ['133313331...1...1...', '222.3222..222..222..', 2]);
eq('Fig8.2 anomaly T1=5: miss at 8', S.simulate(mk([[0,1,2,5],[0,3,3,5],[0,7,8,20]]), { policy: 'DM', m: 2, horizon: 20 }).misses[0].t, 8);
eq('Fig8.1 T1=4 ok', S.simulate(mk([[0,1,2,4],[0,3,3,5],[0,7,8,20]]), { policy: 'DM', m: 2, horizon: 20 }).misses.length, 0);
eq('Lemma74 System75 global FTP ok', S.simulate(mk([[0,2,2,3],[0,3,3,4],[0,5,12,12]]), { policy: 'FTP', m: 2, horizon: 24 }).misses.length, 0);
const s77 = mk([[0,2,2,3],[0,3,3,4],[0,4,12,12],[0,3,12,12]]);
eq('Lemma76 System77 no global FTP order', S.permutations([0,1,2,3]).some(o => !S.simulate(s77, { policy: 'FTP', order: o, m: 2, horizon: 12 }).misses.length), false);
eq('System77 partitioned EDF ok', S.simulate(s77, { policy: 'EDF', m: 2, horizon: 24, partition: [0,1,0,1] }).misses.length, 0);
const f71 = imp([[75,100],[70,100],[60,100],[50,100],[35,100],[20,100],[10,100]]);
eq('Fig7.1 NFD/FFD/WFD', ['next','first','worst'].map(fit => { const b = S.binPack(f71, 4, { fit }); return [b.ok, b.assign.map(x => x + 1).join('')]; }), [[false,'12344--'.replace(/-/g,'0')],[true,'1234312'],[true,'1234432']]);
const s118 = imp([[1,5],[3,12],[1,10],[5,20],[2,10],[5,20],[25,30],[1,20]]);
eq('Ex31 FFDU test inconclusive', S.ffduTest(s118, 3).ok, false);
eq('Ex32 FFDU partition', S.binPack(s118, 3).bins.map(b => b.map(i => i + 1)), [[7,3,8],[2,4,6,1],[5]]);
eq('System95 EDF(k) m per k', S.edfkTable(imp([[9,10],[14,19],[1,3],[2,7],[1,5]])).rows.map(x => x.m), [16,5,3,4,5]);
const s119 = imp([[14,19],[1,3],[2,7],[1,5],[1,10]]);
eq('Ex33/34 System119', [S.globalEdfTest(s119, 1).mMin, S.edfkTable(s119).kMin, S.edfkTable(s119).mMin], [4,2,2]);
eq('Dhall: global EDF fails at U=1.45', S.simulate(imp([[1,5],[1,4],[8,8]]), { policy: 'EDF', m: 2, horizon: 40 }).misses.length > 0, true);
eq('Dhall: PFAIR ok', S.simulate(imp([[1,5],[1,4],[8,8]]), { policy: 'PFAIR', m: 2, horizon: 40 }).misses.length, 0);
{ let bad = 0; const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  for (let it = 0; it < 600; it++) { const m = rnd(2, 3); const ts = imp(Array.from({ length: rnd(2, 5) }, () => { const T = rnd(2, 10); return [rnd(1, T), T]; }));
    if (S.utilisation(ts) > m || S.hyperperiod(ts) > 400) continue;
    const x = S.simulate(ts, { policy: 'PFAIR', m, horizon: S.hyperperiod(ts) });
    if (x.misses.length || ts.some((_, i) => S.lagSeries(x, i).some(l => l <= -1 || l >= 1))) bad++; }
  eq('PFAIR: |lag| < 1 and no miss on random feasible sets', bad, 0); }

// ---------- Part IV: parallel algorithms ----------
{ const P = require('../js/sim/parallel.js');
  eq('Amdahl f=0.2 n=4', P.amdahl(4, 0.2), 2.5);
  eq('Amdahl limit f=5%', P.amdahlLimit(0.05), 20);
  eq('bitonic 3 5 8 9 7 4 2 1', P.isBitonic([3,5,8,9,7,4,2,1]), true);
  eq('not bitonic 2 6 4 8', P.isBitonic([2,6,4,8]), false);
  eq('Lemma 100 split', P.bitonicSplit([3,5,8,9,7,4,2,1]), { d: [3,4,2,1], e: [7,5,8,9] });
  eq('bitonic stages n=16', [P.bitonicNetwork(16).stages, P.bitonicNetwork(16).comps.length], [10, 80]);
  eq('worked bitonic 8', P.runNetwork(P.bitonicNetwork(8), [7,3,6,8,1,4,2,5]).snaps.map(s => s.join('')), ['73681425','37861452','36875412','36785421','34215678','21345678','12345678']);
  let bad = 0; for (let t = 0; t < 300; t++) { const n = [2,4,8,16][t % 4], a = Array.from({ length: n }, () => Math.floor(Math.random() * 9)); if (JSON.stringify(P.bitonicSort(a)) !== JSON.stringify(a.slice().sort((x, y) => x - y))) bad++;
    if (n >= 2 && P.isBitonic(a)) { const { d, e } = P.bitonicSplit(a); if (!P.isBitonic(d) || !P.isBitonic(e) || Math.max(...d) > Math.min(...e)) bad++; } }
  eq('bitonic sort + Lemma 100 on random inputs', bad, 0);
  eq('rank sort with ties', P.rankSort([4,1,3,5,2,3]), [1,2,3,3,4,5]);
}
// ---------- Part V: concurrency (exhaustive state spaces) ----------
{ const C = require('../js/sim/interleave.js');
  const A = (id, o) => { const r = C.analyse(C.protocol(id, o)); return { mutex: !!r.mutex, dead: !!r.deadlock, live: !!r.livelock, starv: r.starvation.some(Boolean), bad: !!r.bad }; };
  const ok = { mutex: false, dead: false, live: false, starv: false, bad: false };
  eq('Fig 10.3 trivial program: n = 2 or 1', C.analyse(C.protocol('trivial')).finals.sort(), ['n = 1', 'n = 2']);
  eq('split increment loses an update', C.analyse(C.protocol('incr-split')).finals.sort(), ['n = 1', 'n = 2']);
  eq('atomic increment', C.analyse(C.protocol('incr-atomic')).finals, ['n = 2']);
  eq('first attempt: starvation only (NCS may halt)', A('first'), Object.assign({}, ok, { starv: true }));
  eq('first attempt simplified: correct', A('first-simple'), ok);
  const r2 = C.analyse(C.protocol('second-simple'));
  eq('second attempt (Fig 11.5): reaches (p3,q3,true,true)', C.describe(r2.G.P, r2.G.states[r2.mutex.state]), 'p3, q3, wantp = true, wantq = true');
  eq('third attempt: deadlock', A('third').dead, true);
  eq('third attempt: mutual exclusion holds (Ex. 40)', A('third-simple').mutex, false);
  eq('fourth attempt: livelock, no deadlock, mutex holds', [A('fourth').live, A('fourth').dead, A('fourth').mutex], [true, false, false]);
  eq('Dekker: correct', A('dekker'), ok);
  eq('Bakery 2 (Ex. 44): correct', A('bakery2'), ok);
  eq('Bakery N=3 atomic max: correct', A('bakeryN'), ok);
  eq('Bakery non-atomic max without choosing: mutex violated', A('bakery-nochoosing').mutex, true);
  eq('Bakery non-atomic max with choosing: correct', A('bakery-choosing'), ok);
  eq('semaphore, 2 processes: correct', A('sem2'), ok);
  eq('semaphore, 3 processes, set: starvation', A('semN'), Object.assign({}, ok, { starv: true }));
  eq('semaphore, 3 processes, FIFO: correct', A('semN', { fifo: true }), ok);
  eq('merge sort with semaphores: safe and terminates', [A('mergesort').bad, C.analyse(C.protocol('mergesort')).terminates], [false, true]);
  eq('merge sort without semaphores: unsafe', A('mergesort-nosem').bad, true);
  eq('producer/consumer finite buffer: safe, no deadlock', [A('prodcons-fin').bad, A('prodcons-fin').dead], [false, false]);
  eq('finite buffer without notFull: overflow', A('prodcons-nofull').bad, true);
  const pc = C.analyse(C.protocol('prodcons-fin'));
  eq('invariant notEmpty + notFull = N at loop start', pc.G.states.filter(s => s.pc[0] === 0 && s.pc[1] === 0 && !s.b[1]).every(s => s.s.notEmpty.V + s.s.notFull.V === 2), true);
}
// ---------- Chapter 14: distributed algorithms ----------
{ const D = require('../js/sim/distrib.js');
  const dec = o => [o.one.map(x => x.decision).join(''), o.oneOK, o.two.map(x => x.decision).join(''), o.twoOK];
  // Fig 14.5–14.9: Basil crashes after sending A to Leo only.  order: Basil, Leo, Zoe
  const crash = { names: ['Basil', 'Leo', 'Zoe'], plan: ['A', 'R', 'A'], kind: ['crash', 'loyal', 'loyal'], r1: [['', 'A', '-'], [], []] };
  eq('Fig 14.6 one round inconsistent; Figs 14.8/14.9 two rounds A,A', dec(D.byzOutcome(crash)), ['AR', false, 'AA', true]);
  // Figs 14.10/14.11: Basil traitor sends A to both, lies to Leo about Zoe
  const byz3 = { names: ['Basil', 'Leo', 'Zoe'], plan: ['A', 'R', 'A'], kind: ['traitor', 'loyal', 'loyal'], r1: [['', 'A', 'A'], [], []], r2: [[[], ['', '', 'R'], ['', 'R', '']], [], []] };
  eq('Figs 14.10/14.11: Leo R, Zoe A (fails)', dec(D.byzOutcome(byz3)).slice(2), ['RA', false]);
  // Fig 14.12: four generals, Zoe traitor (lies about Theodora)
  const byz4 = { names: ['Basil', 'Theodora', 'Leo', 'Zoe'], plan: ['A', 'A', 'R', 'R'], kind: ['loyal', 'loyal', 'loyal', 'traitor'], r1: [[], [], [], ['R', 'A', 'R', '']], r2: [[], [], [], [['', 'R', 'A', ''], ['A', '', 'A', ''], ['R', 'R', '', '']]] };
  eq('Fig 14.12: four generals, one traitor: consensus', D.byzOutcome(byz4).twoOK, true);
  eq('Ex. 45 Table 19.1', dec(D.byzOutcome({ names: ['Basil', 'Zoe', 'Leo'], plan: ['A', 'R', 'A'], kind: ['loyal', 'loyal', 'loyal'] })).slice(0, 2), ['AAA', true]);
  eq('Ex. 45 Table 19.2', dec(D.byzOutcome({ names: ['Basil', 'Zoe', 'Leo'], plan: ['A', 'R', 'A'], kind: ['traitor', 'loyal', 'loyal'], r1: [['', 'A', 'R'], [], []] })).slice(0, 2), ['AR', false]);
  eq('Ex. 45 Table 19.3', dec(D.byzOutcome({ names: ['Basil', 'Zoe', 'Leo', 'Kenobi'], plan: ['A', 'A', 'A', 'A'], kind: ['traitor', 'loyal', 'loyal', 'traitor'], r1: [['', 'A', 'A', 'R'], [], [], ['R', 'A', 'R', '']] })).slice(0, 2), ['AA', true]);
  const ex46 = D.byzOutcome({ names: ['Basil', 'Zoe', 'Leo', 'Kenobi'], plan: ['A', 'R', 'R', 'A'], kind: ['loyal', 'loyal', 'traitor', 'loyal'], r1: [[], [], ['R', 'A', '', 'R'], []] });
  eq('Ex. 46: one round R,A,R fails; two rounds R,R,R', dec(ex46), ['RAR', false, 'RRR', true]);
  eq('Ex. 46 Table 19.5 (Basil→Zoe reports Leo R, Kenobi A)', [ex46.sc.r2[0][1][2], ex46.sc.r2[0][1][3], ex46.sc.r2[3][2][1]], ['R', 'A', 'R']);
  eq('Table 14.1', [3, 4, 7, 10, 13].map(D.maxTraitors), [0, 1, 2, 3, 4]);
  // Ricart–Agrawala: random runs never put two nodes in the CS, and every request is eventually served
  let viol = 0, stuck = 0;
  for (let run = 0; run < 300; run++) {
    let s = D.raInit(3 + (run % 2)), served = 0;
    for (let k = 0; k < 300; k++) {
      const acts = [];
      s.nodes.forEach((x, i) => { if (!x.req) acts.push(() => D.raRequest(s, i)); if (x.inCS) acts.push(() => D.raRelease(s, i)); });
      s.msgs.forEach(m => acts.push(() => D.raDeliver(s, m.id)));
      const before = D.raInCS(s).length; s = acts[Math.floor(Math.random() * acts.length)]();
      if (D.raInCS(s).length > 1) viol++; if (D.raInCS(s).length > before) served++;
    }
    // drain: deliver everything and release, all pending requests must enter
    for (let k = 0; k < 500; k++) { if (s.msgs.length) s = D.raDeliver(s, s.msgs[0].id); else { const i = s.nodes.findIndex(x => x.inCS); if (i < 0) break; s = D.raRelease(s, i); } if (D.raInCS(s).length > 1) viol++; }
    if (s.nodes.some(x => x.req)) stuck++;
  }
  eq('Ricart–Agrawala: mutual exclusion and no deadlock on random runs', [viol, stuck], [0, 0]);
}
console.log(fail ? `${fail} FAILED` : 'ALL PASS'); process.exit(fail ? 1 : 0);
