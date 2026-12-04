/* Chapter 4 — Fixed Job Priority (FJP): EDF (syllabus pp. 41–46) + Chapter 15 exercises 16–20 (p. 114). */
(function () {
  const R = String.raw;
  const s56 = [{ C: 2, D: 4, T: 4 }, { C: 3, D: 7, T: 7 }];
  const s111 = [{ C: 3, D: 5, T: 5 }, { C: 2, D: 8, T: 9 }, { C: 1, D: 4, T: 11 }];

  RT.chapters[4] = {
    id: 4,
    title: 'Fixed Job Priority (FJP): EDF',
    pages: [41, 46],
    minutes: 90,
    goals: [
      R`prove that EDF is optimal for <b>any</b> feasible set of jobs on one processor, by the exchange argument`,
      R`prove that $U(\tau)\le1$ is necessary <b>and sufficient</b> for EDF with implicit deadlines`,
      R`choose the right EDF feasibility interval: $[0,L)$ for synchronous systems, $[0,O_{\max}+2P)$ for asynchronous ones`,
      R`use system configurations (Definition 60) to decide feasibility of asynchronous arbitrary-deadline systems (Theorem 61)`,
      'tell when a task set is EDF-feasible but not FTP-feasible',
    ],
    prereq: R`Chapter 3: feasibility intervals, busy period $\lambda_n$, Lemma 27 (work conservation), proofs by induction.`,

    sections: [
      {
        id: '4.0', title: 'From task priorities to job priorities', page: 41,
        blocks: [
          { p: R`In an FTP scheduler all jobs of a task share one priority. A <b>fixed job priority</b> (FJP) scheduler gives each <b>job</b> its own priority, which is fixed for the job's lifetime but can differ between jobs of the same task. EDF is the main FJP scheduler: it ranks jobs by <b>absolute</b> deadline, the earlier the higher (Definition 12, Chapter 2).` },
          { key: { label: 'The hierarchy', body: R`FTP ⊂ FJP ⊂ DP (dynamic priority). Each class is more flexible than the previous one. Chapter 3 found FTP-optimal rules; here we get a much stronger statement: EDF is optimal among <b>all</b> schedulers on one processor.` } },
          { check: { id: 'c4-1', type: 'tf', q: 'Under EDF, two jobs of the same task can have different priorities relative to a job of another task.', answer: true, explain: R`In System 13 (Chapter 2), $\tau_1$'s job beats $\tau_2$'s job at some instants and loses at others: priorities are per job, not per task.` } },
        ],
      },
      {
        id: '4.1.1', title: 'Optimality of EDF', page: 41,
        blocks: [
          { def: { label: 'Definition 51 (Feasibility)', page: 41, body: R`A job set $J$ is <b>feasible</b> if some schedule meets all the deadlines of $J$.` } },
          { p: R`Compare with Definition 19: FTP-feasibility asks for a feasible <i>fixed task order</i>; feasibility asks for <i>any</i> schedule at all, with no restriction on how it is built.` },
          { thm: { label: 'Theorem 52 (EDF optimality)', page: 41, body: R`If a job set $J$ is feasible, then EDF schedules $J$ (meets all its deadlines).` } },
          { p: R`<b>Idea.</b> Take a feasible schedule $\sigma^{(0)}$ and transform it into the EDF schedule one time slot at a time, never breaking feasibility. Notation: $\sigma^{(i)}(t)$ is the job run at slot $t$ by the $i$-th schedule; $\text{EDF}(t)$ the job EDF would run; a job is $(a,e,d)$.` },
          { proof: { label: 'Proof of Theorem 52 (induction on time slots)', steps: [
            R`Let $\mathbb P(i)$: $\sigma^{(i)}$ is feasible and $\sigma^{(i)}(t)=\text{EDF}(t)$ for all $t\lt i$ (it mimics EDF before $i$; it may differ from $i$ on).`,
            R`<b>Base.</b> $\mathbb P(0)$: $\sigma^{(0)}$ is a feasible schedule of $J$, which exists since $J$ is feasible; the condition on $t<0$ is empty.`,
            R`<b>Step.</b> Assume $\mathbb P(i)$. If $\sigma^{(i)}(i)=\text{EDF}(i)$, set $\sigma^{(i+1)}=\sigma^{(i)}$: done.`,
            R`Otherwise let $j_1=\sigma^{(i)}(i)=(a_1,e_1,d_1)$ (possibly "idle") and $j_2=\text{EDF}(i)=(a_2,e_2,d_2)$. Since $\sigma^{(i)}$ is feasible and agrees with EDF before $i$, the job $j_2$ still has work left at $i$ and $\sigma^{(i)}$ completes it before $d_2$: there is a slot $t'\in[i+1,d_2)$ where $\sigma^{(i)}$ runs $j_2$.`,
            R`By the EDF choice, $d_2\le d_1$. Define $\sigma^{(i+1)}$ by <b>swapping</b> the contents of slots $i$ and $t'$. Now $j_2$ runs at $i$: still before $d_2$. And $j_1$ runs at $t'\lt d_2\le d_1$: still before its deadline. Every other job is untouched.`,
            R`So $\sigma^{(i+1)}$ is feasible and agrees with EDF up to and including $i$: $\mathbb P(i+1)$. By induction every prefix of the EDF schedule extends to a feasible schedule, hence EDF meets all deadlines.`,
          ] } },
          { widget: { name: 'edf-exchange', title: 'The exchange argument, animated', caption: R`Start from a feasible non-EDF schedule. Each step looks at slot $i$: if it differs from EDF's choice, the EDF job is pulled forward from a later slot and the displaced job is pushed back, still before its deadline. After the last step the schedule <i>is</i> EDF.` } },
          { p: R`The syllabus also gives a proof for <b>dense</b> (non-discrete) time in Appendix A. The strength of Theorem 52 is that it is a statement about <b>job sets</b>: it does not care whether the jobs come from synchronous or asynchronous, implicit or arbitrary-deadline tasks. EDF is therefore optimal in all these cases, where FTP rules were not.` },
          { check: { id: 'c4-2', type: 'mcq', q: R`In the exchange step, why can $j_1$ be moved to slot $t'$ without missing its deadline?`, options: [R`$t'\lt d_2\le d_1$`, R`$t'\lt a_1$`, R`$j_1$ has the smallest laxity`, R`because $\sigma^{(i)}$ is work-conserving`], answer: 0, explain: R`$t'$ is before $d_2$ (feasibility of $\sigma^{(i)}$), and EDF chose $j_2$, so $d_2\le d_1$.` } },
        ],
      },
      {
        id: '4.1.2a', title: 'Synchronous, implicit deadlines: U ≤ 1 is exact', page: 42,
        blocks: [
          { thm: { label: 'Theorem 53 (Necessary and sufficient condition)', page: 42, body: R`$U(\tau)\le1$ is necessary and sufficient for the schedulability (feasibility) of periodic implicit-deadline tasks.` } },
          { proof: { label: 'Proof of Theorem 53', steps: [
            R`Necessity is Lemma 14 (Chapter 2).`,
            R`Sufficiency: build a <b>processor-sharing</b> schedule $S$: cut the timeline into infinitesimal slots and in each one give $\tau_i$ the fraction $U(\tau_i)$ of the processor. Since $\sum_i U(\tau_i)=U(\tau)\le1$, the fractions fit.`,
            R`Each job of $\tau_i$ lives in a window of length $T_i$ (implicit deadline) and receives exactly $U(\tau_i)\times T_i=C_i$ units in it. So $S$ meets every deadline: the job set is feasible.`,
          ] } },
          { widget: { name: 'processor-sharing', title: 'Processor sharing (fluid schedule)' } },
          { think: { q: 'Why can the processor-sharing schedule used in this proof not be implemented?', a: R`<p>It needs infinitely many, infinitely short time slices: the processor would switch between tasks infinitely often. Real processors have a time quantum (here, discrete time units) and every context switch costs time. Processor sharing is only a <b>proof device</b>: it shows the job set is feasible, and then Theorem 52 tells us that EDF, which is implementable, also schedules it.</p>` } },
          { thm: { label: 'Corollary 54', page: 43, body: R`An implicit-deadline periodic task set is EDF-feasible <b>iff</b> $U(\tau)\le1$. (Theorem 53 + Theorem 52, also valid in dense time.)` } },
          { check: { id: 'c4-3', type: 'mcq', q: R`$\tau_1=(C{=}1,T{=}3)$, $\tau_2=(1,4)$, $\tau_3=(2,5)$, implicit deadlines. Which is true?`, options: ['EDF schedules it, RM does not', 'both RM and EDF schedule it', 'neither does', 'RM schedules it, EDF does not'], answer: 0, explain: R`$U\approx0.983\le1$: EDF-feasible (Corollary 54). RM fails (RTA of $\tau_3$ reaches $6>5$). RM can never beat EDF on one processor (Theorem 52).` } },
        ],
      },
      {
        id: '4.1.2b', title: 'Synchronous, arbitrary deadlines: the interval [0, L)', page: 43,
        blocks: [
          { thm: { label: 'Theorem 55 (EDF-feasibility)', page: 43, body: R`If a synchronous periodic arbitrary-deadline system is EDF-feasible, then every corresponding asynchronous system (same parameters except offsets) and every corresponding sporadic system is EDF-feasible.` } },
          { p: R`So the synchronous case is still the worst case for EDF, as for FTP. <b>But</b> the first job no longer has the worst response time. System 56: $\tau_1=(C{=}2,D{=}T{=}4)$, $\tau_2=(C{=}3,D{=}T{=}7)$. Under EDF, $J_{2,1}$ has response time $5$ but $J_{2,4}$ has $6$ (Fig 4.1).` },
          { widget: { name: 'sched-demo', title: 'System 56 under EDF (Fig 4.1)', opts: { tasks: s56, policy: 'EDF', horizon: 28 }, caption: R`Read the response-time row of $\tau_2$: $5,5,5,6$. Under EDF a job of $\tau_2$ can lose against a $\tau_1$ job released <i>after</i> it, if that job's deadline is earlier.` } },
          { p: R`Which interval then? Liu & Layland claimed that a deadline cannot be missed after an idle unit; the claim is right but, as for Theorem 33, their proof was flawed. The correct statements:` },
          { thm: { label: 'Theorem 57', page: 44, body: R`When EDF schedules a synchronous periodic <b>constrained</b>-deadline system, there is no idle unit in the schedule before the first deadline miss.` } },
          { thm: { label: 'Theorem 58 (Idle point in EDF)', page: 44, body: R`When EDF schedules a synchronous periodic <b>arbitrary</b>-deadline system, there is no idle point (except the origin) before the first deadline miss.` } },
          { thm: { label: 'Corollary 59 (Feasibility interval $[0,L)$)', page: 44, body: R`For EDF and synchronous periodic arbitrary-deadline systems, $[0,L)$ is a feasibility interval, where $L$ is the first idle point after $0$.` } },
          { p: R`$L$ is the smallest positive solution of $L=\sum_{i=1}^n\lceil L/T_i\rceil C_i$, iterated from $w_0=\sum_i C_i$. It is <b>the same number</b> as $\lambda_n$ of Theorem 40: by Lemma 27 every work-conserving scheduler has the same first idle point. Only the name changes with the context (FTP vs EDF).` },
          { widget: { name: 'busy-period', title: 'Computing L', opts: { name: 'L', tasks: [{ C: 1, D: 5, T: 5 }, { C: 2, D: 4, T: 8 }, { C: 1, D: 3, T: 10 }, { C: 5, D: 15, T: 20 }], presets: { 'System 114 (Ex. 16)': [{ C: 1, D: 5, T: 5 }, { C: 2, D: 4, T: 8 }, { C: 1, D: 3, T: 10 }, { C: 5, D: 15, T: 20 }], 'System 56': s56, 'System 111': s111 } } } },
          { check: { id: 'c4-4', type: 'num', q: R`EDF, synchronous: $\tau_1=(C{=}3,D{=}5,T{=}5)$, $\tau_2=(2,8,9)$, $\tau_3=(1,4,11)$. Compute $L$.`, answer: 9, explain: R`$w_0=6$, $w_1=\lceil6/5\rceil3+\lceil6/9\rceil2+\lceil6/11\rceil1=6+2+1=9$, $w_2=6+2+1=9$. Simulating EDF on $[0,9)$ shows no miss: this set (System 111) is EDF-feasible but not FTP-feasible.` } },
        ],
      },
      {
        id: '4.1.2c', title: 'Asynchronous, arbitrary deadlines: configurations', page: 44,
        blocks: [
          { p: R`With offsets there is no synchronous busy period to use; we rely on the periodicity of the schedule again, through the notion of <b>configuration</b>.` },
          { def: { label: 'Definition 60 (Configuration)', page: 45, body: R`For a periodic system and a schedule $S$, the configuration at instant $t$ is $$C_S(\tau,t)\stackrel{\text{def}}{=}\big((\gamma_1(t),\alpha_1(t),\beta_1(t)),\dots,(\gamma_n(t),\alpha_n(t),\beta_n(t))\big)$$ where<ul><li>$\gamma_i(t)=(t-O_i)\bmod T_i$ if $t\ge O_i$ (time since the last release of $\tau_i$), and $t-O_i$ otherwise;</li><li>$\alpha_i(t)$: number of active jobs of $\tau_i$;</li><li>$\beta_i(t)$: CPU time already received by the <b>oldest</b> active job of $\tau_i$ ($0$ if none).</li></ul>` } },
          { thm: { label: 'Theorem 61', page: 45, body: R`Let $S$ be the EDF schedule of a periodic asynchronous arbitrary-deadline system $\tau$. $\tau$ is feasible <b>iff</b> (1) every deadline in $[0,O_{\max}+2P)$ is met, <b>and</b> (2) $C_S(\tau,O_{\max}+P)=C_S(\tau,O_{\max}+2P)$.` } },
          { p: R`Both conditions are needed. <b>System 62</b>: $\tau_1=(O{=}0,C{=}2,D{=}4,T{=}4)$, $\tau_2=(O{=}2,C{=}3,D{=}7,T{=}4)$. $P=4$, $O_{\max}=2$. No deadline is missed in $[0,10)$, but $\beta_2(6)=2\ne\beta_2(10)=1$: the configurations differ, the backlog drifts, and indeed $\tau_2$ misses at $t=21$ (Fig 4.2). Of course $U=\frac54>1$ here.` },
          { widget: { name: 'edf-config', title: 'Configurations at O_max + P and O_max + 2P' } },
          { thm: { label: 'Corollary 63 (Feasibility interval $[0,O_{\max}+2P)$)', page: 46, body: R`If $U(\tau)\le1$, then $[0,O_{\max}+2P)$ is a feasibility interval for periodic asynchronous arbitrary-deadline systems under EDF (condition (2) of Theorem 61 then holds automatically).` } },
          { key: { label: 'EDF feasibility: summary', body: R`<table class="table"><tr><th>system</th><th>exact test</th></tr><tr><td>implicit deadlines (any offsets)</td><td>$U(\tau)\le1$</td></tr><tr><td>synchronous, constrained or arbitrary</td><td>$U\le1$ and simulate EDF on $[0,L)$</td></tr><tr><td>asynchronous, arbitrary</td><td>$U\le1$ and simulate EDF on $[0,O_{\max}+2P)$</td></tr></table>Always check $U(\tau)\le1$ first: if it fails, nothing can schedule the set.` } },
          { check: { id: 'c4-5', type: 'num', q: R`Asynchronous system with $O=(1,2,3,4)$ and $T=(2,8,4,16)$, $U\le1$. Length of the EDF feasibility interval $[0,O_{\max}+2P)$?`, answer: 36, explain: R`$P=\operatorname{lcm}(2,8,4,16)=16$, $O_{\max}=4$: $4+32=36$.` } },
        ],
      },
    ],

    worked: [
      { title: 'Ex. 16 (System 114): smallest EDF feasibility interval', page: 114,
        problem: R`$\tau_1=(C{=}1,D{=}5,T{=}5)$, $\tau_2=(2,4,8)$, $\tau_3=(1,3,10)$, $\tau_4=(5,15,20)$, synchronous, EDF.`,
        steps: [
          R`$U=0.2+0.25+0.1+0.25=0.8\le1$. Synchronous, constrained deadlines ⇒ Corollary 59: $[0,L)$.`,
          R`$w_0=9$, $w_1=2+4+1+5=12$, $w_2=3+4+2+5=14$, $w_3=14$. So $L=14$ and $[0,14)$ is the feasibility interval.`,
          R`Simulating EDF on it: $\tau_3,\tau_2,\tau_2,\tau_1,\tau_4,\tau_1,\tau_4,\tau_4,\tau_2,\tau_2,\tau_3,\tau_1,\tau_4,\tau_4$, no miss; the first idle unit is $[14,15)$, as predicted.`,
        ] },
      { title: 'Ex. 17–19 (Systems 115 and 116): check U first', page: 114,
        problem: R`System 115: $O=(1,2,3,4)$, $C=(1,2,1,5)$, $D=(2,4,3,15)$, $T=(2,8,4,16)$. System 116: same but $D_1=5$, $D_2=15$. Smallest EDF feasibility intervals? Plot System 116.`,
        steps: [
          R`<b>Always start with Lemma 14.</b> For both systems $U=\frac12+\frac28+\frac14+\frac5{16}=1.3125>1$. Neither is feasible, for any scheduler: no feasibility interval needs to be computed, and EDF will miss (System 115 at $t=19$, System 116 at $t=26$; check in the configuration widget, preset "System 116").`,
          R`<b>Method if $U\le1$</b> (e.g. if a parameter was mistyped): both are asynchronous with arbitrary deadlines (System 116 has $D_2=15>T_2=8$ and $D_1>T_1$), so Corollary 63 gives $[0,O_{\max}+2P)$ with $P=\operatorname{lcm}(2,8,4,16)=16$ and $O_{\max}=4$: $[0,36)$.`,
        ] },
      { title: 'Ex. 20: EDF-schedulable but not DM-schedulable', page: 114,
        problem: 'Find a periodic system that EDF schedules but DM does not.',
        steps: [
          R`Implicit deadlines: $T=(3,4,5)$, $C=(1,1,2)$. $U\approx0.983\le1$ ⇒ EDF-feasible (Corollary 54); DM = RM here and fails (Chapter 3, Ex. 5).`,
          R`Constrained deadlines: System 111 ($\tau_1=(3,5,5)$, $\tau_2=(2,8,9)$, $\tau_3=(1,4,11)$). DM fails ($r_2$ reaches $9>8$), and since DM is FTP-optimal, <b>no</b> FTP order works; EDF has $L=9$ and meets every deadline in $[0,9)$.`,
        ] },
    ],

    quiz: [
      { id: 'q4-1', type: 'mcq', q: 'Theorem 52 states that EDF is optimal for:', options: ['any feasible set of jobs on one processor', 'synchronous implicit-deadline tasks only', 'constrained-deadline tasks only', 'any feasible set of jobs on any number of processors'], answer: 0, explain: 'It is a job-level statement on a uniprocessor. Chapter 8 shows EDF is not optimal on multiprocessors.' },
      { id: 'q4-2', type: 'tf', q: R`For implicit-deadline periodic tasks, $U(\tau)\le1$ is necessary and sufficient for EDF-schedulability.`, answer: true, explain: 'Corollary 54.' },
      { id: 'q4-3', type: 'mcq', q: R`In the proof of Theorem 53, the schedule used to prove feasibility is:`, options: ['a processor-sharing schedule giving each task the fraction U(τi) of every instant', 'the RM schedule', 'the LLF schedule', 'a cyclic executive table'], answer: 0, explain: 'Processor sharing: each job gets exactly C_i over its window.' },
      { id: 'q4-4', type: 'mcq', q: 'In the exchange step of the EDF optimality proof, j2 = EDF(i) is moved to slot i from a slot t\'. What do we know about t\'?', options: [R`$i\lt t'\lt d_2$`, R`$t't i$`, R`$t'=d_1$`, R`$t'>d_1$`], answer: 0, explain: R`$\sigma^{(i)}$ is feasible, so it runs $j_2$ somewhere in $[i+1,d_2)$.` },
      { id: 'q4-5', type: 'tf', q: 'Under EDF, in a synchronous constrained-deadline system, the first job of each task has the largest response time.', answer: false, explain: R`System 56: $J_{2,1}$ has $5$, $J_{2,4}$ has $6$.` },
      { id: 'q4-6', type: 'num', q: R`EDF, synchronous: $\tau_1=(C{=}2,D{=}T{=}4)$, $\tau_2=(C{=}3,D{=}T{=}7)$. Compute $L$.`, answer: 7, explain: R`$w_0=5$, $w_1=\lceil5/4\rceil2+\lceil5/7\rceil3=4+3=7$, $w_2=\lceil7/4\rceil2+\lceil7/7\rceil3=7$. So $L=7$. Note that $7$ is an idle <i>point</i> even though the processor is busy in slot $7$: every job released before $7$ is finished by $7$, and new jobs arrive exactly at $7$ and $8$.` },
      { id: 'q4-7', type: 'mcq', q: R`Which is a feasibility interval for EDF on a <b>synchronous</b> arbitrary-deadline system?`, options: [R`$[0,L)$, $L$ the first idle point after $0$`, R`$[0,D^{\max})$`, R`$[0,\min_i T_i)$`, R`$[0,S_n+P)$`], answer: 0, explain: 'Corollary 59.' },
      { id: 'q4-8', type: 'tf', q: R`$L$ (EDF) and $\lambda_n$ (FTP) are the same number for a given synchronous task set.`, answer: true, explain: 'Both are the first idle point of a work-conserving schedule; by Lemma 27 it does not depend on the scheduler.' },
      { id: 'q4-9', type: 'multi', q: R`For an asynchronous arbitrary-deadline system scheduled by EDF, Theorem 61 requires:`, options: [R`every deadline in $[0,O_{\max}+2P)$ is met`, R`$C_S(\tau,O_{\max}+P)=C_S(\tau,O_{\max}+2P)$`, R`$U(\tau)\le\ln2$`, R`synchronous release of all tasks`], answer: [0, 1], explain: 'Both conditions; System 62 shows (1) alone is not enough.' },
      { id: 'q4-10', type: 'mcq', q: R`In Definition 60, $\beta_i(t)$ is:`, options: ['the CPU time already received by the oldest active job of τi', 'the number of active jobs of τi', 'the time since the last release of τi', 'the remaining execution time of the newest job'], answer: 0, explain: R`$\gamma$: time since release; $\alpha$: number of active jobs; $\beta$: CPU time of the oldest active job.` },
      { id: 'q4-11', type: 'num', q: R`Asynchronous EDF system, $U\le1$, $O_{\max}=3$, periods $4$ and $6$. Length of the feasibility interval of Corollary 63?`, answer: 27, explain: R`$P=12$: $O_{\max}+2P=3+24=27$.` },
      { id: 'q4-12', type: 'mcq', q: R`A synchronous constrained-deadline system is not FTP-feasible but has $U<1$. Then:`, options: ['it may still be EDF-feasible; simulate EDF on [0, L)', 'it is infeasible', 'Audsley will find an order', 'RM will schedule it'], answer: 0, explain: 'System 111 is exactly this case and EDF schedules it.' },
      { id: 'q4-13', type: 'schedule', q: R`Fill in the EDF schedule of System 56 on $[0,14)$: $\tau_1=(C{=}2,D{=}T{=}4)$, $\tau_2=(C{=}3,D{=}T{=}7)$. Ties go to $\tau_1$.`, tasks: [{ O: 0, C: 2, D: 4, T: 4 }, { O: 0, C: 3, D: 7, T: 7 }], policy: 'EDF', horizon: 14, explain: R`$\tau_1,\tau_1,\tau_2,\tau_2,\tau_2,\tau_1,\tau_1,\tau_2,\tau_1,\tau_1,\tau_2,\tau_2,\tau_1,\tau_1$. At $t=4$, $J_{1,2}$ ($d=8$) loses to $J_{2,1}$ ($d=7$).` },
      { id: 'q4-14', type: 'tf', q: R`If $U(\tau)>1$, there is no need to compute a feasibility interval: the system is infeasible.`, answer: true, explain: 'Lemma 14: U ≤ 1 is necessary for any scheduler.' },
    ],

    cards: [
      { id: 'k4-1', front: 'FJP vs FTP', back: 'FTP: one fixed priority per task. FJP: one fixed priority per job (e.g. EDF by absolute deadline).' },
      { id: 'k4-2', front: 'Definition 51: feasible job set', back: 'Some schedule (any) meets all deadlines of the job set.' },
      { id: 'k4-3', front: 'Theorem 52 (EDF optimality)', back: R`If a job set is feasible, EDF schedules it. Proof: induction on slots, swap the EDF job $j_2$ forward with the current job $j_1$; $t'\lt d_2\le d_1$.` },
      { id: 'k4-4', front: 'Theorem 53 / Corollary 54', back: R`Implicit deadlines: feasible ⇔ EDF-feasible ⇔ $U(\tau)\le1$. Proof via processor sharing.` },
      { id: 'k4-5', front: 'Theorem 55', back: 'Synchronous arbitrary-deadline EDF-feasible ⇒ every asynchronous and sporadic version is EDF-feasible.' },
      { id: 'k4-6', front: 'Theorems 57–58', back: 'EDF, synchronous: no idle unit (constrained) / no idle point except 0 (arbitrary) before the first deadline miss.' },
      { id: 'k4-7', front: 'Corollary 59', back: R`EDF, synchronous arbitrary: $[0,L)$, $L=\sum_i\lceil L/T_i\rceil C_i$ (smallest positive), same value as $\lambda_n$.` },
      { id: 'k4-8', front: 'Definition 60: configuration', back: R`Per task $(\gamma_i,\alpha_i,\beta_i)$: time since last release, number of active jobs, CPU time of the oldest active job.` },
      { id: 'k4-9', front: 'Theorem 61', back: R`EDF, async arbitrary: feasible iff no miss in $[0,O_{\max}+2P)$ and $C_S(O_{\max}+P)=C_S(O_{\max}+2P)$.` },
      { id: 'k4-10', front: 'Corollary 63', back: R`If $U\le1$: $[0,O_{\max}+2P)$ is an EDF feasibility interval for async arbitrary-deadline systems.` },
    ],
  };
})();
