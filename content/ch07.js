/* Chapter 7 — Partitioning (syllabus pp. 57–59) + Chapter 17 ex. 31–32 (pp. 121–122). */
(function () {
  const R = String.raw;

  RT.chapters[7] = {
    id: 7,
    title: 'Partitioning',
    pages: [57, 59],
    minutes: 50,
    goals: [
      'relate partitioning to bin packing and explain why heuristics are used',
      'run first-fit, best-fit, worst-fit and next-fit (with decreasing or increasing order) by hand',
      'use the Liu & Layland bound per processor for partitioned RM, and explain the 41% worst case',
      'apply the sufficient FFDU test (Theorem 78) and partition a task set with FFDU',
    ],
    prereq: 'Chapter 6 (partitioned scheduling), Corollary 34 / Theorem 33 (L&L bound), Corollary 54 (EDF: U ≤ 1).',

    sections: [
      {
        id: '7.1', title: 'Partitioning is bin packing', page: 57,
        blocks: [
          { p: R`In this chapter all tasks have <b>implicit deadlines</b>. Once tasks are assigned, each processor is an independent uniprocessor, so the question is: how do we split the tasks?` },
          { key: { label: 'The analogy', page: 57, body: R`<b>Bin packing</b>: put objects of given sizes into as few bins of capacity $C$ as possible. Here an object is a task, its size is $U(\tau_i)$, and a bin is a processor. The capacity is the utilisation that the local scheduler is guaranteed to handle: about $\ln2\approx0.69$ for RM (Corollary 34, as $n\to\infty$) and $1$ for EDF (Theorem 53).` } },
          { p: R`Bin packing is NP-complete, so in practice <b>heuristics</b> are used: <b>greedy</b> algorithms that place one task at a time and never revise a decision. They are fast but may be suboptimal: they can fail on a task set that some other partition would handle.` },
        ],
      },
      {
        id: '7.1.1', title: 'Heuristics', page: 57,
        blocks: [
          { p: R`Optionally sort the tasks first, by <b>decreasing</b> or <b>increasing</b> utilisation. Then place each task on a processor where it <i>fits</i> (where the admission test still accepts it), chosen by one of these rules:` },
          { html: R`<div class="blk"><table class="table"><tr><th>rule</th><th>where does the current task go?</th></tr>
<tr><td><b>First-fit</b></td><td>the first processor (lowest index) where it fits</td></tr>
<tr><td><b>Best-fit</b></td><td>among those where it fits, the one with the <b>maximum</b> load $U$ (tightest fit)</td></tr>
<tr><td><b>Worst-fit</b></td><td>among those where it fits, the one with the <b>minimum</b> load</td></tr>
<tr><td><b>Next-fit</b></td><td>the <i>current</i> processor; if it does not fit, move to the next one, and never go back</td></tr></table></div>` },
          { p: R`With decreasing order these give FFD (first-fit decreasing), BFD, WFD and NFD (Fig 7.1).` },
          { widget: { name: 'bin-packing', title: 'Bin packing, one task at a time', caption: R`The first example uses the utilisations of Fig 7.1 (read from the figure, so approximate: 0.75, 0.70, 0.60, 0.50, 0.35, 0.20, 0.10 on 4 processors). Next-fit fails at $\tau_6$: it can no longer return to $\pi_1$–$\pi_3$, which still have room. First-fit and worst-fit place everything, on different processors. The dashed line is the admission limit of each processor.` } },
          { check: { id: 'c7-1', type: 'mcq', q: R`Loads are $\pi_1{:}\,0.6$, $\pi_2{:}\,0.3$, $\pi_3{:}\,0.5$ (EDF, capacity 1). A task with $U=0.4$ arrives. Where does <b>best-fit</b> put it?`, options: [R`$\pi_1$`, R`$\pi_2$`, R`$\pi_3$`, 'nowhere'], answer: 0, explain: R`It fits everywhere ($1.0$, $0.7$, $0.9$); best-fit takes the maximum load, $\pi_1$. Worst-fit would pick $\pi_2$, first-fit $\pi_1$.` } },
          { check: { id: 'c7-2', type: 'tf', q: 'Next-fit may fail to place a task even though an earlier processor still has enough room for it.', answer: true, explain: 'Next-fit never returns to processors it has left (Fig 7.1, NFD).' } },
        ],
      },
      {
        id: '7.2', title: 'Partitioned Rate Monotonic', page: 58,
        blocks: [
          { p: R`On one processor, an implicit-deadline synchronous periodic system is RM-schedulable if $U(\tau)\le n(2^{1/n}-1)$ (Theorem 33). Applied per processor, this gives a sufficient test for partitioned RM: processor $\pi$ accepts its tasks if $$U(\pi)\le n_\pi\big(2^{1/n_\pi}-1\big),$$ where $n_\pi$ is the number of tasks on $\pi$ and $U(\pi)$ their total utilisation.` },
          { key: { label: 'Worst case: about 41% of the platform', page: 58, body: R`Take $m$ processors and $m+1$ tasks with $T_i=1$ and $C_i=\sqrt2-1+\epsilon$. Some processor $\pi_\ell$ must receive two tasks (pigeonhole). Their total utilisation is $2(\sqrt2-1+\epsilon)>2(\sqrt2-1)=2(2^{1/2}-1)$, the bound for $n_\pi=2$. So <b>no partition</b> passes the test, although the total utilisation is only $(m+1)(\sqrt2-1+\epsilon)$. Letting $\epsilon\to0$ and $m\to\infty$, the fraction of the platform that can be guaranteed is $\frac{(m+1)(\sqrt2-1)}{m}\to\sqrt2-1\approx41\%$.` } },
          { think: { q: R`In this worst case, all periods are equal ($T_i=1$). Two such tasks of utilisation $0.42$ each on one processor: does RM really miss a deadline?`, a: R`<p>No. With equal (hence harmonic) periods, the exact RTA gives $R=0.42+0.42=0.84\le1$: RM schedules them. The 41% figure is a limit of the <b>sufficient L&L test</b> used as the admission rule, not of RM itself. With an exact test (RTA, Chapter 3) the partitioning heuristic could pack far more. The price is a more expensive test at each placement.</p>` } },
          { check: { id: 'c7-3', type: 'num', q: R`Partitioned RM with the L&L admission rule: the largest total utilisation a processor holding 2 tasks may receive? (3 decimals)`, answer: 0.828, tol: 0.0015, explain: R`$2(\sqrt2-1)\approx0.828$.` } },
        ],
      },
      {
        id: '7.3', title: 'Partitioned EDF: First-Fit Decreasing Utilisation (FFDU)', page: 58,
        blocks: [
          { p: R`For EDF the per-processor test is exact: $U(\pi)\le1$ (Corollary 54), so a processor is never refused a task it could have scheduled. FFDU sorts the tasks by decreasing utilisation and places each with first-fit.` },
          { thm: { label: 'Theorem 78 (Sufficient EDF-FFDU schedulability test)', page: 59, body: R`A sporadic implicit-deadline task set $\tau$ is schedulable by FFDU (partitioned EDF) on $m$ processors if $$U(\tau)\le\frac{m+1}{2}\quad\text{and}\quad U_{\max}\le1,\qquad U_{\max}\stackrel{\text{def}}{=}\max_i U(\tau_i).$$` } },
          { proof: { label: 'Why (m+1)/2? A proof sketch (the syllabus does not prove Theorem 78)', steps: [
            R`Suppose FFDU fails on task $\tau_i$ with utilisation $u$. First-fit tried every processor, so each one has load $>1-u$.`,
            R`<b>Case $u>1/2$.</b> Tasks are placed in decreasing order, so every task already placed has utilisation $\ge u$. Each processor is non-empty (its load is positive), so it holds at least $u$. Total: $U(\tau)\ge m\,u+u=(m+1)u>(m+1)/2$.`,
            R`<b>Case $u\le1/2$.</b> Total: $U(\tau)>m(1-u)+u=m-(m-1)u\ge m-(m-1)/2=(m+1)/2$.`,
            R`Either way a failure forces $U(\tau)>(m+1)/2$. By contraposition, $U(\tau)\le(m+1)/2$ guarantees success. On each processor EDF then meets all deadlines, since its load is $\le1$. $\square$`,
          ] } },
          { p: R`Theorem 78 is only <b>sufficient</b>: when $U(\tau)>(m+1)/2$, nothing is concluded, and FFDU may still succeed (Exercise 32). It guarantees only about half of the platform, but it is cheap and has no migrations.` },
          { check: { id: 'c7-4', type: 'mcq', q: R`$m=4$, $U(\tau)=2.6$, $U_{\max}=0.9$. What does Theorem 78 tell you?`, options: ['nothing: 2.6 > 2.5, the test is inconclusive', 'the set is not schedulable by FFDU', 'the set is schedulable by FFDU', 'the set is infeasible'], answer: 0, explain: R`$(m+1)/2=2.5\lt 2.6$: the sufficient condition fails, so no conclusion. Run FFDU to find out.` } },
        ],
      },
    ],

    worked: [
      { title: 'Ex. 31: the FFDU test on System 118 (m = 3)', page: 121,
        problem: R`System 118 ($D_i=T_i$): $\tau_1=(1,5)$, $\tau_2=(3,12)$, $\tau_3=(1,10)$, $\tau_4=(5,20)$, $\tau_5=(2,10)$, $\tau_6=(5,20)$, $\tau_7=(25,30)$, $\tau_8=(1,20)$ as $(C,T)$, on 3 identical processors. What does Theorem 78 say?`,
        steps: [
          R`Utilisations: $0.2,\ 0.25,\ 0.1,\ 0.25,\ 0.2,\ 0.25,\ 0.8\overline3,\ 0.05$. Total $U(\tau)=32/15\approx2.133$; $U_{\max}=5/6\le1$.`,
          R`Bound: $(m+1)/2=2$. Since $2.133>2$, the sufficient condition fails: <b>no conclusion</b>. (The necessary condition $U\le m=3$ holds, so the set is not ruled out either.)`,
        ] },
      { title: 'Ex. 32: FFDU partition of System 118', page: 122,
        problem: 'Find the partition of the 8 tasks using the FFDU heuristic.',
        steps: [
          R`Sort by decreasing utilisation (ties: smaller index first): $\tau_7(0.833),\tau_2(0.25),\tau_4(0.25),\tau_6(0.25),\tau_1(0.2),\tau_5(0.2),\tau_3(0.1),\tau_8(0.05)$.`,
          R`$\tau_7\to\pi_1$ (0.833). $\tau_2$: $\pi_1$ would reach 1.083, so $\pi_2$ (0.25). $\tau_4\to\pi_2$ (0.5). $\tau_6\to\pi_2$ (0.75).`,
          R`$\tau_1$: $\pi_1$ would reach 1.033, so $\pi_2$ (0.95). $\tau_5$: $\pi_1$ 1.033 and $\pi_2$ 1.15 are too much, so $\pi_3$ (0.2).`,
          R`$\tau_3$: $\pi_1$ reaches 0.933, fits. $\tau_8$: $\pi_1$ reaches 0.983, fits.`,
          R`Result: $\pi_1=\{\tau_7,\tau_3,\tau_8\}$ ($U=0.983$), $\pi_2=\{\tau_2,\tau_4,\tau_6,\tau_1\}$ ($0.95$), $\pi_3=\{\tau_5\}$ ($0.2$). Every load is $\le1$, so local EDF schedules each processor: the system <b>is</b> schedulable, although Theorem 78 could not tell. Load "System 118" in the bin-packing widget above to replay it.`,
        ] },
    ],

    quiz: [
      { id: 'q7-1', type: 'mcq', q: 'In the bin-packing analogy for partitioning, the bins are:', options: ['the processors', 'the tasks', 'the jobs', 'the time slots'], answer: 0, explain: 'Objects = tasks (size U_i), bins = processors.' },
      { id: 'q7-2', type: 'mcq', q: 'The bin capacity for partitioned EDF is:', options: ['1', 'ln 2', R`$n(2^{1/n}-1)$`, R`$(m+1)/2$`], answer: 0, explain: 'U ≤ 1 is exact for EDF on one processor (Corollary 54).' },
      { id: 'q7-3', type: 'mcq', q: 'Worst-fit places the current task on the eligible processor with:', options: ['the minimum load', 'the maximum load', 'the lowest index', 'the most tasks'], answer: 0, explain: '§7.1.1.' },
      { id: 'q7-4', type: 'mcq', q: R`EDF, loads $0.5, 0.8, 0.3$ on $\pi_1,\pi_2,\pi_3$. A task of $U=0.3$ arrives. Which processor does first-fit choose?`, options: [R`$\pi_1$`, R`$\pi_2$`, R`$\pi_3$`, 'none'], answer: 0, explain: R`$0.5+0.3=0.8\le1$: the first processor fits.` },
      { id: 'q7-5', type: 'mcq', q: 'Same loads (0.5, 0.8, 0.3), task U = 0.3. Best-fit chooses:', options: [R`$\pi_1$`, R`$\pi_2$`, R`$\pi_3$`, 'none'], answer: 0, explain: R`Fits on $\pi_1$ (0.8) and $\pi_3$ (0.6), not $\pi_2$ (1.1). Maximum load among them: $\pi_1$.` },
      { id: 'q7-6', type: 'num', q: R`Partitioned RM with the L&L rule, $m\to\infty$, $\epsilon\to0$: guaranteed fraction of the platform, in % (nearest integer)?`, answer: 41, tol: 0.6, explain: R`$\sqrt2-1\approx0.414$.` },
      { id: 'q7-7', type: 'num', q: R`Theorem 78 on $m=5$ processors: largest total utilisation for which FFDU is guaranteed?`, answer: 3, explain: R`$(5+1)/2=3$ (with $U_{\max}\le1$).` },
      { id: 'q7-8', type: 'tf', q: 'If U(τ) > (m+1)/2, FFDU fails.', answer: false, explain: 'Theorem 78 is only sufficient (see Exercise 32: U ≈ 2.13 > 2, yet FFDU succeeds).' },
      { id: 'q7-9', type: 'mcq', q: 'Why are heuristics used for partitioning?', options: ['the underlying bin-packing problem is NP-complete', 'exact partitioning is impossible', 'heuristics are always optimal', 'EDF requires them'], answer: 0, explain: '§7.1.' },
      { id: 'q7-10', type: 'num', q: R`System 118: total utilisation $U(\tau)$ (3 decimals)?`, answer: 2.133, tol: 0.0015, explain: R`$32/15\approx2.133$.` },
    ],

    cards: [
      { id: 'k7-1', front: 'Partitioning = bin packing', back: 'Tasks = objects (size U_i), processors = bins; capacity ≈ ln 2 for RM, 1 for EDF. NP-complete → greedy heuristics.' },
      { id: 'k7-2', front: 'First / best / worst / next fit', back: 'First: first fitting processor. Best: fitting one with MAX load. Worst: fitting one with MIN load. Next: current processor, else move on, never back.' },
      { id: 'k7-3', front: 'Partitioned RM test', back: R`Each processor: $U(\pi)\le n_\pi(2^{1/n_\pi}-1)$ (sufficient).` },
      { id: 'k7-4', front: 'Partitioned RM worst case', back: R`$m+1$ tasks with $T=1$, $C=\sqrt2-1+\epsilon$: no partition passes the L&L test. Guaranteed fraction → $\sqrt2-1\approx41\%$.` },
      { id: 'k7-5', front: 'Theorem 78 (FFDU)', back: R`Sporadic implicit-deadline: FFDU succeeds if $U(\tau)\le(m+1)/2$ and $U_{\max}\le1$. Sufficient only.` },
      { id: 'k7-6', front: 'Why (m+1)/2 (proof idea)', back: R`If FFDU fails on a task of utilisation $u$, every processor has load $>1-u$. If $u>1/2$: total $\ge(m+1)u$. Else total $>m-(m-1)u$. Both exceed $(m+1)/2$.` },
      { id: 'k7-7', front: 'Ex. 32: FFDU on System 118 (m = 3)', back: 'π1 = {τ7, τ3, τ8} (0.983), π2 = {τ2, τ4, τ6, τ1} (0.95), π3 = {τ5} (0.2): success although the test was inconclusive.' },
    ],
  };
})();
