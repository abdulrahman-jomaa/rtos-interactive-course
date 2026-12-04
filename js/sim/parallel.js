/* Parallel algorithms engine (syllabus Chapter 9): speed-up, Amdahl, rank sort, bitonic sort.
 * Works in the browser (window.RT.par) and in Node (module.exports) for tests.
 */
(function (root) {
  'use strict';
  const ASC = 1, DESC = 0;

  /** Definition 96: S(n) = t_s / t_p(n). */
  const speedup = (ts, tp) => ts / tp;
  /** Definition 97 (Amdahl): S(n) = n / (1 + (n-1) f). */
  const amdahl = (n, f) => n / (1 + (n - 1) * f);
  const amdahlLimit = f => (f > 0 ? 1 / f : Infinity);

  /** Rank sort (Algorithm 2). Ties are broken by index so that equal values get distinct ranks. */
  function rankOf(a, i) {
    let r = 0;
    for (let j = 0; j < a.length; j++) if (a[j] < a[i] || (a[j] === a[i] && j < i)) r++;
    return r;
  }
  function rankSort(a) {
    const b = new Array(a.length);
    for (let i = 0; i < a.length; i++) b[rankOf(a, i)] = a[i];
    return b;
  }
  /** Parallel rank sort trace: step j = every processor i compares a[i] with a[j] (n steps of O(1)). */
  function rankTrace(a) {
    const n = a.length, cnt = new Array(n).fill(0), steps = [];
    for (let j = 0; j < n; j++) {
      const inc = [];
      for (let i = 0; i < n; i++) if (a[j] < a[i] || (a[j] === a[i] && j < i)) { cnt[i]++; inc.push(i); }
      steps.push({ j, inc, cnt: cnt.slice() });
    }
    return steps;
  }

  /** Definition 98: a sequence is bitonic if it first increases then decreases, or is a cyclic shift of such a sequence. */
  function isBitonic(a) {
    const n = a.length;
    if (n <= 2) return true;
    // Count direction changes on the cyclic sequence of non-zero differences: bitonic iff at most 2.
    const d = [];
    for (let i = 0; i < n; i++) { const x = a[(i + 1) % n] - a[i]; if (x !== 0) d.push(Math.sign(x)); }
    let changes = 0;
    for (let i = 0; i < d.length; i++) if (d[i] !== d[(i + 1) % d.length]) changes++;
    return changes <= 2;
  }
  /** Lemma 100: split a bitonic sequence of length 2k into d (mins) and e (maxes). */
  function bitonicSplit(a) {
    const k = a.length / 2, d = [], e = [];
    for (let i = 0; i < k; i++) { d.push(Math.min(a[i], a[i + k])); e.push(Math.max(a[i], a[i + k])); }
    return { d, e };
  }
  const isPow2 = n => n >= 1 && (n & (n - 1)) === 0;
  const log2 = n => Math.round(Math.log2(n));

  /** compare-and-swap (Definition 99): exchange when dir == (a[i] > a[j]). */
  function cas(a, i, j, dir) { if ((dir === ASC) === (a[i] > a[j])) { const t = a[i]; a[i] = a[j]; a[j] = t; return true; } return false; }

  /** Algorithm 4: recursive bitonicMerge, recording the comparators with their parallel stage. */
  function bitonicMergeNet(lo, cnt, dir, stage, out) {
    if (cnt <= 1) return stage;
    const k = cnt / 2;
    for (let i = lo; i < lo + k; i++) out.push({ i, j: i + k, dir, stage });
    bitonicMergeNet(lo, k, dir, stage + 1, out);
    return bitonicMergeNet(lo + k, k, dir, stage + 1, out);
  }
  /** Bitonic sort network for n = 2^p: phase s (s = 1..p) builds sorted runs of length 2^s with alternating directions. */
  function bitonicNetwork(n) {
    if (!isPow2(n)) throw new Error('n must be a power of 2');
    const comps = [], phases = [];
    let stage = 0;
    for (let size = 2; size <= n; size *= 2) {
      const first = stage;
      let end = stage;
      for (let lo = 0; lo < n; lo += size) {
        const dir = size === n ? ASC : ((lo / size) % 2 === 0 ? ASC : DESC);
        end = Math.max(end, bitonicMergeNet(lo, size, dir, stage, comps));
      }
      stage = first + log2(size);
      phases.push({ size, from: first, to: stage - 1 });
    }
    return { n, comps, stages: stage, phases };
  }
  /** Run a network on an array, returning the array after every stage. */
  function runNetwork(net, a) {
    const cur = a.slice(), snaps = [cur.slice()], swaps = [];
    for (let s = 0; s < net.stages; s++) {
      const sw = [];
      net.comps.filter(c => c.stage === s).forEach(c => { if (cas(cur, c.i, c.j, c.dir)) sw.push(c); });
      snaps.push(cur.slice()); swaps.push(sw);
    }
    return { snaps, swaps, out: cur };
  }
  const bitonicSort = a => runNetwork(bitonicNetwork(a.length), a).out;
  /** Number of parallel stages: p(p+1)/2 for n = 2^p; comparators: n/2 per stage. */
  const bitonicStages = n => { const p = log2(n); return (p * (p + 1)) / 2; };

  const api = { ASC, DESC, speedup, amdahl, amdahlLimit, rankOf, rankSort, rankTrace, isBitonic, bitonicSplit, isPow2, cas, bitonicNetwork, runNetwork, bitonicSort, bitonicStages };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.RT = root.RT || {}; root.RT.par = api; }
})(typeof window !== 'undefined' ? window : globalThis);
