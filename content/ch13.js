/* Chapter 13 — Semaphores (syllabus pp. 91–96). */
(function () {
  const R = String.raw;

  RT.chapters[13] = {
    id: 13,
    title: 'Semaphores',
    pages: [91, 96],
    minutes: 70,
    goals: [
      'define a semaphore $S=(V,L)$ and the operations wait and signal, with their effect on process states',
      'solve the critical section problem with a semaphore, and explain why N processes can starve unless L is a FIFO queue',
      'use semaphores for synchronisation: merge sort and the producer–consumer problem with infinite and finite buffers',
      'prove properties with semaphore invariants',
    ],
    prereq: 'Chapters 10–12.',

    sections: [
      {
        id: '13.1', title: 'Process states', page: 91,
        blocks: [
          { p: R`The algorithms of Chapters 11–12 use <b>busy waiting</b>: a process at an await keeps testing its condition, wasting processor time. Operating systems offer a better mechanism: a process can be <b>blocked</b>, i.e. removed from the processor until another process wakes it up. This requires looking at the states of a process (Fig 13.1).` },
          { widget: { name: 'process-states', title: 'Fig 13.1: states of a process' } },
          { check: { id: 'c13-1', type: 'mcq', q: 'A blocked process becomes ready again when…', options: ['another process executes signal on the semaphore it waits for', 'the scheduler preempts the running process', 'its condition becomes true', 'its time quantum expires'], answer: 0, explain: 'Only a signal can remove it from the semaphore’s set L.' } },
        ],
      },
      {
        id: '13.2', title: 'Definition of a semaphore', page: 92,
        blocks: [
          { def: { label: 'Semaphore', page: 92, body: R`A semaphore $S$ is a pair $S=(V,L)$ where $V\ge0$ is an integer and $L$ a set of processes. It is initialised to $(k,\emptyset)$ for some $k\ge0$. Two <b>atomic</b> operations are defined, for a process $p$:<br><b>wait(S)</b>: if $S.V>0$ then $S.V\leftarrow S.V-1$; else add $p$ to $S.L$ and $p$ becomes <i>blocked</i>.<br><b>signal(S)</b>: if $S.L=\emptyset$ then $S.V\leftarrow S.V+1$; else remove an arbitrary process $q$ from $S.L$ and make it <i>ready</i> ($q$ continues after its wait).` } },
          { p: R`Dijkstra named them P (Dutch <i>proberen</i>, to test) and V (<i>verhogen</i>, to increase). A <b>binary semaphore</b> only takes the values $V\in\{0,1\}$; a general (counting) semaphore any $V\ge0$.` },
          { key: { label: 'Semaphore invariants', page: 92, body: R`Let #wait(S) be the number of completed wait operations (a process woken by a signal has completed its wait) and #signal(S) the number of signal operations. Then at every state $$S.V\ge0,\qquad S.V=k+\#\text{signal}(S)-\#\text{wait}(S).$$ Proof by induction on the steps: wait with $V>0$ decrements $V$ and adds a completed wait; a blocking wait changes nothing yet; signal either increments $V$ or completes a pending wait.` } },
          { think: { q: R`What is the difference between “await V > 0; V ← V − 1” written as two statements, and wait(S)?`, a: R`<p>Two things. First, atomicity: with two statements, two processes can both pass the test with $V=1$ and both decrement (the lost-update problem of §10.4). Second, wait blocks the process instead of busy-waiting, so it does not consume processor time.</p>` } },
          { check: { id: 'c13-2', type: 'mcq', q: 'S = (0, {p}). Process q executes signal(S). The result is…', options: ['S = (0, ∅) and p is ready', 'S = (1, {p})', 'S = (1, ∅)', 'q is blocked'], answer: 0, explain: 'L is not empty, so a process is woken and V stays 0.' } },
        ],
      },
      {
        id: '13.3', title: 'The critical section problem with semaphores', page: 92,
        blocks: [
          { p: R`With one semaphore S initialised to (1, ∅), the solution is immediate (Fig 13.2):` },
          { html: R`<pre class="mono" style="margin:6px 0">binary semaphore S ← (1, ∅)
p1: non-critical section          q1: non-critical section
p2: wait(S)                       q2: wait(S)
p3: critical section              q3: critical section
p4: signal(S)                     q4: signal(S)</pre>` },
          { widget: { name: 'interleave', title: 'Fig 13.2–13.3: two processes and a semaphore', opts: { protocol: 'sem2' }, caption: R`Let p enter, then let q execute wait(S): q becomes blocked. When p signals, q is woken directly into its CS. Analyse: mutual exclusion, no deadlock, no starvation.` } },
          { proof: { label: 'Mutual exclusion from the invariant', steps: [
            R`Let #CS be the number of processes in their CS. A process is in its CS after completing a wait and before its signal, so #CS = #wait(S) − #signal(S).`,
            R`With the invariant $S.V=1+\#\text{signal}(S)-\#\text{wait}(S)$: $\#CS+S.V=1$.`,
            R`Since $S.V\ge0$, $\#CS\le1$. $\square$ (And no deadlock: if both are blocked, $\#CS=0$, so $S.V=1$, but a process only blocks when $S.V=0$: contradiction.)`,
          ] } },
          { p: R`<b>N processes.</b> The same code works for any number of processes (Fig 13.4): mutual exclusion and freedom from deadlock still hold. But starvation is now possible: when L is a <b>set</b>, signal may always wake another process, and one blocked process may never be chosen.` },
          { widget: { name: 'interleave', title: 'Fig 13.4: N = 3 processes, set vs FIFO queue', opts: { choices: [['semN', 'L is a set', { N: 3 }], ['semN', 'L is a FIFO queue', { N: 3, fifo: true }]] }, caption: R`With a set, the analysis finds a scenario where P1 stays blocked forever while P2 and P3 keep entering. With a FIFO queue (strong semaphore), the oldest blocked process is always woken first: no starvation.` } },
          { check: { id: 'c13-3', type: 'tf', q: 'With a semaphore whose blocked processes form a set, the N-process critical section solution is free from starvation.', answer: false, explain: 'Signal may keep waking other processes. A FIFO queue fixes it.' } },
        ],
      },
      {
        id: '13.4', title: 'Synchronisation: merge sort', page: 94,
        blocks: [
          { p: R`Semaphores also impose an <b>order</b> between processes. In a parallel merge sort, two processes sort the two halves of an array and a third merges them. The merge must not start before both sorts are done. Two semaphores initialised to <b>0</b> do it (Fig 13.5):` },
          { html: R`<pre class="mono" style="margin:6px 0">semaphore S1 ← (0, ∅), S2 ← (0, ∅)
sort1:                    sort2:                    merge:
p1: sort 1st half         q1: sort 2nd half         r1: wait(S1)
p2: signal(S1)            q2: signal(S2)            r2: wait(S2)
                                                    r3: merge the halves</pre>` },
          { widget: { name: 'interleave', title: 'Merge sort: with and without semaphores', opts: { choices: [['mergesort', 'with S1, S2'], ['mergesort-nosem', 'without semaphores']], diagram: true }, caption: R`Try to make the merge run first. With the semaphores, merge blocks at r1 or r2 until the corresponding sort has signalled. Without them, the analysis finds the bad order at once.` } },
          { check: { id: 'c13-4', type: 'mcq', q: 'Why are S1 and S2 initialised to 0 and not 1?', options: ['so that the first wait blocks until the corresponding signal', 'so that both sorts can run in parallel', 'to avoid deadlock', 'it makes no difference'], answer: 0, explain: 'A semaphore initialised to 0 counts events that have happened: “sort 1 done”.' } },
        ],
      },
      {
        id: '13.5', title: 'The producer–consumer problem', page: 94,
        blocks: [
          { p: R`A producer creates data and appends them to a buffer; a consumer takes them out. The consumer must not take from an empty buffer, and with a finite buffer the producer must not append to a full one.` },
          { p: R`<b>Infinite buffer.</b> One semaphore notEmpty ← (0, ∅) counts the items available. The producer signals it after each append; the consumer waits on it before each take.` },
          { widget: { name: 'interleave', title: 'Producer–consumer, infinite buffer', opts: { protocol: 'prodcons-inf' }, caption: R`The consumer can never take from an empty buffer: notEmpty.V equals the number of items in the buffer, except briefly between an append and its signal.` } },
          { p: R`<b>Finite buffer of size N.</b> Add notFull ← (N, ∅), counting the free places. The producer waits on notFull before appending; the consumer signals notFull after taking.` },
          { html: R`<pre class="mono" style="margin:6px 0">semaphore notEmpty ← (0, ∅), notFull ← (N, ∅)
producer:                       consumer:
p1: d ← produce                 q1: wait(notEmpty)
p2: wait(notFull)               q2: d ← take(buffer)
p3: append(d, buffer)           q3: signal(notFull)
p4: signal(notEmpty)            q4: consume(d)</pre>` },
          { widget: { name: 'interleave', title: 'Finite buffer (N = 2): with and without notFull', opts: { choices: [['prodcons-fin', 'notEmpty + notFull', { N: 2 }], ['prodcons-nofull', 'notEmpty only', { N: 2 }]] }, caption: R`Without notFull the producer can append a third item to a buffer of size 2: the analysis finds the overflow. With notFull it blocks instead.` } },
          { key: { label: 'Invariant (split semaphore)', page: 95, body: R`At the beginning of each loop body, $\text{notEmpty}.V+\text{notFull}.V=N$, and notEmpty.V is the number of items in the buffer. The pair behaves like one semaphore split in two: each place of the buffer is counted either as “full” or as “empty”.` } },
          { check: { id: 'c13-5', type: 'num', q: 'Finite buffer with N = 5. At the start of both loops, notEmpty.V = 2. What is notFull.V?', answer: 3, explain: 'notEmpty.V + notFull.V = N = 5.' } },
        ],
      },
    ],

    worked: [
      {
        title: 'Starvation with a semaphore set (N = 3)', page: 93,
        problem: R`Three processes use the code of Fig 13.4 with S = (1, ∅), and S.L is a set. Give a scenario in which P1 never enters its critical section although it keeps trying.`,
        steps: [
          R`P2 executes wait(S): S = (0, ∅), P2 enters its CS.`,
          R`P1 executes wait(S): it is blocked, S = (0, {P1}). P3 executes wait(S): blocked, S = (0, {P1, P3}).`,
          R`P2 signals: the set is not empty and the semaphore may wake any process; it wakes P3, which enters. S = (0, {P1}). P2 executes its non-critical section and wait(S) again: S = (0, {P1, P2}).`,
          R`P3 signals and wakes P2; P3 returns and blocks; P2 signals and wakes P3; … P1 is never chosen. Each step respects the definition, so P1 starves. With a FIFO queue, P1 would be woken at the first signal after it blocked.`,
        ],
      },
      {
        title: 'Merge sort: the merge cannot start early', page: 94,
        problem: R`Prove that in Fig 13.5 the merge (r3) never starts before both halves are sorted.`,
        steps: [
          R`S1 starts at (0, ∅) and only sort1 signals it, once, after sorting the first half (p2). By the invariant, S1.V = #signal(S1) − #wait(S1).`,
          R`merge passes r1 only by completing wait(S1), which needs #wait(S1) ≤ #signal(S1), so #signal(S1) ≥ 1: sort1 has executed p2, hence p1.`,
          R`The same reasoning on S2 for r2. So when merge reaches r3, both sorts are done. The order of the two signals does not matter.`,
        ],
      },
      {
        title: 'Producer–consumer invariant', page: 95,
        problem: R`For the finite buffer, show that the producer never appends to a full buffer and the consumer never takes from an empty one.`,
        steps: [
          R`Let #app, #take be the numbers of appends and takes done; the buffer holds #app − #take items.`,
          R`The producer appends only after a completed wait(notFull), and each take is followed by a signal(notFull). With the invariant of notFull: #app ≤ #wait(notFull) = N + #signal(notFull) − notFull.V ≤ N + #take. So #app − #take ≤ N: the buffer never overflows.`,
          R`Symmetrically, #take ≤ #wait(notEmpty) = #signal(notEmpty) − notEmpty.V ≤ #app: the buffer is never empty when taken from.`,
          R`At the start of both loops (no operation half done), #signal(notEmpty) = #app and #signal(notFull) = #take, so notEmpty.V = #app − #take and notFull.V = N − (#app − #take): their sum is N.`,
        ],
      },
    ],

    quiz: [
      { id: 'q13-1', type: 'mcq', q: 'S = (2, ∅). A process executes wait(S). Result?', options: ['S = (1, ∅), the process continues', 'S = (2, {p}), p blocked', 'S = (3, ∅)', 'S = (1, {p})'], answer: 0, explain: 'V > 0, so V is decremented.' },
      { id: 'q13-2', type: 'mcq', q: 'S = (0, ∅). A process executes signal(S). Result?', options: ['S = (1, ∅)', 'S = (0, ∅)', 'the process is blocked', 'error'], answer: 0, explain: 'L is empty, so V is incremented.' },
      { id: 'q13-3', type: 'tf', q: 'wait and signal are atomic operations.', answer: true, explain: 'Otherwise the semaphore would suffer from the problems it is meant to solve.' },
      { id: 'q13-4', type: 'mcq', q: 'P and V come from the Dutch words…', options: ['proberen (test) and verhogen (increase)', 'pauze and verder', 'passeren and vrijgeven', 'plaats and vrij'], answer: 0, explain: 'Dijkstra’s original names.' },
      { id: 'q13-5', type: 'num', q: R`A semaphore starts at $k=3$. So far 7 signals and 9 completed waits happened. What is $S.V$?`, answer: 1, explain: R`$3+7-9=1$.` },
      { id: 'q13-6', type: 'tf', q: 'The semaphore solution of the critical section problem for 2 processes is free from starvation.', answer: true, explain: 'With 2 processes the woken process is always the one that waits.' },
      { id: 'q13-7', type: 'mcq', q: 'How does one avoid starvation with N processes and one semaphore?', options: ['make S.L a FIFO queue', 'initialise S to (N, ∅)', 'use two semaphores', 'it is impossible'], answer: 0, explain: 'A strong (fair) semaphore wakes the oldest blocked process.' },
      { id: 'q13-8', type: 'mcq', q: 'In the finite buffer solution, what is notFull initialised to?', options: ['(N, ∅)', '(0, ∅)', '(1, ∅)', '(N − 1, ∅)'], answer: 0, explain: 'All N places are free at the start.' },
      { id: 'q13-9', type: 'mcq', q: 'In the merge sort example, the merge process executes…', options: ['wait(S1); wait(S2); merge', 'signal(S1); signal(S2); merge', 'merge; signal(S1)', 'wait(S1); merge; wait(S2)'], answer: 0, explain: 'It waits for both completion events.' },
      { id: 'q13-10', type: 'tf', q: 'A semaphore initialised to 0 can be used to make a process wait for an event signalled by another process.', answer: true, explain: 'As in the merge sort and the notEmpty semaphore.' },
    ],

    cards: [
      { id: 'k13-1', front: 'Semaphore S = (V, L)', back: 'V ≥ 0 integer, L set of blocked processes; initialised to (k, ∅).' },
      { id: 'k13-2', front: 'wait(S)', back: 'If S.V > 0 then S.V−− else add p to S.L and block p. Atomic.' },
      { id: 'k13-3', front: 'signal(S)', back: 'If S.L = ∅ then S.V++ else remove some q from S.L and make it ready. Atomic.' },
      { id: 'k13-4', front: 'Semaphore invariants', back: 'S.V ≥ 0 and S.V = k + #signal(S) − #wait(S).' },
      { id: 'k13-5', front: 'Critical section with a semaphore', back: 'S ← (1, ∅); wait(S); CS; signal(S). #CS + S.V = 1 ⇒ mutual exclusion.' },
      { id: 'k13-6', front: 'N processes and one semaphore: starvation?', back: 'Possible if L is a set; prevented if L is a FIFO queue.' },
      { id: 'k13-7', front: 'Merge sort synchronisation', back: 'S1, S2 ← (0, ∅); sorts signal; merge does wait(S1); wait(S2); merge.' },
      { id: 'k13-8', front: 'Producer–consumer, finite buffer', back: 'notEmpty ← (0, ∅), notFull ← (N, ∅). Producer: wait(notFull); append; signal(notEmpty). Consumer: wait(notEmpty); take; signal(notFull).' },
      { id: 'k13-9', front: 'Split semaphore invariant', back: 'notEmpty.V + notFull.V = N at the start of the loops.' },
    ],
  };
})();
