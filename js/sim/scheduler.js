/* Discrete-time scheduling engine.
 * Time is discrete (syllabus §2.5.9): slot t is the time unit [t, t+1).
 * Works in the browser (window.RT.sched) and in Node (module.exports) for tests.
 */
(function (root) {
  'use strict';
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a / gcd(a, b)) * b;

  function hyperperiod(tasks) { return tasks.reduce((p, t) => lcm(p, t.T), 1); }
  function utilisation(tasks) { return tasks.reduce((s, t) => s + t.C / t.T, 0); }
  function maxOffset(tasks) { return tasks.reduce((m, t) => Math.max(m, t.O || 0), 0); }

  /** 'implicit' | 'constrained' | 'arbitrary' */
  function deadlineClass(tasks) {
    if (tasks.every(t => t.D === t.T)) return 'implicit';
    if (tasks.every(t => t.D <= t.T)) return 'constrained';
    return 'arbitrary';
  }
  function isSynchronous(tasks) { return tasks.every(t => (t.O || 0) === 0); }

  /** Priority rank per task for fixed-task-priority policies (0 = highest). */
  function ftpRanks(tasks, policy, order) {
    const idx = tasks.map((_, i) => i);
    let sorted;
    if (policy === 'RM') sorted = idx.sort((a, b) => tasks[a].T - tasks[b].T || a - b);
    else if (policy === 'DM') sorted = idx.sort((a, b) => tasks[a].D - tasks[b].D || a - b);
    else sorted = (order && order.length === tasks.length) ? order.slice() : idx;
    const rank = new Array(tasks.length);
    sorted.forEach((task, r) => { rank[task] = r; });
    return rank;
  }

  /**
   * simulate(tasks, opts)
   * tasks: [{name, O, C, D, T, releases?}]  (releases: explicit release instants, for sporadic demos)
   * opts: {policy: 'RM'|'DM'|'FTP'|'EDF'|'LLF'|'RR', order?: [taskIdx...] (FTP, highest first),
   *        horizon, m (processors, default 1), onMiss: 'continue'|'drop'|'stop'}
   * Tie-breaking: smaller task index wins (as in the syllabus figures).
   */
  function simulate(tasks, opts) {
    const o = Object.assign({ policy: 'RM', m: 1, onMiss: 'continue' }, opts || {});
    const n = tasks.length;
    const horizon = o.horizon != null ? o.horizon : Math.min(400, maxOffset(tasks) + 2 * hyperperiod(tasks));
    const m = o.m;
    const ranks = ['RM', 'DM', 'FTP'].includes(o.policy) ? ftpRanks(tasks, o.policy, o.order) : null;

    const jobs = [];
    const active = [];            // job objects not completed (and not dropped)
    const slots = [];             // slots[t] = array (length m) of job ids or null
    const snapshots = [];         // snapshots[t] = decision info at instant t
    const misses = [];
    const counters = new Array(n).fill(0);
    const rrQueue = [];
    let lastProc = {};            // job id -> processor (to reduce visual migrations)
    let stopped = null;

    const releasedAt = (task, t) => {
      if (task.releases) return task.releases.includes(t);
      const O = task.O || 0;
      return t >= O && (t - O) % task.T === 0;
    };

    const top = new Set(o.top || []);            // EDFk: tasks whose jobs get deadline −∞
    const alloc = new Array(n).fill(0);           // PFAIR: units received so far per task
    const pf = o.policy === 'PFAIR' ? tasks.map(tk => pfairParams(tk)) : null;

    function key(job, t) {
      switch (o.policy) {
        case 'EDF': return [job.d, job.task, job.k];
        case 'EDFk': return [top.has(job.task) ? -1 : 0, top.has(job.task) ? 0 : job.d, job.task, job.k];
        case 'PFAIR': { const s = pf[job.task].sub(alloc[job.task] + 1); return [s.d, -s.b, -s.D, job.task]; }
        case 'LLF': return [job.d - t - job.rem, job.d, job.task, job.k];
        case 'RR': return [rrQueue.indexOf(job.id)];
        default: return [ranks[job.task], job.k];
      }
    }
    const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };

    for (let t = 0; t <= horizon; t++) {
      // 1. deadline checks at instant t
      for (let j = active.length - 1; j >= 0; j--) {
        const job = active[j];
        if (job.d === t && job.rem > 0 && !job.missed) {
          job.missed = true;
          misses.push({ t, job: job.id, task: job.task });
          if (o.onMiss === 'drop') { active.splice(j, 1); job.dropped = true; const q = rrQueue.indexOf(job.id); if (q >= 0) rrQueue.splice(q, 1); }
        }
      }
      if (o.onMiss === 'stop' && misses.length && stopped === null) stopped = t;
      if (t === horizon || stopped !== null) break;

      // 2. releases at instant t (same-instant arrivals enqueued highest index first in RR, matching Fig 2.3)
      const order = o.policy === 'RR' ? [...Array(n).keys()].reverse() : [...Array(n).keys()];
      for (const i of order) {
        if (releasedAt(tasks[i], t)) {
          const k = ++counters[i];
          const job = { id: jobs.length, task: i, k, r: t, d: t + tasks[i].D, C: tasks[i].C, rem: tasks[i].C, finish: null, missed: false };
          jobs.push(job);
          if (job.rem <= 0) { job.finish = t; continue; }   // C = 0: nothing to execute
          active.push(job);
          if (o.policy === 'RR') rrQueue.push(job.id);
        }
      }

      // 3. choose up to m jobs
      // PFAIR: a task may not run ahead of its next subtask's pseudo-release
      const eligible = o.policy === 'PFAIR' ? active.filter(job => pf[job.task].sub(alloc[job.task] + 1).r <= t) : active;
      const ranked = eligible.map(job => ({ job, key: key(job, t) })).sort((a, b) => cmp(a.key, b.key));
      const row = new Array(m).fill(null);
      let chosen;
      if (o.partition) {
        // partitioned: each processor picks the best job among the tasks assigned to it
        chosen = [];
        for (let p = 0; p < m; p++) {
          const x = ranked.find(r => o.partition[r.job.task] === p);
          if (x) { chosen.push(x.job); row[p] = x.job.id; }
        }
      } else {
        chosen = ranked.slice(0, m).map(x => x.job);
        // 4. processor assignment (global). 'sticky': keep a job on its previous processor when possible.
        // 'home': in priority order, a job takes its previous processor if free, else the processor of its
        // task's index (τ_i ↦ π_((i−1) mod m)+1), else the lowest free one — this reproduces Fig 6.2/8.1.
        if (o.assign === 'home') {
          for (const job of chosen) {
            const prev = lastProc[job.id], home = job.task % m;
            const p = prev != null && row[prev] === null ? prev : row[home] === null ? home : row.indexOf(null);
            row[p] = job.id;
          }
        } else {
          const pending = [];
          for (const job of chosen) {
            const p = lastProc[job.id];
            if (p != null && row[p] === null) row[p] = job.id; else pending.push(job);
          }
          for (const job of pending) { const p = row.indexOf(null); row[p] = job.id; }
        }
      }
      snapshots[t] = {
        t,
        ready: active.map(job => ({ job, key: key(job, t) })).sort((a, b) => cmp(a.key, b.key)).map(x => ({ id: x.job.id, task: x.job.task, k: x.job.k, r: x.job.r, d: x.job.d, rem: x.job.rem, laxity: x.job.d - t - x.job.rem, key: x.key, proc: row.indexOf(x.job.id), eligible: eligible.includes(x.job) })),
        chosen: chosen.map(j => j.id),
      };
      const nextLast = {};
      row.forEach((id, p) => { if (id !== null) nextLast[id] = p; });
      lastProc = nextLast;
      slots[t] = row;

      // 5. execute one unit
      for (const job of chosen) {
        job.rem -= 1;
        alloc[job.task] += 1;
        if (o.policy === 'RR') { const q = rrQueue.indexOf(job.id); rrQueue.splice(q, 1); if (job.rem > 0) rrQueue.push(job.id); }
        if (job.rem === 0) { job.finish = t + 1; active.splice(active.indexOf(job), 1); }
      }
    }

    const end = stopped !== null ? stopped : horizon;
    return {
      tasks, policy: o.policy, m, horizon: end, requestedHorizon: horizon, partition: o.partition || null,
      jobs, slots, snapshots, misses, stoppedAt: stopped,
      schedulable: misses.length === 0,
      responseTimes: jobs.filter(j => j.finish != null).map(j => ({ id: j.id, task: j.task, k: j.k, R: j.finish - j.r })),
    };
  }

  /** Worst observed response time per task within a simulation. */
  function worstResponse(result) {
    const w = result.tasks.map(() => 0);
    result.responseTimes.forEach(r => { w[r.task] = Math.max(w[r.task], r.R); });
    return w;
  }

  /** Demand that must be completed by t: sum of C over jobs with r >= 0 and absolute deadline <= t. */
  function demandBy(tasks, t) {
    let s = 0;
    for (const tk of tasks) {
      const O = tk.O || 0;
      if (t - O - tk.D < 0) continue;
      s += (Math.floor((t - O - tk.D) / tk.T) + 1) * tk.C;
    }
    return s;
  }

  /* ---------------- analysis (Chapters 3–4) ---------------- */

  /** Response time of the first job of task i (Eq. 3.1/3.2) given the indices of higher-priority tasks.
   *  Returns {iters:[w0,w1,...], R (fixed point or null), ok (R <= D_i)}. Stops when w > D_i (as the syllabus allows)
   *  unless opts.full is set, in which case it iterates up to a cap to show the exact value. */
  function rta(tasks, i, hp, opts) {
    const o = opts || {};
    const Ci = tasks[i].C, Di = tasks[i].D;
    const iters = [Ci];
    let w = Ci;
    for (let k = 0; k < 500; k++) {
      let nw = Ci;
      for (const j of hp) nw += Math.ceil(w / tasks[j].T) * tasks[j].C;
      iters.push(nw);
      if (nw === w) return { iters, R: w, ok: w <= Di, converged: true };
      if (nw > Di && !o.full) return { iters, R: null, ok: false, converged: false, exceeded: true };
      if (nw > 100000) break;
      w = nw;
    }
    return { iters, R: null, ok: false, converged: false };
  }

  /** Higher-priority index list for every task under an FTP rank array (0 = highest). */
  function hpSets(ranks) { return ranks.map((r, i) => ranks.map((r2, j) => j).filter(j => ranks[j] < r)); }

  /** RTA for all tasks (synchronous constrained deadlines, Theorem 29). */
  function rtaAll(tasks, policy, order) {
    const ranks = ftpRanks(tasks, policy, order);
    const hp = hpSets(ranks);
    return tasks.map((_, i) => rta(tasks, i, hp[i]));
  }

  /** Synchronous busy period: smallest L > 0 with L = sum ceil(L/T_i) C_i  (lambda_n, Theorem 40 / L, Corollary 59). */
  function busyPeriod(tasks) {
    let w = tasks.reduce((s, t) => s + t.C, 0);
    const iters = [w];
    if (w === 0) return { iters, L: 0 };
    for (let k = 0; k < 1000; k++) {
      const nw = tasks.reduce((s, t) => s + Math.ceil(w / t.T) * t.C, 0);
      iters.push(nw);
      if (nw === w) return { iters, L: w };
      if (nw > 1e6) break;
      w = nw;
    }
    return { iters, L: null };
  }

  /** Liu & Layland bound n(2^{1/n}-1) (Theorem 33). */
  function llBound(n) { return n * (Math.pow(2, 1 / n) - 1); }

  /** S_i of Theorem 45. order: task indices, highest priority first. Returns array aligned with order. */
  function startS(tasks, order) {
    const S = [];
    order.forEach((ti, k) => {
      const t = tasks[ti], O = t.O || 0;
      if (k === 0) S.push(O);
      else S.push(O + Math.ceil(Math.max(S[k - 1] - O, 0) / t.T) * t.T);
    });
    return S;
  }

  /** A safe simulation horizon covering a feasibility interval of the system. */
  function feasHorizon(tasks) {
    const maxD = tasks.reduce((m, t) => Math.max(m, t.D), 0);
    if (isSynchronous(tasks)) {
      if (deadlineClass(tasks) !== 'arbitrary') return maxD;
      const bp = busyPeriod(tasks).L;
      return (bp == null ? 2 * hyperperiod(tasks) : bp) + maxD;
    }
    return maxOffset(tasks) + 2 * hyperperiod(tasks) + (deadlineClass(tasks) === 'arbitrary' ? maxD : 0);
  }

  /** Is task `cand` lowest-priority viable among the subset `subset` (Definition 49)? */
  function lowestViable(tasks, subset, cand) {
    const sub = subset.map(i => tasks[i]);
    const ci = subset.indexOf(cand);
    const order = subset.map((_, k) => k).filter(k => k !== ci).concat([ci]);
    const res = simulate(sub, { policy: 'FTP', order, horizon: feasHorizon(sub), onMiss: 'continue' });
    const miss = res.misses.find(m => m.task === ci);
    return { viable: !miss, missAt: miss ? miss.t : null, res, subset: subset.slice() };
  }

  /** Audsley's algorithm (Algorithm 1). Returns {order (highest first) | null, steps}. */
  function audsley(tasks) {
    let remaining = tasks.map((_, i) => i);
    const lowFirst = [];
    const steps = [];
    let level = tasks.length;
    while (remaining.length) {
      const tried = [];
      let chosen = null;
      for (const c of remaining) {
        const v = lowestViable(tasks, remaining, c);
        tried.push({ task: c, viable: v.viable, missAt: v.missAt });
        if (v.viable) { chosen = c; break; }
      }
      steps.push({ level, remaining: remaining.slice(), tried, chosen });
      if (chosen === null) return { order: null, steps };
      lowFirst.push(chosen);
      remaining = remaining.filter(i => i !== chosen);
      level--;
    }
    return { order: lowFirst.reverse(), steps };
  }

  function permutations(a) {
    if (a.length <= 1) return [a.slice()];
    const out = [];
    a.forEach((x, i) => permutations(a.slice(0, i).concat(a.slice(i + 1))).forEach(p => out.push([x].concat(p))));
    return out;
  }

  /** Feasibility (by simulation over a feasibility interval) of every FTP priority order. n <= 6. */
  function allOrders(tasks) {
    const H = feasHorizon(tasks);
    return permutations(tasks.map((_, i) => i)).map(order => {
      const res = simulate(tasks, { policy: 'FTP', order, horizon: H });
      return { order, feasible: res.misses.length === 0, firstMiss: res.misses[0] || null };
    });
  }

  /** Configuration C_S(t) of Definition 60: per task [gamma, alpha, beta]. */
  function configuration(res, t) {
    return res.tasks.map((tk, i) => {
      const O = tk.O || 0;
      const gamma = t >= O ? (t - O) % tk.T : t - O;
      const act = res.jobs.filter(j => j.task === i && j.r <= t && (j.finish == null || j.finish > t) && j.C > 0);
      let beta = 0;
      if (act.length) {
        const old = act[0];
        for (let s = old.r; s < t && s < res.slots.length; s++) if (res.slots[s].includes(old.id)) beta++;
      }
      return [gamma, act.length, beta];
    });
  }

  /** Number of preemptions: a job stops running while unfinished. */
  function preemptions(res) {
    let p = 0;
    for (let t = 1; t < res.slots.length; t++) {
      for (const id of res.slots[t - 1]) {
        if (id === null) continue;
        const j = res.jobs[id];
        if (!res.slots[t].includes(id) && (j.finish == null || j.finish > t)) p++;
      }
    }
    return p;
  }

  /** Idle points (Definition 23) in [0, H]: x such that every job released before x has finished by x. */
  function idlePoints(res) {
    const pts = [];
    for (let x = 0; x <= res.horizon; x++) {
      if (res.jobs.every(j => j.r >= x || (j.finish != null && j.finish <= x))) pts.push(x);
    }
    return pts;
  }

  /* ===================== Part III: multiprocessor ===================== */

  /** PFAIR subtask windows (PD² style) for an implicit-deadline periodic task (C, T).
   *  Subtask j (1-based): pseudo-release r = ⌊(j−1)T/C⌋, pseudo-deadline d = ⌈jT/C⌉,
   *  b-bit = 1 iff windows j and j+1 overlap, group deadline D (heavy tasks only). */
  function pfairParams(tk) {
    const C = tk.C, T = tk.T, cache = {};
    const r = j => Math.floor((j - 1) * T / C), d = j => Math.ceil(j * T / C);
    const b = j => (j * T) % C === 0 ? 0 : 1;
    function sub(j) {
      if (cache[j]) return cache[j];
      let D = 0;
      if (2 * C >= T && C < T) {
        for (let u = j; u < j + 2 * C + 2; u++) {
          if (b(u) === 0) { D = d(u); break; }
          if (d(u) - r(u) === 3) { D = d(u) - 1; break; }
        }
      } else if (C >= T) D = d(j);
      return (cache[j] = { r: r(j), d: d(j), b: b(j), D });
    }
    return { sub };
  }

  /** lag(τ_i, t) = U_i·t − Σ_{ℓ<t} S(τ_i, ℓ) for t = 0..horizon (Definition 87). */
  function lagSeries(res, i) {
    const tk = res.tasks[i];
    const out = [];
    let got = 0;
    for (let t = 0; t <= res.horizon; t++) {
      out.push(tk.C * t / tk.T - got);
      if (t < res.slots.length && res.slots[t].some(id => id !== null && res.jobs[id].task === i)) got++;
    }
    return out;
  }

  /** Job migrations: a job resumes on a different processor than the one it last ran on. */
  function migrations(res) {
    const last = {};
    const list = [];
    for (let t = 0; t < res.slots.length; t++) {
      res.slots[t].forEach((id, p) => {
        if (id === null) return;
        if (last[id] != null && last[id] !== p) list.push({ t, job: id, task: res.jobs[id].task, from: last[id], to: p });
        last[id] = p;
      });
    }
    return list;
  }

  /** Task indices sorted by decreasing utilisation (ties: smaller index first). */
  function byDecU(tasks) { return tasks.map((_, i) => i).sort((a, b) => tasks[b].C / tasks[b].T - tasks[a].C / tasks[a].T || a - b); }

  /** Admission test of a processor for partitioning: 'EDF' (U ≤ 1) or 'RM-LL' (U ≤ n(2^{1/n} − 1)). */
  function admits(us, test) {
    const U = us.reduce((s, u) => s + u, 0);
    if (test === 'RM-LL') return U <= llBound(us.length) + 1e-12;
    return U <= 1 + 1e-12;
  }

  /**
   * binPack(tasks, m, {fit: 'first'|'best'|'worst'|'next', sort: 'dec'|'inc'|'none', test: 'EDF'|'RM-LL'})
   * best-fit = eligible processor with the MAXIMUM load, worst-fit = MINIMUM load (syllabus §7.1.1).
   * Returns {assign: task → proc (or −1), ok, steps: [{task, u, tried: [{p, load, fits}], chosen}]}.
   */
  function binPack(tasks, m, opts) {
    const o = Object.assign({ fit: 'first', sort: 'dec', test: 'EDF' }, opts || {});
    let order = tasks.map((_, i) => i);
    if (o.sort === 'dec') order = byDecU(tasks);
    else if (o.sort === 'inc') order = byDecU(tasks).reverse();
    const bins = Array.from({ length: m }, () => []);
    const load = p => bins[p].reduce((s, i) => s + tasks[i].C / tasks[i].T, 0);
    const assign = new Array(tasks.length).fill(-1);
    const steps = [];
    let cur = 0, ok = true;
    for (const i of order) {
      const u = tasks[i].C / tasks[i].T;
      const fits = p => admits(bins[p].map(k => tasks[k].C / tasks[k].T).concat(u), o.test);
      const tried = [];
      let chosen = -1;
      if (o.fit === 'next') {
        while (cur < m) { const f = fits(cur); tried.push({ p: cur, load: load(cur), fits: f }); if (f) { chosen = cur; break; } cur++; }
      } else {
        for (let p = 0; p < m; p++) tried.push({ p, load: load(p), fits: fits(p) });
        const el = tried.filter(x => x.fits);
        if (el.length) {
          if (o.fit === 'first') chosen = el[0].p;
          else if (o.fit === 'best') chosen = el.reduce((a, b) => (b.load > a.load + 1e-12 ? b : a)).p;
          else chosen = el.reduce((a, b) => (b.load < a.load - 1e-12 ? b : a)).p;
        }
      }
      steps.push({ task: i, u, tried, chosen });
      if (chosen < 0) { ok = false; break; }
      bins[chosen].push(i); assign[i] = chosen;
    }
    return { assign, ok, steps, bins, loads: bins.map((_, p) => load(p)) };
  }

  /** Theorem 78: FFDU is guaranteed if U ≤ (m+1)/2 and Umax ≤ 1 (sufficient only). */
  function ffduTest(tasks, m) { const U = utilisation(tasks), Umax = Math.max(...tasks.map(t => t.C / t.T)); return { U, Umax, bound: (m + 1) / 2, ok: U <= (m + 1) / 2 + 1e-12 && Umax <= 1 }; }
  /** Theorem 84 / 90: periodic implicit-deadline feasibility on m processors. */
  function globalFeasible(tasks, m) { const U = utilisation(tasks), Umax = Math.max(...tasks.map(t => t.C / t.T)); return { U, Umax, ok: U <= m + 1e-12 && Umax <= 1 + 1e-12 }; }
  /** Theorem 91: global EDF if U ≤ m − (m−1)·Umax. Also the smallest such m. */
  function globalEdfTest(tasks, m) {
    const U = utilisation(tasks), Umax = Math.max(...tasks.map(t => t.C / t.T));
    const bound = m - (m - 1) * Umax;
    const mMin = Umax >= 1 ? (U <= 1 + 1e-12 ? 1 : Infinity) : Math.max(1, Math.ceil((U - Umax) / (1 - Umax) - 1e-9));
    return { U, Umax, bound, ok: U <= bound + 1e-12, mMin };
  }
  /** Theorem 93 / Corollary 94: processors needed by EDF^(k) for each k (tasks sorted by decreasing U).
   *  The EDF part gets max(1, ⌈U(τ^(k+1)) / (1 − U(τ_k))⌉) processors: at least one is needed for τ_k. */
  function edfkTable(tasks) {
    const order = byDecU(tasks);
    const us = order.map(i => tasks[i].C / tasks[i].T);
    const tail = i => us.slice(i).reduce((s, u) => s + u, 0); // U(τ^(i+1)) with 0-based i
    const rows = [];
    for (let k = 1; k <= us.length; k++) {
      const uk = us[k - 1], rest = tail(k);
      const raw = uk >= 1 ? Infinity : rest / (1 - uk);
      const edfPart = Math.max(1, Math.ceil(raw - 1e-9));
      rows.push({ k, uk, rest, raw, m: (k - 1) + edfPart, top: order.slice(0, k - 1) });
    }
    const best = rows.reduce((a, b) => (b.m < a.m ? b : a));
    return { order, us, rows, kMin: best.k, mMin: best.m };
  }

  const api = { gcd, lcm, hyperperiod, utilisation, maxOffset, deadlineClass, isSynchronous, ftpRanks, simulate, worstResponse, demandBy,
    rta, rtaAll, hpSets, busyPeriod, llBound, startS, feasHorizon, lowestViable, audsley, permutations, allOrders, configuration, preemptions, idlePoints,
    pfairParams, lagSeries, migrations, byDecU, admits, binPack, ffduTest, globalFeasible, globalEdfTest, edfkTable };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.RT = root.RT || {}; root.RT.sched = api; }
})(typeof window !== 'undefined' ? window : globalThis);
