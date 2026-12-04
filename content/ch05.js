/* Chapter 5 — Dynamic Priority (DP): LLF (syllabus pp. 47–48) + Chapter 15 ex. 21 (p. 115) + Chapter 16 simulation exercises (pp. 117–119). */
(function () {
  const R = String.raw;
  const s67 = [{ C: 4, D: 8, T: 10 }, { C: 5, D: 9, T: 10 }];
  const s117 = [{ C: 1, D: 5, T: 5 }, { C: 2, D: 4, T: 8 }, { C: 1, D: 3, T: 10 }, { C: 5, D: 15, T: 20 }];

  RT.chapters[5] = {
    id: 5,
    title: 'Dynamic Priority (DP): LLF',
    pages: [47, 48],
    minutes: 50,
    goals: [
      R`compute the laxity $\ell_J(t)$ of a job and build LLF schedules by hand, with a deterministic tie rule`,
      'state LLF optimality and explain why it brings nothing over EDF on one processor',
      'explain thrashing and count preemptions',
      'write a constant-step scheduling simulator (Chapter 16) and say how an event-driven one improves it',
    ],
    prereq: 'Chapter 4 (EDF optimality, the exchange argument).',

    sections: [
      {
        id: '5.0', title: 'Laxity', page: 47,
        blocks: [
          { p: R`Dynamic-priority (DP) schedulers are the most general class: a job's priority may change during its lifetime. The best known one, LLF, ranks jobs by how much slack they have left.` },
          { def: { label: 'Definition 64 (Laxity)', page: 47, body: R`Let $J=(a,e,d)$ be a job and $\epsilon_J(t)$ the CPU time it has received since its release. Its <b>laxity</b> at time $t$ is $$\ell_J(t)\stackrel{\text{def}}{=}d-t-\big(e-\epsilon_J(t)\big).$$` } },
          { p: R`$e-\epsilon_J(t)$ is the remaining work and $d-t$ the remaining time, so the laxity is the number of units the job can still afford to wait. <b>Positive</b>: it may be delayed by at most $\ell_J(t)$ units. <b>Zero</b>: it must run immediately and without interruption until completion. <b>Negative</b>: its deadline will be missed.` },
          { key: { label: 'How laxity evolves', body: R`If $J$ runs during $[t,t+1)$: remaining time and remaining work both drop by 1, so $\ell_J(t+1)=\ell_J(t)$. If $J$ waits: only the remaining time drops, so $\ell_J(t+1)=\ell_J(t)-1$. A waiting job becomes more urgent; a running job does not.` } },
          { check: { id: 'c5-1', type: 'num', q: R`A job with $a=2$, $e=5$, $d=14$ has received 2 units of CPU by $t=7$. Its laxity at $t=7$?`, answer: 4, explain: R`$\ell=14-7-(5-2)=4$.` } },
        ],
      },
      {
        id: '5.1', title: 'Least Laxity First', page: 47,
        blocks: [
          { def: { label: 'Definition 65 (Least Laxity First)', page: 47, body: R`At each instant LLF gives the processor to the active job with the <b>smallest laxity</b>. Ties must be broken deterministically.` } },
          { p: R`In this course the tie rule is: smaller absolute deadline first, then smaller task index. The tie rule matters: with another rule the schedule changes (see the exercise below).` },
          { thm: { label: 'Theorem 66 (LLF optimality)', page: 47, body: R`If a job set $J$ is feasible, then LLF schedules $J$ (on one processor).` } },
          { p: R`<b>Proof idea</b> (the syllabus states the theorem without proof; this sketch follows the same pattern as Theorem 52). Transform a feasible schedule $\sigma$ into the LLF one slot by slot. At slot $i$, if $\sigma$ runs $j_1$ but LLF picks $j_2$ with $\ell_{j_2}(i)\le\ell_{j_1}(i)$, swap slot $i$ with a later slot $t'$ where $\sigma$ runs $j_2$. Then $j_2$ only gets earlier. For $j_1$, the smaller laxity of $j_2$ together with the feasibility of $\sigma$ implies that $j_1$ still has enough room before $d_1$, choosing $t'$ as the <i>last</i> slot of $j_2$ if necessary.` },
          { check: { id: 'c5-2', type: 'tf', q: 'LLF is a fixed job priority (FJP) scheduler.', answer: false, explain: 'The laxity of a waiting job decreases over time while that of the running job stays constant, so the relative priority of two jobs can change during their lifetimes: LLF is a dynamic-priority (DP) scheduler.' } },
        ],
      },
      {
        id: '5.1.2', title: 'LLF vs EDF: preemptions and thrashing', page: 48,
        blocks: [
          { p: R`Both are optimal on one processor, so they schedule exactly the same task sets. They differ in <b>cost</b>: the number of preemptions. System 67: $\tau_1=(C{=}4,D{=}8,T{=}10)$, $\tau_2=(C{=}5,D{=}9,T{=}10)$. EDF runs $\tau_1$ then $\tau_2$: <b>0</b> preemptions. LLF alternates and performs <b>6</b> preemptions every 10 units (Fig 5.1, 5.2).` },
          { widget: { name: 'laxity-plot', title: 'System 67: laxity of each job over time', opts: { tasks: s67, horizon: 10 }, caption: R`Switch between EDF and LLF. Under LLF the two laxity curves keep touching: whenever the waiting job's laxity drops below the running job's, LLF switches.` } },
          { key: { label: 'Thrashing', page: 48, body: R`Suppose $J_1$ and $J_2$ have the same, minimal laxity at $t$, and LLF runs $J_1$. At $t+1$: $\ell_{J_1}(t+1)=\ell_{J_1}(t)$ while $\ell_{J_2}(t+1)=\ell_{J_2}(t)-1\lt \ell_{J_1}(t+1)$, so LLF preempts $J_1$ for $J_2$; one unit later the situation is mirrored. The processor spends its time switching: a large cost for little useful progress.` } },
          { p: R`<b>Conclusion of the syllabus:</b> for uniprocessor periodic real-time scheduling, DP schedulers bring no advantage: optimality is already achieved by the simpler FJP class (EDF), with fewer preemptions. DP schedulers are useful for other problems, for example when resource efficiency matters more than tight timing.` },
          { check: { id: 'c5-3', type: 'mcq', q: 'Which statement about EDF and LLF on one processor is correct?', options: ['they schedule exactly the same task sets, but LLF may preempt much more', 'LLF schedules strictly more task sets than EDF', 'EDF schedules strictly more task sets than LLF', 'they always produce the same schedule'], answer: 0, explain: 'Both are optimal, so they succeed on exactly the feasible sets; System 67 shows the cost difference.' } },
        ],
      },
      {
        id: '16', title: 'Building a scheduling simulator (Chapter 16)', page: 117,
        blocks: [
          { p: R`Simulation is a required step for several exact tests (EDF with arbitrary deadlines, asynchronous FTP). Two families of simulators: <b>constant-step</b> ones advance time by a fixed $\delta t$ and look for events at each step (discrete time only); <b>event-driven</b> ones jump directly from one event to the next (and also work in dense time).` },
          { html: R`<div class="blk box key"><div class="label">Algorithm 8 — constant-step simulation</div><pre class="mono" style="margin:0;white-space:pre-wrap">τ ← {⟨O1,C1,D1,T1⟩, …, ⟨On,Cn,Dn,Tn⟩}     ▷ the task set
P ← a priority function (RM, EDF, …)
jobs ← {} ; t ← 0
while t &lt; t_max:
    jobs ← jobs ∪ release_jobs(τ, t)
    if deadline_missed(jobs, t): return Error
    J ← P(t, jobs)                        ▷ elect a job
    if J ≠ None:
        J.c ← J.c − δt                    ▷ remaining computation time
        if is_complete(J): jobs ← jobs \ {J}
    t ← t + δt</pre></div>` },
          { p: R`A job is the tuple $\langle k,c,t,\tau_i\rangle$: the $k$-th job of $\tau_i$, released at $t$, with remaining computation time $c$. The engine of this course follows the same loop (deadline check, releases, election, execution), with ties broken by task index.` },
          { widget: { name: 'sim-trace', title: 'The loop, iteration by iteration', caption: R`Each row is one iteration of the while-loop with $\delta t=1$. Compare the number of iterations with the number of distinct instants where something actually happens (release, completion, deadline): an event-driven simulator only visits the latter.` } },
          { check: { id: 'c5-4', type: 'mcq', q: R`In an event-driven simulator, after electing job $J$ at time $t$, the next instant to visit is:`, options: [R`$\min(\text{next release},\ t+J.c,\ \text{next deadline})$`, R`$t+1$`, R`$t+J.c$`, R`the next release`], answer: 0, explain: R`Nothing can change the decision before the next release, the completion of $J$, or a deadline check.` } },
        ],
      },
    ],

    worked: [
      { title: 'Ex. 21 (System 117): LLF on [0, 20)', page: 115,
        problem: R`$\tau_1=(O{=}0,C{=}1,D{=}5,T{=}5)$, $\tau_2=(0,2,4,8)$, $\tau_3=(0,1,3,10)$, $\tau_4=(0,5,15,20)$. Plot LLF on $[0,20)$, recomputing priorities every unit.`,
        steps: [
          R`$t=0$: laxities $\ell_1=5-0-1=4$, $\ell_2=4-2=2$, $\ell_3=3-1=2$, $\ell_4=15-5=10$. Tie between $J_{2,1}$ and $J_{3,1}$; with "earlier deadline first" as tie rule, $J_{3,1}$ ($d=3$) runs.`,
          R`$t=1$: $\ell_1=3$, $\ell_2=1$, $\ell_4=9$: $J_{2,1}$. $t=2$: $\ell_1=2$, $\ell_2=1$: $J_{2,1}$ completes at 3. $t=3$: $\ell_1=1$, $\ell_4=7$: $J_{1,1}$.`,
          R`Continuing in the same way (use the laxity panel of the sandbox, policy LLF) gives $\tau_3,\tau_2,\tau_2,\tau_1,\tau_4,\tau_1,\tau_4,\tau_4,\tau_2,\tau_2,\tau_3,\tau_4,\tau_1,\tau_4,\text{idle},\tau_1,\tau_2,\tau_2,\text{idle},\text{idle}$. No deadline is missed; 3 preemptions (of $\tau_4$).`,
          R`With "smaller task index first" as tie rule the start changes: $t=0$ runs $J_{2,1}$ (index $2<3$); at $t=1$, $\ell_3=3-1-1=1\lt \ell_2=4-1-1=2$, so $J_{3,1}$ preempts it; at $t=2$, $\ell_2=1\lt \ell_1=2$, so $J_{2,1}$ finishes. The schedule starts $\tau_2,\tau_3,\tau_2,\tau_1$: still feasible, but one preemption more. Always state the tie rule.`,
          R`EDF on the same set gives $\tau_3,\tau_2,\tau_2,\tau_1,\tau_4,\tau_1,\tau_4,\tau_4,\tau_2,\tau_2,\tau_3,\tau_1,\tau_4,\tau_4,\ldots$: it differs from LLF only at slots 11–12.`,
        ] },
      { title: 'Ex. 22–26: data structures and the main loop', page: 118,
        problem: 'Design Task, Job and TaskSet, release_job, deadline_missed, a rate_monotonic priority function and the schedule loop.',
        steps: [
          R`<b>Task</b>: $(O,C,D,T)$ and an index. <b>Job</b>: task reference, $k$, release $r=O+(k-1)T$, absolute deadline $d=r+D$, remaining $c$. <b>TaskSet</b>: list of tasks (plus $U$, $P$, $O_{\max}$ helpers).`,
          R`<span class="mono">release_job(t)</span>: return a new job iff $t\ge O$ and $(t-O)\bmod T=0$. Tests: $t=O$ gives job 1; $t=O+T$ gives job 2; $t=O+1$ gives nothing; $t\lt O$ gives nothing.`,
          R`<span class="mono">deadline_missed(t)</span>: $c>0$ and $t\ge d$. <span class="mono">schedule(amount)</span>: $c\leftarrow c-\text{amount}$.`,
          R`<span class="mono">rate_monotonic(jobs)</span>: return the job whose task has the smallest $T$ (ties: smaller index, then older job). EDF (Ex. 27) only changes the key to the job's absolute deadline $d$.`,
          R`Loop for $t=0..t_{\max}-1$: (1) check misses, stop with a message if any; (2) add released jobs; (3) elect the highest-priority job and execute it for one unit; remove it if $c=0$.`,
        ] },
      { title: 'Ex. 28: a faster simulator', page: 119,
        problem: 'Stepping one unit at a time is wasteful. What larger step can be taken safely?',
        steps: [
          R`Between two events the decision cannot change: the elected job keeps running. Events are job releases, job completions and deadlines.`,
          R`So from $t$, jump to $t'=\min(\text{next release},\ t+J.c,\ \text{next deadline of an active job})$, and execute $J$ for $t'-t$ units at once. If no job is active, jump to the next release.`,
          R`For LLF this is not enough: laxities of waiting jobs change continuously, so the next event must also include the instant when a waiting job's laxity drops below the running job's.`,
        ] },
    ],

    quiz: [
      { id: 'q5-1', type: 'num', q: R`A job $(a{=}0,e{=}4,d{=}10)$ has run 1 unit by $t=3$. Its laxity at $t=3$?`, answer: 4, explain: R`$10-3-(4-1)=4$.` },
      { id: 'q5-2', type: 'mcq', q: 'A job with laxity 0 must:', options: ['run immediately and continuously until completion', 'be dropped', 'wait one unit', 'have missed its deadline'], answer: 0, explain: 'No slack is left: any delay causes a miss.' },
      { id: 'q5-3', type: 'mcq', q: 'During a unit where job J waits (does not run), its laxity:', options: ['decreases by 1', 'stays constant', 'increases by 1', 'becomes 0'], answer: 0, explain: R`Remaining time drops by 1, remaining work does not.` },
      { id: 'q5-4', type: 'num', q: R`System 67 ($\tau_1=(4,8,10)$, $\tau_2=(5,9,10)$ as $(C,D,T)$): number of LLF preemptions in $[0,10)$?`, answer: 6, explain: 'Fig 5.2: the jobs alternate 1,2,1,2,1,2,1 then τ2 finishes.' },
      { id: 'q5-5', type: 'tf', q: 'On one processor, LLF can schedule some task sets that EDF cannot.', answer: false, explain: 'Both are optimal (Theorems 52 and 66): they schedule exactly the feasible sets.' },
      { id: 'q5-6', type: 'mcq', q: 'Thrashing under LLF happens when:', options: ['two jobs have equal minimal laxity and keep overtaking each other', 'a job has negative laxity', 'U > 1', 'two jobs have the same deadline under EDF'], answer: 0, explain: 'The waiting job loses laxity, overtakes the running one, and the roles swap every unit.' },
      { id: 'q5-7', type: 'schedule', q: R`Fill in the LLF schedule of System 67 on $[0,10)$: $\tau_1=(C{=}4,D{=}8,T{=}10)$, $\tau_2=(C{=}5,D{=}9,T{=}10)$. Ties: earlier deadline first.`, tasks: [{ O: 0, C: 4, D: 8, T: 10 }, { O: 0, C: 5, D: 9, T: 10 }], policy: 'LLF', horizon: 10, explain: R`$\tau_1,\tau_2,\tau_1,\tau_2,\tau_1,\tau_2,\tau_1,\tau_2,\tau_2,$ idle (Fig 5.2).` },
      { id: 'q5-8', type: 'mcq', q: 'Why does the syllabus conclude that DP schedulers are not worthwhile for uniprocessor periodic scheduling?', options: ['optimality is already achieved by FJP (EDF) with fewer preemptions', 'they are not optimal', 'they cannot handle sporadic tasks', 'they need offline tables'], answer: 0, explain: 'Same schedulability, higher run-time cost.' },
      { id: 'q5-9', type: 'mcq', q: 'In Algorithm 8, what is checked right after releasing the new jobs at time t?', options: ['whether a deadline has been missed', 'whether U ≤ 1', 'whether the hyper-period is reached', 'whether the job set is empty'], answer: 0, explain: 'deadline_missed(jobs, t) → return Error.' },
      { id: 'q5-10', type: 'tf', q: 'Constant-step simulators can represent dense (non-discrete) time.', answer: false, explain: 'They only visit multiples of δt; event-driven simulators have no such limitation.' },
    ],

    cards: [
      { id: 'k5-1', front: 'Definition 64: laxity', back: R`$\ell_J(t)=d-t-(e-\epsilon_J(t))$: remaining time minus remaining work.` },
      { id: 'k5-2', front: 'Laxity dynamics', back: 'Running: constant. Waiting: −1 per unit. Zero: must run now until done. Negative: miss.' },
      { id: 'k5-3', front: 'Definition 65 / Theorem 66', back: 'LLF: smallest laxity first, deterministic ties. Optimal on one processor for any feasible job set.' },
      { id: 'k5-4', front: 'System 67: EDF vs LLF', back: '(4,8,10),(5,9,10): EDF 0 preemptions, LLF 6 per 10 units. Same schedulability, very different cost.' },
      { id: 'k5-5', front: 'Thrashing', back: 'Equal minimal laxities: the waiting job overtakes the running one every unit; most time goes to switching.' },
      { id: 'k5-6', front: 'Algorithm 8 loop body', back: 'release jobs → check deadline misses → elect J = P(t, jobs) → J.c −= δt, remove if complete → t += δt.' },
      { id: 'k5-7', front: 'Event-driven simulation step', back: 'Jump to min(next release, completion of the running job, next deadline); for LLF also the next laxity crossing.' },
    ],
  };
})();
