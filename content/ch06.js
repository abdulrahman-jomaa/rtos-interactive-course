/* Chapter 6 — Multiprocessor scheduling: introduction & motivation (syllabus pp. 49–55) + Chapter 17 ex. 29–30 (p. 121). */
(function () {
  const R = String.raw;
  const s73 = [{ C: 1, D: 4, T: 4 }, { C: 3, D: 5, T: 5 }, { C: 7, D: 20, T: 20 }];
  const s75 = [{ C: 2, D: 2, T: 3 }, { C: 3, D: 3, T: 4 }, { C: 5, D: 12, T: 12 }];
  const s77 = [{ C: 2, D: 2, T: 3 }, { C: 3, D: 3, T: 4 }, { C: 4, D: 12, T: 12 }, { C: 3, D: 12, T: 12 }];

  RT.chapters[6] = {
    id: 6,
    title: 'Introduction & motivation',
    pages: [49, 55],
    minutes: 60,
    goals: [
      'explain why multicore platforms appeared and what parallelism they do and do not allow',
      'distinguish identical, uniform and unrelated platforms (Definitions 68–70)',
      'distinguish partitioned and global scheduling, and count migrations in a global schedule',
      'prove that partitioned and global FJP scheduling are incomparable (Lemmas 74 and 76)',
    ],
    prereq: 'Part II, in particular EDF optimality (Theorem 52), Corollary 54 (U ≤ 1) and RM/DM.',

    sections: [
      {
        id: '6.1', title: 'Why multiprocessors?', page: 51,
        blocks: [
          { p: R`Moore observed in 1965 that the number of transistors per chip doubled at a steady pace, and for decades single-processor speed followed. Around 2002–2006 clock frequencies stopped rising (Fig 6.1). Two causes: <b>physical limits</b> (heat dissipation, and feature sizes approaching atomic dimensions) and <b>cost</b> (such chips are very expensive to build).` },
          { p: R`The industry's answer was to put several processors (cores) on one chip. This part studies <b>tightly coupled</b> processors: they share one clock (a common time reference) and one memory.` },
        ],
      },
      {
        id: '6.2', title: 'The multiprocessor scheduling problem', page: 51,
        blocks: [
          { key: { label: 'The parallelism is limited', page: 51, body: R`At every instant: (1) each processor is idle or runs <b>one</b> job; (2) each job is waiting, running on <b>one</b> processor, or completed. A job can never run on two processors at the same time: there is <b>no job parallelism</b>. Much of what follows (anomalies, the condition $U_{\max}\le1$, the failures of global scheduling) comes from this rule.` } },
          { def: { label: 'Definition 68 (Identical parallel machines)', page: 52, body: R`All processors have the same computing power.` } },
          { def: { label: 'Definition 69 (Uniform parallel machines)', page: 52, body: R`Processor $\pi_j$ has its own capacity $s_j$: a job running on $\pi_j$ for $t$ time units executes $s_j\times t$ units of work.` } },
          { def: { label: 'Definition 70 (Unrelated parallel machines)', page: 52, body: R`A rate $s_{i,j}$ is attached to each pair (job $J_i$, processor $\pi_j$): $J_i$ running on $\pi_j$ for $t$ units executes $s_{i,j}\times t$ units of work.` } },
          { widget: { name: 'platforms', title: 'Three kinds of platforms', caption: R`Identical $\subset$ Uniform $\subset$ Unrelated: each model is a special case of the next. From now on the platform is <b>identical</b>, with $m$ processors $\pi_1,\ldots,\pi_m$.` } },
          { check: { id: 'c6-1', type: 'mcq', q: R`On a uniform platform with $s_1=1$, $s_2=3$, a job needing 6 units of work runs alone on $\pi_2$. When does it finish if it starts at 0?`, options: ['2', '6', '18', '3'], answer: 0, explain: R`It executes $3$ units of work per time unit: $6/3=2$.` } },
          { def: { label: 'Definition 71 (Partitioned scheduling)', page: 53, body: R`Each task is assigned <b>statically</b> to one processor. Each processor has its own local queue holding the tasks assigned to it, and schedules them with a <b>local</b> uniprocessor policy (for example EDF), independently of the other processors. A processor never sees the tasks of another processor.` } },
          { def: { label: 'Definition 72 (Global scheduling)', page: 53, body: R`There is a single queue holding all the jobs of the system. At each instant the scheduler decides <b>globally</b> which (at most $m$) jobs run, from the job priorities and the available processors. A job may run on any processor.` } },
          { p: R`A <b>migration</b> occurs when a job (or task) is paused on one processor and later resumed on a different one. Partitioned scheduling has no migrations by construction: once tasks are assigned, the whole of Part II applies processor by processor. Global scheduling allows migrations. Global scheduling is <i>not</i> a special form of partitioned scheduling.` },
        ],
      },
      {
        id: '6.3', title: 'Partitioning and global scheduling on an example', page: 53,
        blocks: [
          { p: R`System 73: $\tau_1=(C{=}1,T{=}4,D{=}4)$, $\tau_2=(3,5,5)$, $\tau_3=(7,20,20)$ on $m=2$ processors. A feasible partition: $\{\tau_1,\tau_2\}$ on $\pi_1$ ($U=1/4+3/5=0.85\le1$, so EDF works by Corollary 54) and $\{\tau_3\}$ on $\pi_2$. Global deadline monotonic gives $\tau_1\succ\tau_2\succ\tau_3$ (Fig 6.2).` },
          { widget: { name: 'mp-demo', title: 'System 73: partitioned vs global', opts: { tasks: s73, m: 2, horizon: 20, variants: [
            { label: 'global DM', policy: 'DM' },
            { label: 'partitioned EDF', policy: 'EDF', partition: [0, 0, 1] },
            { label: 'global DM, fewer migrations', policy: 'DM', assign: 'sticky' },
          ] }, caption: R`"global DM" places each job like Fig 6.2: a job stays on its processor if it is free, otherwise it takes the processor of its task's number, otherwise the first free one. The last variant uses another rule: a running job keeps its processor whenever possible.` } },
          { think: { q: R`Look at Fig 6.2 (first variant above) on $[0,20)$. How many migrations occur?`, a: R`<p><b>Two</b>, both by the single job of $\tau_3$. It runs on $\pi_1$ in $[1,4)$. At $t=4$ the second job of $\tau_1$ arrives and takes $\pi_1$, while $\tau_2$ is idle, so $\tau_3$ continues on $\pi_2$ during $[4,5)$: first migration. At $t=5$, $\tau_1$ is done and $\tau_2$'s second job takes $\pi_2$; $\tau_3$ goes back to $\pi_1$ for $[5,8)$: second migration. It finishes at $8\le20$.</p><p>Notice the third variant: the <i>same</i> jobs run at the same instants, but $\tau_1$ is placed on $\pi_2$ at $t=4$ and $\tau_3$ never moves. Which jobs run is fixed by the priorities; <b>which processor</b> each one uses is a free choice of the global scheduler, and the number of migrations depends on it.</p>` } },
          { check: { id: 'c6-2', type: 'tf', q: 'In a partitioned schedule, a job can be preempted on π1 and resumed on π2.', answer: false, explain: 'Each task, hence each of its jobs, is bound to one processor: partitioned scheduling has no migrations.' } },
        ],
      },
      {
        id: '6.4.1', title: 'Partitioned and global scheduling are incomparable', page: 54,
        blocks: [
          { thm: { label: 'Lemma 74', page: 54, body: R`There exist task sets that are schedulable with global FJP algorithms but not with partitioned FJP ones.` } },
          { proof: { label: 'Proof of Lemma 74 (System 75, m = 2)', steps: [
            R`System 75: $\tau_1=(C{=}2,D{=}2,T{=}3)$, $\tau_2=(3,3,4)$, $\tau_3=(5,12,12)$. Utilisations: $U_1=2/3$, $U_2=3/4$, $U_3=5/12$.`,
            R`<b>No partition works.</b> Three tasks on two processors: some processor receives two tasks. Every pair overloads it: $U_1+U_2=17/12$, $U_1+U_3=13/12$, $U_2+U_3=14/12$, all $>1$. By Lemma 14, no uniprocessor algorithm can schedule more than 100% of the processor, so no partitioned algorithm at all works.`,
            R`<b>A global FJP algorithm works:</b> give $\tau_3$'s jobs the lowest priority. Since $C_1=D_1$ and $C_2=D_2$, the jobs of $\tau_1$ and $\tau_2$ have zero laxity at release; with the two highest priorities they run immediately and meet all their deadlines.`,
            R`$\tau_3$ needs 5 slots in each window $[12k,12k+12)$, and can use any slot in which $\tau_1$ and $\tau_2$ do not occupy both processors. In $[0,12)$, $\tau_1$ runs in $\{0,1,3,4,6,7,9,10\}$ and $\tau_2$ in $\{0,1,2,4,5,6,8,9,10\}$. Both run in $\{0,1,4,6,9,10\}$, so $\tau_3$ has the 6 slots $\{2,3,5,7,8,11\}$, at least the 5 it needs. The pattern repeats every 12 units.`,
            R`The syllabus phrases the count for any 12 consecutive slots, which also covers sporadic arrivals. $\tau_1$ executes in at most 8 of them. If it executes in fewer, $\tau_3$ has room. If exactly 8, $\tau_1$'s jobs arrive exactly 3 units apart, and the syllabus uses $\tau_2$'s parameters to find the extra slot that $\tau_3$ needs on the other processor. The explicit count above is this argument for the synchronous periodic case. $\square$`,
          ] } },
          { thm: { label: 'Lemma 76', page: 55, body: R`There exist task sets that are schedulable using partitioned FJP algorithms but not with global FJP algorithms.` } },
          { proof: { label: 'Proof of Lemma 76 (System 77, m = 2)', steps: [
            R`System 77: $\tau_1=(2,2,3)$, $\tau_2=(3,3,4)$, $\tau_3=(4,12,12)$, $\tau_4=(3,12,12)$ as $(C,D,T)$.`,
            R`<b>Partitioned works:</b> $\{\tau_1,\tau_3\}$ on $\pi_1$ with $U=2/3+4/12=1$, and $\{\tau_2,\tau_4\}$ on $\pi_2$ with $U=3/4+3/12=1$. Implicit deadlines and $U\le1$ on each processor: local EDF schedules both (Corollary 54).`,
            R`<b>No global FJP assignment works.</b> Consider the synchronous arrival on $[0,12)$. The jobs of $\tau_1$ and $\tau_2$ have zero laxity: any delay causes a miss, so they must always be among the running jobs. They occupy exactly the slots computed in Lemma 74: both processors in $\{0,1,4,6,9,10\}$, one processor in $\{2,3,5,7,8\}$, none in $\{11\}$.`,
            R`What remains: one processor in 5 slots plus two processors in slot 11, i.e. $5+2=7$ processor-slots, and $\tau_3$ and $\tau_4$ need exactly $4+3=7$. There is <b>no slack</b>: not a single processor-slot may be wasted.`,
            R`In $[0,12)$ there is one job $J_3$ of $\tau_3$ and one job $J_4$ of $\tau_4$. In each single free slot the higher-priority one runs. If $J_3\succ J_4$: $J_3$ takes slots $2,3,5,7$ and completes, $J_4$ only gets slots 8 and 11: 2 units $\lt 3$. If $J_4\succ J_3$: $J_4$ completes in $2,3,5$, $J_3$ gets $7,8,11$: 3 units $\lt 4$.`,
            R`In both cases, at $t=11$ only one job is left, and it cannot use the two free processors at once (no intra-job parallelism). A processor-slot is lost and a deadline is missed at 12 (Fig 6.4). $\square$`,
          ] } },
          { widget: { name: 'incomparable', title: 'Every partition vs every global priority order', opts: { presets: {
            'System 75 (Lemma 74)': { tasks: s75, m: 2 },
            'System 77 (Lemma 76)': { tasks: s77, m: 2 },
          } }, caption: R`Left: every way to split the tasks over the 2 processors (up to renaming of the processors), each scheduled by local EDF. Right: every global fixed-priority order, plus global EDF. System 75: all partitions fail, some global orders succeed. System 77: the opposite.` } },
          { key: { label: 'Recap', page: 55, body: R`Lemma 74: some systems need global scheduling. Lemma 76: some systems need partitioning. Global and partitioned scheduling are <b>incomparable</b>: neither family dominates the other.` } },
          { check: { id: 'c6-3', type: 'mcq', q: 'Why does a processor-slot get wasted at t = 11 in the proof of Lemma 76?', options: ['only one job is left and a job cannot run on two processors at once', 'the scheduler is not work-conserving', 'τ1 is released at 11', 'EDF breaks ties badly'], answer: 0, explain: 'Two processors are free but only one unfinished job remains: without job parallelism one processor idles.' } },
        ],
      },
    ],

    worked: [
      { title: 'Ex. 29: global RM succeeds, partitioned RM fails', page: 121,
        problem: 'Find a system that can be scheduled using global RM, but not using partitioned RM on the same hardware. Hint: think about processor utilisation.',
        steps: [
          R`Idea from the hint: make every pair of tasks exceed $U=1$. Then, with $n=m+1$ tasks, any partition puts two tasks on the same processor and overloads it. This rules out <i>every</i> uniprocessor algorithm on that processor, RM included.`,
          R`System 75 already does this with $m=2$, and its RM priorities ($T=3\lt 4\lt 12$) are the order $\tau_1\succ\tau_2\succ\tau_3$ used in Lemma 74, so global RM schedules it.`,
          R`An implicit-deadline example: $\tau_1=(C{=}2,T{=}5)$, $\tau_2=(5,6)$, $\tau_3=(4,6)$, $m=2$. Pairs: $0.4+0.833$, $0.4+0.667$, $0.833+0.667$, all $>1$, so no partition works. Global RM ($\tau_1\succ\tau_2\succ\tau_3$) meets every deadline over the hyperperiod $[0,30)$. Check it in the sandbox with 2 processors.`,
        ] },
      { title: 'Ex. 30 (optional): partitioned RM succeeds, global RM fails', page: 121,
        problem: 'Find a system that can be scheduled using partitioned RM, but not using global RM.',
        steps: [
          R`Global RM is a global FJP algorithm (fixed task priorities are a special case of fixed job priorities). By Lemma 76, System 77 defeats <i>every</i> global FJP algorithm, so it defeats global RM.`,
          R`Partitioned RM on $\{\tau_1,\tau_3\}$ / $\{\tau_2,\tau_4\}$: the L&L bound fails ($U=1>2(\sqrt2-1)$), so use the exact test (RTA). On $\pi_1$: $w=4+\lceil w/3\rceil 2$ gives $4,8,10,12,12$, so $R_3=12\le12$. On $\pi_2$: $w=3+\lceil w/4\rceil 3$ gives $3,6,9,12,12$, so $R_4=12\le12$. Both processors are RM-schedulable.`,
          R`Remark: the sufficient L&L test would have rejected this partition. Exact tests matter when the processors are heavily loaded.`,
        ] },
    ],

    quiz: [
      { id: 'q6-1', type: 'mcq', q: 'Which two factors stopped the growth of single-processor clock speed (≈ 2002–2006)?', options: ['physical limits (heat, atomic size) and manufacturing cost', 'lack of software and patents', 'memory size and disk speed', 'real-time constraints and deadlines'], answer: 0, explain: 'Section 6.1.' },
      { id: 'q6-2', type: 'multi', q: 'Select all statements that hold on a multiprocessor platform in this course.', options: ['a processor runs at most one job at a time', 'a job runs on at most one processor at a time', 'a job may run on two processors to finish faster', 'a processor may be idle'], answer: [0, 1, 3], explain: 'No job parallelism (§6.2.1).' },
      { id: 'q6-3', type: 'mcq', q: R`In an <b>unrelated</b> platform, the execution rate depends on:`, options: ['the pair (job, processor)', 'the processor only', 'nothing: all rates are 1', 'the job only'], answer: 0, explain: 'Definition 70: rate s_{i,j}.' },
      { id: 'q6-4', type: 'tf', q: 'Every identical platform is also a uniform platform.', answer: true, explain: 'Take all s_j = 1: Identical ⊂ Uniform ⊂ Unrelated.' },
      { id: 'q6-5', type: 'mcq', q: 'In partitioned scheduling, scheduling decisions are made:', options: ['independently on each processor, from its local queue', 'globally from a single queue', 'offline only', 'by migrating jobs to the least-loaded processor'], answer: 0, explain: 'Definition 71.' },
      { id: 'q6-6', type: 'num', q: R`System 73 under global DM drawn as in Fig 6.2: how many migrations in $[0,20)$?`, answer: 2, explain: R`$\tau_3$ moves $\pi_1\to\pi_2$ at 4 and $\pi_2\to\pi_1$ at 5.` },
      { id: 'q6-7', type: 'mcq', q: R`System 75 ($U_1=2/3$, $U_2=3/4$, $U_3=5/12$, $m=2$). Why can no partition work?`, options: ['every pair of tasks has total utilisation above 1', 'the total utilisation exceeds 2', 'τ3 has a long period', 'deadlines are not implicit'], answer: 0, explain: 'Pigeonhole: two tasks share a processor; any pair exceeds 1.' },
      { id: 'q6-8', type: 'num', q: R`System 77 on $[0,12)$, $m=2$: how many processor-slots are left over for $\tau_3$ and $\tau_4$ once $\tau_1$ and $\tau_2$ have run?`, answer: 7, explain: R`24 processor-slots minus $\tau_1$'s 8 and $\tau_2$'s 9 gives 7, exactly $C_3+C_4$: no slack.` },
      { id: 'q6-9', type: 'mcq', q: 'What do Lemmas 74 and 76 together show?', options: ['global and partitioned scheduling are incomparable', 'global scheduling dominates partitioned', 'partitioned scheduling dominates global', 'EDF is optimal on multiprocessors'], answer: 0, explain: 'Each family schedules some systems the other cannot.' },
      { id: 'q6-10', type: 'tf', q: 'Global RM can schedule System 77 on two processors.', answer: false, explain: 'Global RM is a global FJP algorithm; Lemma 76 rules all of them out.' },
    ],

    cards: [
      { id: 'k6-1', front: 'Two causes of the end of clock-speed growth', back: 'Physical limits (temperature, atomic size) and cost of manufacturing.' },
      { id: 'k6-2', front: 'Limited parallelism (§6.2.1)', back: 'A processor runs ≤ 1 job; a job runs on ≤ 1 processor (no job parallelism).' },
      { id: 'k6-3', front: 'Definitions 68–70', back: R`Identical: same power. Uniform: $\pi_j$ has speed $s_j$ (work $=s_j t$). Unrelated: rate $s_{i,j}$ per (job, processor). Identical ⊂ Uniform ⊂ Unrelated.` },
      { id: 'k6-4', front: 'Partitioned vs global (Def 71/72)', back: 'Partitioned: static task→processor, local queue and policy, no migration. Global: one queue, any job on any processor, migrations allowed.' },
      { id: 'k6-5', front: 'Migration', back: 'A job/task is paused on one processor and resumed on another.' },
      { id: 'k6-6', front: 'Lemma 74 (System 75)', back: R`(2,2,3),(3,3,4),(5,12,12), $m=2$: every pair has $U>1$, so partitioning fails; global FJP with $\tau_3$ lowest works.` },
      { id: 'k6-7', front: 'Lemma 76 (System 77)', back: R`(2,2,3),(3,3,4),(4,12,12),(3,12,12): partition $\{\tau_1,\tau_3\},\{\tau_2,\tau_4\}$ with EDF works; global FJP loses a processor-slot at $t=11$ and misses.` },
      { id: 'k6-8', front: 'Incomparability', back: 'Neither global nor partitioned scheduling dominates the other (Lemmas 74 + 76).' },
    ],
  };
})();
