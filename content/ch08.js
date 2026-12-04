/* Chapter 8 — Global scheduling (syllabus pp. 61–67) + Chapter 17 ex. 33–34 (p. 122). */
(function () {
  const R = String.raw;
  const dhall = [{ C: 1, T: 5 }, { C: 1, T: 4 }, { C: 8, T: 8 }];
  const s95 = [{ C: 9, T: 10 }, { C: 14, T: 19 }, { C: 1, T: 3 }, { C: 2, T: 7 }, { C: 1, T: 5 }];

  RT.chapters[8] = {
    id: 8,
    title: 'Global scheduling',
    pages: [61, 67],
    minutes: 90,
    goals: [
      'prove that no online scheduler is optimal on m > 1 processors (Theorem 80)',
      'recognise scheduling anomalies and explain why they make multiprocessor analysis hard',
      'state the exact feasibility condition for periodic implicit-deadline systems and explain PFAIR (lag, Theorems 89–90)',
      'apply the global EDF test (Theorem 91) and choose the best k for EDF^(k) (Theorem 93, Corollary 94)',
    ],
    prereq: 'Chapters 6–7; EDF (Chapter 4) and the processor-sharing argument of Theorem 53.',

    sections: [
      {
        id: '8.1.1', title: 'No online optimal scheduler exists', page: 61,
        blocks: [
          { p: R`Global scheduling allows migrations. The chapter starts with <b>negative</b> results: on several processors, some things that hold on one processor become impossible.` },
          { def: { label: 'Definition 79 (Online scheduler)', page: 61, body: R`An online scheduler takes its decisions at run time, using the characteristics of the jobs already released, with no knowledge of when future jobs will be released.` } },
          { p: R`EDF is online and optimal on <i>one</i> processor (Theorem 52): it never needs to know the future. On several processors, this fails.` },
          { thm: { label: 'Theorem 80', page: 61, body: R`For any $m>1$, no online and optimal scheduling algorithm exists.` } },
          { proof: { label: 'Proof of Theorem 80 (adversary argument, m = 2, dense time)', steps: [
            R`At time 0 three jobs arrive: $J_1,J_2$ with $e=2$, $d=4$, and $J_3$ with $e=4$, $d=8$. Any online algorithm behaves in one of two ways on $[0,2)$: (i) it gives $J_3$ a strictly positive amount of time, or (ii) it does not run $J_3$ at all.`,
            R`<b>Case (i).</b> Two processors give at most 4 units of work in $[0,2)$, and $J_3$ took some of it, so $J_1$ or $J_2$ (say $J_2$) is unfinished at 2. The adversary now releases $J_4,J_5$ at $t=2$ with $e=2$, $d=4$. In $[2,4)$ the two processors must execute $J_4$, $J_5$ completely (4 units) <i>and</i> the rest of $J_2$: impossible. Yet the job set is feasible: run $J_1,J_2$ in $[0,2)$, then $J_4,J_5$ in $[2,4)$, and $J_3$ in $[4,8)$.`,
            R`<b>Case (ii).</b> $J_3$ did not run in $[0,2)$. Since a job uses one processor at a time, it gets at most 2 units in $[2,4)$, so at least 2 units remain at $t=4$. The adversary releases $J_4',J_5'$ at $t=4$ with $e=4$, $d=8$: they need both processors for all of $[4,8)$, leaving no room for $J_3$. Feasible with clairvoyance: run $J_3$ on $\pi_1$ during $[0,4)$ and $J_1$ then $J_2$ on $\pi_2$.`,
            R`Whatever the online algorithm does, there is a release pattern, feasible on its own, on which it fails. So no online algorithm is optimal. $\square$`,
          ] } },
          { widget: { name: 'online-adversary', title: 'Play against the adversary (discrete version)', caption: R`Choose the jobs to run in slots 0 and 1. The adversary looks at your choice, then picks its release pattern. An exhaustive search then looks for your best continuation, and for a clairvoyant schedule of the same jobs.` } },
          { p: R`In short, optimal multiprocessor decisions need <b>clairvoyance</b>: the ability to predict future releases.` },
          { check: { id: 'c8-1', type: 'tf', q: 'Theorem 80 contradicts the optimality of EDF on one processor.', answer: false, explain: 'Theorem 80 is for m > 1. On one processor EDF is online and optimal (Theorem 52).' } },
        ],
      },
      {
        id: '8.1.2', title: 'Scheduling anomalies', page: 62,
        blocks: [
          { def: { label: 'Definition 81 (Scheduling anomaly)', page: 62, body: R`A scheduling anomaly occurs when a change of the system parameters that intuitively seems positive in fact jeopardises the system's schedulability.` } },
          { def: { label: 'Definition 82 (Intuitively positive change)', page: 62, body: R`A change is intuitively positive if it reduces the utilisation factor of tasks: a longer period, a smaller WCET, a faster processor.` } },
          { p: R`System 83: $\tau_1=(C{=}1,D{=}2,T{=}4)$, $\tau_2=(3,3,5)$, $\tau_3=(7,8,20)$, global DM on 2 processors ($\tau_1\succ\tau_2\succ\tau_3$): schedulable (Fig 8.1). Increase $T_1$ from 4 to 5. $U$ drops, yet $\tau_3$ misses its deadline at $t=8$ (Fig 8.2).` },
          { widget: { name: 'anomaly', title: 'System 83: increase T₁ and watch τ₃', caption: R`With $T_1=4$, the second job of $\tau_1$ arrives at 4, while $\tau_2$ is idle, so $\tau_3$ keeps running on the other processor. With $T_1=5$, $\tau_1$ and $\tau_2$ arrive together at 5 and take <b>both</b> processors, and $\tau_3$ loses a unit it can never recover.` } },
          { key: { label: 'Why anomalies happen', page: 62, body: R`Jobs cannot execute in parallel. Shifting a release can make two high-priority jobs coincide and block <i>both</i> processors at once, while before they overlapped with idle time. The total work decreased, but its distribution over time got worse.` } },
          { think: { q: R`Can this type of anomaly occur in a <i>uni</i>processor context?`, a: R`<p>Not for the preemptive uniprocessor schedulers of Part II with independent tasks. For FTP, the response-time recurrence $w=C_i+\sum_{j\in hp(i)}\lceil w/T_j\rceil C_j$ is non-decreasing in every $C_j$ and non-increasing in every $T_j$, so its smallest fixed point can only shrink after a positive change. For EDF, $U\le1$ and the demand-based tests only get easier. On one processor there is a single resource, and less work never blocks anything else. (Non-preemptive scheduling and shared resources are a different story, outside this chapter.)</p>` } },
          { key: { label: 'Consequence for sporadic tasks', page: 63, body: R`On one processor, the synchronous periodic arrival is the worst case (critical instant). On multiprocessors, because of anomalies, a sporadic task that arrives <i>later</i> than its minimal inter-arrival time can cause a miss that the periodic case does not show. Checking the synchronous periodic sub-case is <b>not enough</b>. Where the critical instant lies for multiprocessor scheduling is an open question.` } },
          { check: { id: 'c8-2', type: 'mcq', q: 'Which of these is an intuitively positive change (Definition 82)?', options: ['reducing a WCET', 'reducing a period', 'adding a task', 'reducing the number of processors'], answer: 0, explain: 'It lowers U_i. Increasing a period or the processor speed also counts.' } },
        ],
      },
      {
        id: '8.2.1', title: 'Periodic implicit-deadline systems: feasibility and PFAIR', page: 63,
        blocks: [
          { thm: { label: 'Theorem 84', page: 63, body: R`A periodic implicit-deadline system is feasible on $m$ identical processors <b>iff</b> $$U(\tau)\le m\quad\text{and}\quad U_{\max}(\tau)\le1.$$` } },
          { p: R`<b>Proof idea.</b> Necessity: $m$ processors provide at most $m$ units of work per time unit, and one task can use at most one of them. Sufficiency: cut the timeline into infinitesimal slots and give $\tau_i$ a fraction $U(\tau_i)$ of a processor in each slot. The fractions fit because their sum is $\le m$ and each is $\le1$. Each job then receives exactly $C_i$ units in its window of length $T_i$ (as in Theorem 53).` },
          { think: { q: R`Why is the condition $U_{\max}(\tau)\le1$ required for $m>1$ processors?`, a: R`<p>With $m>1$ the first condition alone would allow a task with $U_i>1$, for example $U_i=1.5$ on $m=2$ processors with $U(\tau)=1.5\le2$. That task would need $1.5$ units of work per time unit, i.e. to run on two processors simultaneously. Jobs cannot run in parallel (§6.2.1), so it can never be served. For $m=1$ the condition is implied by $U\le1$.</p>` } },
          { def: { label: 'Definition 85 (Ideal fairness)', page: 64, body: R`Ideal fairness schedules each task at a <b>constant rate</b>: each task $\tau_i$ progresses exactly at rate $U(\tau_i)$. On $[0,t)$ it receives exactly $U(\tau_i)\times t$ units.` } },
          { p: R`An ideal fair schedule meets every deadline, but it cannot be implemented: it needs preemptions <i>inside</i> time slots, which discrete time forbids, and an enormous number of context switches. <b>PFAIR</b> is its discrete approximation: time is cut into quanta, and once per quantum the scheduler picks at most $m$ tasks to run.` },
          { def: { label: 'Definition 86 (Schedule)', page: 64, body: R`A schedule is a function $S:\tau\times\mathbb N\to\{0,1\}$ with $S(\tau_i,t)=1$ iff $\tau_i$ is scheduled in $[t,t+1)$.` } },
          { def: { label: 'Definition 87 (Lag)', page: 64, body: R`$$\text{lag}(\tau_i,t)\stackrel{\text{def}}{=}U(\tau_i)\cdot t-\sum_{\ell=0}^{t-1}S(\tau_i,\ell).$$ The ideal fair allocation minus what the task actually received up to $t$.` } },
          { def: { label: 'Definition 88 (PFAIR schedule)', page: 65, body: R`A schedule is PFAIR iff $-1\lt \text{lag}(\tau_i,t)\lt 1$ for all $\tau_i\in\tau$ and all $t\in\mathbb N$. Equivalently, at every $t$, $\tau_i$ has received either $\lfloor U(\tau_i)\,t\rfloor$ or $\lceil U(\tau_i)\,t\rceil$ units.` } },
          { thm: { label: 'Theorem 89', page: 65, body: R`PFAIRness implies that all the deadlines are met.` } },
          { proof: { label: 'Proof of Theorem 89', steps: [
            R`Each job of $\tau_i$ must receive $C_i$ units in $[\ell T_i,(\ell+1)T_i)$, $\ell\in\mathbb N$.`,
            R`At $t=\ell\,T_i$: $U(\tau_i)\,t=\frac{C_i}{T_i}\ell T_i=\ell C_i$, an integer. The received amount is an integer strictly within distance 1 of $\ell C_i$, so it equals $\ell C_i$ <b>exactly</b>.`,
            R`So at every period boundary the PFAIR schedule matches the ideal fair one: by $(\ell+1)T_i$ the task has received $(\ell+1)C_i$ units, i.e. jobs $1,\ldots,\ell+1$ are all complete. Every deadline is met. $\square$`,
          ] } },
          { thm: { label: 'Theorem 90 (PFAIR optimality)', page: 65, body: R`Let $\tau$ be a periodic synchronous implicit-deadline system. A PFAIR schedule exists for $\tau$ on $m$ processors iff $U(\tau)\le m$ and $U_{\max}\le1$.` } },
          { p: R`So PFAIR schedules <b>every</b> feasible system of this class: it is optimal. This does not contradict Theorem 80, because here the tasks are periodic, so all future release times are known. Algorithms that build PFAIR schedules: PF, PD and PD². The simulator below uses the PD² rules. Unit $j$ of $\tau_i$ must run inside its window $[\lfloor (j-1)/U_i\rfloor,\lceil j/U_i\rceil)$. Among the tasks whose window has opened, the one with the earliest window end runs first, with two tie-breaking rules (b-bit, group deadline).` },
          { widget: { name: 'pfair', title: 'PFAIR: staying within ±1 of the fluid schedule', caption: R`Pick a task to see its staircase stay inside the band. Switch to global EDF on the first example: it misses a deadline although $U=1.45\le2$. The second example has $U=m$ exactly: PFAIR succeeds by preempting and migrating at almost every slot, while EDF misses. On System 119, PFAIR preempts three times as often as EDF. Optimality has a run-time price.` } },
          { check: { id: 'c8-3', type: 'num', q: R`$\tau_i$ with $U(\tau_i)=2/5$ in a PFAIR schedule: how many units can it have received by $t=7$? Give the larger possible value.`, answer: 3, explain: R`$U\,t=2.8$: either $\lfloor2.8\rfloor=2$ or $\lceil2.8\rceil=3$.` } },
          { check: { id: 'c8-4', type: 'tf', q: 'A PFAIR schedule has lag 0 for every task at every multiple of its period.', answer: true, explain: 'At t = ℓT_i the ideal allocation ℓC_i is an integer, so |lag| < 1 forces lag = 0 (proof of Theorem 89).' } },
        ],
      },
      {
        id: '8.2.2', title: 'Global EDF', page: 65,
        blocks: [
          { p: R`The natural extension of EDF: at each instant, run the $m$ active jobs with the earliest absolute deadlines. Only a <b>sufficient</b> test is known.` },
          { thm: { label: 'Theorem 91', page: 65, body: R`A sporadic implicit-deadline system is schedulable by global EDF on $m$ processors if $$U(\tau)\le m-(m-1)\,U_{\max}.$$` } },
          { p: R`When $U_{\max}\approx1$, the bound tends to $U(\tau)\le1$: the test then guarantees no more than a single processor would. The test is very pessimistic for systems with one heavy task.` },
          { p: R`<b>Example (not in the syllabus, a classic called the Dhall effect).</b> $\tau_1=(1,5)$, $\tau_2=(1,4)$, $\tau_3=(8,8)$ on 2 processors: $U=1.45\le2$, so the system is feasible (Theorem 84). Global EDF starts the two light jobs first (earlier deadlines), $\tau_3$ starts at 1 and cannot finish its 8 units by 8. Theorem 91: $2-1\cdot1=1\lt 1.45$, so the test correctly refuses to guarantee it.` },
          { widget: { name: 'mp-demo', title: 'The Dhall-type set under three schedulers', opts: { tasks: dhall, m: 2, horizon: 40, implicit: true, editable: true, variants: [
            { label: 'global EDF', policy: 'EDF' },
            { label: 'EDF(k), k = 2', policy: 'EDFk', k: 2 },
            { label: 'PFAIR', policy: 'PFAIR' },
          ] }, caption: R`EDF$^{(2)}$ gives the heavy task $\tau_3$ top priority (the idea of the next section) and fixes the problem with only a few migrations.` } },
          { check: { id: 'c8-5', type: 'num', q: R`$m=4$, $U_{\max}=0.5$. Largest $U(\tau)$ guaranteed by Theorem 91?`, answer: 2.5, explain: R`$4-3\times0.5=2.5$.` } },
        ],
      },
      {
        id: '8.2.3', title: 'EDF^(k)', page: 66,
        blocks: [
          { p: R`Index the tasks by decreasing utilisation: $U(\tau_1)\ge U(\tau_2)\ge\cdots\ge U(\tau_n)$, and let $\tau^{(i)}\stackrel{\text{def}}{=}\{\tau_i,\tau_{i+1},\ldots,\tau_n\}$ be the $n-i+1$ lightest tasks. Solving Theorem 91 for $m$ (with $U_{\max}=U(\tau_1)$): $$U(\tau)\le m-(m-1)U(\tau_1)\iff m\ge\left\lceil\frac{U(\tau)-U(\tau_1)}{1-U(\tau_1)}\right\rceil.$$ The aim of EDF$^{(k)}$ is to need fewer processors than this.` },
          { def: { label: 'Definition 92 (EDF^(k))', page: 66, body: R`For all $i\lt k$, the jobs of $\tau_i$ receive <b>maximum priority</b> (set their absolute deadlines to $-\infty$). For $i\ge k$, the jobs of $\tau_i$ are prioritised by EDF with their unmodified deadlines.` } },
          { p: R`In words: the $k-1$ heaviest tasks get the highest priority (effectively a dedicated processor each), and the rest run under global EDF. EDF$^{(1)}$ is plain global EDF. Only the deadlines given to the kernel change, so a plain global EDF kernel can implement it.` },
          { thm: { label: 'Theorem 93', page: 66, body: R`A sporadic implicit-deadline system is schedulable on $m$ processors by EDF$^{(k)}$ if $$m\ge(k-1)+\left\lceil\frac{U(\tau^{(k+1)})}{1-U(\tau_k)}\right\rceil.$$` } },
          { p: R`Reading: $k-1$ processors for the $k-1$ heaviest tasks, plus what Theorem 91 requires for global EDF on $\tau^{(k)}$, whose heaviest task is $\tau_k$: $\left\lceil\frac{U(\tau^{(k)})-U(\tau_k)}{1-U(\tau_k)}\right\rceil=\left\lceil\frac{U(\tau^{(k+1)})}{1-U(\tau_k)}\right\rceil$.` },
          { thm: { label: 'Corollary 94', page: 67, body: R`A sporadic implicit-deadline system $\tau$ is schedulable on $m_{\min}$ processors by EDF$^{(k_{\min})}$, where $$m_{\min}(\tau)=\min_{k=1}^{n}\left\{(k-1)+\left\lceil\frac{U(\tau^{(k+1)})}{1-U(\tau_k)}\right\rceil\right\}$$ and $k_{\min}$ is a value of $k$ attaining the minimum.` } },
          { key: { label: 'System 95, worked out', page: 67, body: R`Utilisations (sorted): $0.9,\ 0.737,\ 0.333,\ 0.286,\ 0.2$; $U(\tau^{(i)})$: $2.456,\ 1.556,\ 0.819,\ 0.486,\ 0.2$.<br>$k=1$: $0+\lceil1.556/0.1\rceil=16$. $k=2$: $1+\lceil0.819/0.263\rceil=1+4=5$. $k=3$: $2+\lceil0.486/0.667\rceil=3$. $k=4$: $3+\lceil0.2/0.714\rceil=4$. $k=5$: $4+1=5$.<br>Minimum at $k=3$: <b>3 processors</b>, against 16 for plain global EDF.` } },
          { p: R`<b>About $k=n$.</b> Then $\tau^{(n+1)}=\emptyset$ and the ceiling is $\lceil0\rceil=0$, which would give $m=n-1$. But $\tau_n$ itself still needs a processor for the EDF part. The syllabus's value for System 95 ($k=5\to m=5$) counts this processor, so this course uses at least 1 for the EDF part.` },
          { widget: { name: 'global-tests', title: 'All the global tests on one task set', opts: { tasks: s95, m: 3 }, caption: R`The table applies Theorems 84, 91, 78 and Corollary 94 to the task set and the chosen $m$. Below, the synchronous periodic case is simulated under five schedulers. The EDF$^{(k)}$ table reproduces the System 95 computation.` } },
          { check: { id: 'c8-6', type: 'mcq', q: 'EDF^(1) is:', options: ['plain global EDF', 'partitioned EDF', 'EDF with one dedicated processor', 'PFAIR'], answer: 0, explain: 'With k = 1 no task gets the −∞ deadline.' } },
        ],
      },
    ],

    worked: [
      { title: 'Ex. 33: global EDF processors for System 119', page: 122,
        problem: R`System 119 ($D_i=T_i$): $\tau_1=(14,19)$, $\tau_2=(1,3)$, $\tau_3=(2,7)$, $\tau_4=(1,5)$, $\tau_5=(1,10)$. How many processors does global EDF need (Theorem 91)?`,
        steps: [
          R`$U_i$: $0.737,\ 0.333,\ 0.286,\ 0.2,\ 0.1$. $U(\tau)\approx1.656$, $U_{\max}=14/19\approx0.737$.`,
          R`$m\ge\frac{U(\tau)-U_{\max}}{1-U_{\max}}=\frac{0.919}{0.263}\approx3.49$, so $m=4$. Check: $4-3\times0.737=1.789\ge1.656$ ✓, while $m=3$ gives $3-2\times0.737=1.526\lt 1.656$ ✗.`,
          R`Remark: 4 processors are what the <i>sufficient</i> test guarantees. In simulation, global EDF schedules the synchronous periodic case on 2 processors, but because of anomalies (§8.1.2) this does not prove sporadic schedulability.`,
        ] },
      { title: 'Ex. 34: EDF^(k) for System 119', page: 122,
        problem: 'Find the number of processors m required by EDF^(k), and the optimal k (Theorem 93, Corollary 94).',
        steps: [
          R`The tasks are already sorted by decreasing $U$. $U(\tau^{(i)})$ for $i=2..6$: $0.919,\ 0.586,\ 0.3,\ 0.1,\ 0$.`,
          R`$k=1$: $0+\lceil0.919/0.263\rceil=0+4=4$. $k=2$: $1+\lceil0.586/0.667\rceil=1+1=2$. $k=3$: $2+\lceil0.3/0.714\rceil=3$. $k=4$: $3+\lceil0.1/0.8\rceil=4$. $k=5$: $4+1=5$.`,
          R`<b>$k_{\min}=2$, $m_{\min}=2$.</b> $\tau_1$ effectively has a processor of its own, and the four light tasks ($U=0.919\le1$) share the other one under EDF. Load System 119 in the widget above to check.`,
        ] },
    ],

    quiz: [
      { id: 'q8-1', type: 'mcq', q: 'An online scheduler knows:', options: ['the jobs already released, not future releases', 'all future releases', 'only the current job', 'the WCETs of future jobs and their release times'], answer: 0, explain: 'Definition 79.' },
      { id: 'q8-2', type: 'mcq', q: 'In the proof of Theorem 80, if the algorithm runs J3 during [0,2), the adversary:', options: ['releases two jobs at 2 with e = 2, d = 4', 'releases two jobs at 4 with e = 4, d = 8', 'cancels J3', 'does nothing'], answer: 0, explain: 'J1 or J2 is then unfinished and [2,4) cannot fit 4 + its remainder.' },
      { id: 'q8-3', type: 'mcq', q: 'System 83 under global DM on 2 processors: which change causes a miss?', options: [R`$T_1$ from 4 to 5`, R`$T_1$ from 4 to 3`, 'adding a third processor', R`$C_3$ from 7 to 6`], answer: 0, explain: 'Fig 8.2: τ3 misses at 8. A lower utilisation, a worse outcome: an anomaly.' },
      { id: 'q8-4', type: 'tf', q: 'On multiprocessors, checking the synchronous periodic case is enough to validate a sporadic system.', answer: false, explain: 'Anomalies: later arrivals can hurt; the critical instant is unknown.' },
      { id: 'q8-5', type: 'multi', q: R`Which systems are feasible on $m=2$ (periodic, implicit deadlines)?`, options: [R`$U_i=0.9,0.9,0.2$`, R`$U_i=1.2,0.3$`, R`$U_i=0.5,0.5,0.5,0.5$`, R`$U_i=0.9,0.9,0.9$`], answer: [0, 2], explain: R`Theorem 84: need $U\le2$ and $U_{\max}\le1$. The second has $U_{\max}>1$, the fourth has $U=2.7$.` },
      { id: 'q8-6', type: 'num', q: R`$U(\tau_i)=3/7$. Compute $\text{lag}(\tau_i,5)$ if $\tau_i$ has received 2 units by $t=5$ (2 decimals).`, answer: 0.14, tol: 0.006, explain: R`$15/7-2=1/7\approx0.14$.` },
      { id: 'q8-7', type: 'mcq', q: 'Why does PFAIR optimality (Theorem 90) not contradict Theorem 80?', options: ['periodic tasks: all future releases are known', 'PFAIR is not online', 'PFAIR only works for m = 1', 'Theorem 80 is about uniform platforms'], answer: 0, explain: '§8.2.1.' },
      { id: 'q8-8', type: 'num', q: R`Theorem 91 with $m=3$, $U_{\max}=0.6$: bound on $U(\tau)$?`, answer: 1.8, explain: R`$3-2\times0.6=1.8$.` },
      { id: 'q8-9', type: 'num', q: R`System 95: $m_{\min}$ by Corollary 94?`, answer: 3, explain: R`Reached for $k=3$.` },
      { id: 'q8-10', type: 'mcq', q: 'In EDF^(k), the jobs of the k−1 heaviest tasks:', options: ['get deadline −∞ (maximum priority)', 'are partitioned', 'are dropped', 'are scheduled by RM'], answer: 0, explain: 'Definition 92.' },
      { id: 'q8-11', type: 'num', q: R`Ex. 33: processors required by global EDF (Theorem 91) for System 119?`, answer: 4, explain: R`$\lceil0.919/0.263\rceil=\lceil3.49\rceil=4$.` },
      { id: 'q8-12', type: 'tf', q: 'Theorem 91 is necessary and sufficient for global EDF.', answer: false, explain: 'It is only sufficient (and pessimistic when U_max ≈ 1).' },
    ],

    cards: [
      { id: 'k8-1', front: 'Theorem 80', back: 'For m > 1 no online optimal scheduler exists (adversary: J1, J2 (2,4), J3 (4,8); release (2,4) jobs at 2 or (4,8) jobs at 4).' },
      { id: 'k8-2', front: 'Definitions 81–82: anomaly', back: 'An intuitively positive change (lower U: longer T, smaller C, faster CPU) makes the system unschedulable. Example: System 83, T₁ 4→5.' },
      { id: 'k8-3', front: 'Theorem 84 / 90', back: R`Periodic implicit-deadline on $m$ processors: feasible (and PFAIR-schedulable, if synchronous) iff $U\le m$ and $U_{\max}\le1$.` },
      { id: 'k8-4', front: 'Definition 87: lag', back: R`$\text{lag}(\tau_i,t)=U_i\,t-\sum_{\ell\lt t}S(\tau_i,\ell)$. PFAIR: $-1\lt \text{lag}\lt 1$ always.` },
      { id: 'k8-5', front: 'Theorem 89 (proof idea)', back: R`At $t=\ell T_i$, $U_i t=\ell C_i$ is an integer, so $|\text{lag}|\lt 1$ forces lag $=0$: every job has received exactly $C_i$ by its deadline.` },
      { id: 'k8-6', front: 'Theorem 91: global EDF', back: R`Sufficient: $U(\tau)\le m-(m-1)U_{\max}$. Equivalent: $m\ge\lceil(U-U_{\max})/(1-U_{\max})\rceil$.` },
      { id: 'k8-7', front: 'Definition 92: EDF^(k)', back: 'Tasks sorted by decreasing U. τ1..τ_{k−1} get deadline −∞; the rest use EDF. EDF^(1) = global EDF.' },
      { id: 'k8-8', front: 'Theorem 93 / Corollary 94', back: R`$m\ge(k-1)+\lceil U(\tau^{(k+1)})/(1-U(\tau_k))\rceil$; choose $k$ minimising it. System 95: $k=3$, $m=3$ (vs 16 for EDF).` },
      { id: 'k8-9', front: 'Ex. 33–34: System 119', back: 'Global EDF (Thm 91): m = 4. EDF^(k): k = 2 gives m = 2.' },
    ],
  };
})();
