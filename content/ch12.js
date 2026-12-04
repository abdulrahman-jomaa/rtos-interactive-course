/* Chapter 12 — Critical sections with N processes: the Bakery algorithm (syllabus pp. 89–90) + Chapter 18 ex. 44 (p. 126). */
(function () {
  const R = String.raw;

  RT.chapters[12] = {
    id: 12,
    title: 'Critical sections with N processes',
    pages: [89, 90],
    minutes: 50,
    goals: [
      'run the Bakery algorithm for 2 and for N processes and explain the role of the ticket numbers',
      'explain why ties are broken with the process index (the order ≪)',
      'explain why a non-atomic computation of the maximum needs the choosing[] array',
      'prove mutual exclusion and freedom from deadlock and starvation for the 2-process Bakery algorithm (Exercise 44)',
    ],
    prereq: 'Chapter 11 (requirements, the attempts, Dekker).',

    sections: [
      {
        id: '12.1', title: 'Bakery algorithm for 2 processes', page: 89,
        blocks: [
          { p: R`Dekker’s algorithm does not generalise easily to more processes. Lamport’s <b>Bakery algorithm</b> borrows the idea of numbered tickets at a bakery: a process that wants to enter takes a ticket larger than all current tickets and waits until its ticket is the smallest. A ticket equal to 0 means “not interested”.` },
          { html: R`<pre class="mono" style="margin:6px 0">integer np ← 0, nq ← 0
p1: non-critical section          q1: non-critical section
p2: np ← nq + 1                   q2: nq ← np + 1
p3: await nq = 0 or np ≤ nq       q3: await np = 0 or nq &lt; np
p4: critical section              q4: critical section
p5: np ← 0                        q5: nq ← 0</pre>` },
          { p: R`The asymmetry ($\le$ for p, $\lt$ for q) breaks ties: if both hold the same ticket, p goes first. Note that p2 reads nq and writes np in <b>one</b> atomic statement.` },
          { widget: { name: 'interleave', title: 'Bakery algorithm, 2 processes', opts: { protocol: 'bakery2' }, caption: R`The tickets can grow without bound (try: let the processes overtake each other repeatedly), so the state diagram is infinite. The analysis explores it with tickets up to 4: no violation, no deadlock, no starvation.` } },
          { check: { id: 'c12-1', type: 'mcq', q: 'In the 2-process Bakery algorithm, both processes hold the same ticket value and wait. Who enters?', options: ['p, because its condition uses ≤', 'q, because its condition uses <', 'nobody: deadlock', 'both'], answer: 0, explain: 'np ≤ nq is true, nq < np is false.' } },
        ],
      },
      {
        id: '12.2', title: 'Bakery algorithm for N processes', page: 89,
        blocks: [
          { p: R`With $N$ processes, each process $i$ has a ticket number[i] (0 = not interested).` },
          { html: R`<pre class="mono" style="margin:6px 0;white-space:pre-wrap">integer array[1..N] number ← [0, …, 0]
p1: non-critical section
p2: number[i] ← 1 + max(number)
p3: for all other processes j
p4:     await number[j] = 0 or number[i] ≪ number[j]
p5: critical section
p6: number[i] ← 0</pre>` },
          { def: { label: 'The order ≪', page: 89, body: R`$\text{number}[i]\ll\text{number}[j]$ means: $\text{number}[i]\lt\text{number}[j]$, or $\text{number}[i]=\text{number}[j]$ and $i\lt j$. Pairs (ticket, index) are compared lexicographically, so two different processes are never “equal”.` } },
          { think: { q: R`Can two processes get the same ticket number?`, a: R`<p>Yes. If max(number) is not atomic (§12.3), two processes can compute it at the same time, see the same maximum, and take the same ticket. Even with an atomic max, this is why the algorithm breaks ties with the process index: among equal tickets, the smaller index goes first, so the order ≪ is total.</p>` } },
          { widget: { name: 'interleave', title: 'Bakery algorithm, 3 processes (atomic max)', opts: { protocol: 'bakeryN', popts: { N: 3 } }, caption: R`The “for all” loop checks the other processes one at a time (local variable j). Analyse it: about a thousand states with tickets up to 3, all correct.` } },
          { check: { id: 'c12-2', type: 'tf', q: R`$(2, i{=}3) \ll (2, j{=}1)$.`, answer: false, explain: 'Equal tickets: the smaller index wins, so process 1 goes before process 3.' } },
        ],
      },
      {
        id: '12.3', title: 'Without an atomic max: the choosing array', page: 90,
        blocks: [
          { p: R`Computing max(number) atomically is unrealistic for large $N$: in practice a process reads number[1], number[2], … one at a time. This opens a dangerous gap. Process $i$ may be “still choosing” its ticket (number[i] still 0) when another process $j$ checks it, sees 0, and enters. Then $i$ finishes with a ticket equal to $j$’s and, with a smaller index, enters too.` },
          { p: R`Lamport’s fix: a boolean choosing[i] is true while process $i$ computes its ticket, and every process waits until choosing[j] is false before comparing tickets with $j$.` },
          { html: R`<pre class="mono" style="margin:6px 0;white-space:pre-wrap">boolean array choosing ← [false, …]; integer array number ← [0, …]
p1: non-critical section
p2: choosing[i] ← true
p3: number[i] ← 1 + max(number)        (one read per step)
p4: choosing[i] ← false
p5: for all other processes j
p6:     await choosing[j] = false
p7:     await number[j] = 0 or number[i] ≪ number[j]
p8: critical section
p9: number[i] ← 0</pre>` },
          { widget: { name: 'interleave', title: 'Non-atomic max: without vs with choosing[]', opts: { choices: [['bakery-nochoosing', 'without choosing[]', { N: 2 }], ['bakery-choosing', 'with choosing[]', { N: 2 }]] }, caption: R`Analyse the version without choosing[]: the analysis finds a scenario where both processes are in their CS. Replay it and watch P1 read number[2] = 0, then P2 take ticket 1 and enter, then P1 take ticket 1 too and enter (index 1 beats index 2). With choosing[], P2 must wait until P1 has finished choosing.` } },
          { key: { label: 'Lamport’s remark', page: 90, body: R`The Bakery algorithm does not even need atomic reads and writes of number[i]: Lamport showed that a read overlapping a write may return any value, and the algorithm stays correct. Its practical weakness is that ticket numbers are unbounded.` } },
          { check: { id: 'c12-3', type: 'mcq', q: 'What is choosing[] for?', options: ['to prevent a process from comparing tickets with a process that is still computing its ticket', 'to make max(number) atomic', 'to bound the ticket numbers', 'to break ties between equal tickets'], answer: 0, explain: 'Ties are broken by the index; choosing[] closes the gap during the computation of the ticket.' } },
        ],
      },
    ],

    worked: [
      {
        title: 'Exercise 44: the 2-process Bakery algorithm', page: 126,
        problem: R`Build the state diagram of the 2-process Bakery algorithm and show (a) mutual exclusion, (b) no deadlock, (c) no livelock, (d) no starvation.`,
        steps: [
          R`<b>Diagram.</b> States are (pc<sub>p</sub>, pc<sub>q</sub>, np, nq). The diagram is infinite because the tickets can grow: e.g. q in its CS with nq = k lets p take k + 1; then q leaves, comes back with k + 2, and so on. So we reason on invariants instead of listing every state (the explorer checks the part with tickets ≤ 4: 70 states).`,
          R`<b>Invariant.</b> np = 0 exactly when p is at p1 or p2; np > 0 at p3, p4, p5. Same for q.`,
          R`<b>(a) Mutual exclusion.</b> Suppose p is in its CS (p4). It passed p3 either with nq = 0 or with np ≤ nq. If nq = 0, q is at q1 or q2; when q executes q2 it takes nq = np + 1 > np, so q’s test “np = 0 or nq < np” is false while p stays in its CS (np does not change there). If np ≤ nq with nq > 0, q’s test “nq < np” is false for the same reason. So q cannot be at q4 at the same time. Symmetric for q (with strict <, which is exactly what keeps equal tickets from both passing).`,
          R`<b>(b) No deadlock.</b> If both wait (p3, q3), then np > 0 and nq > 0, and exactly one of np ≤ nq or nq < np is true: that process passes.`,
          R`<b>(d) No starvation.</b> Let p wait at p3. If q is in its CS it leaves in finite time and sets nq ← 0, making p’s condition true. If q comes back it executes q2: nq ← np + 1 > np. Then p’s condition np ≤ nq is true and stays true, while q’s condition nq < np is false. So p enters before q can enter again: p waits for at most one CS of q.`,
          R`<b>(c) No livelock.</b> A waiting process does nothing but test its await: there is no cycle of state changes without anyone entering. With (b) and (d), every trying process enters.`,
        ],
      },
      {
        title: 'Why choosing[] is needed (scenario)', page: 90,
        problem: R`Two processes run the Bakery algorithm with a non-atomic max and no choosing[] array. Give a scenario that violates mutual exclusion.`,
        steps: [
          R`P1 starts computing its ticket: it reads number[1] = 0 and number[2] = 0, so its maximum is 0, but it has not yet written number[1].`,
          R`P2 computes its ticket completely: number[2] = 1. It checks P1: number[1] = 0, so P2 enters its critical section.`,
          R`P1 writes number[1] = 1 + 0 = 1. It checks P2: number[2] = 1 = number[1], and index 1 < 2, so (1, 1) ≪ (1, 2): P1 enters too. Both are in the CS.`,
          R`With choosing[], P2 would have waited at “await choosing[1] = false” until P1 had written its ticket, and then seen (1, 1) ≪ (1, 2) and waited for P1.`,
        ],
      },
    ],

    quiz: [
      { id: 'q12-1', type: 'mcq', q: 'In the Bakery algorithm, a ticket number equal to 0 means…', options: ['the process does not want to enter', 'the process has the highest priority', 'the process is in its CS', 'the process is choosing'], answer: 0, explain: 'It is reset to 0 in the post-protocol.' },
      { id: 'q12-2', type: 'tf', q: 'The ticket numbers of the Bakery algorithm are bounded.', answer: false, explain: 'They can grow without bound if processes keep overtaking each other.' },
      { id: 'q12-3', type: 'mcq', q: R`Which comparison is true?`, options: [R`$(3,2)\ll(3,4)$`, R`$(3,4)\ll(3,2)$`, R`$(5,1)\ll(4,2)$`, R`$(2,2)\ll(2,2)$`], answer: 0, explain: 'Equal tickets: smaller index first.' },
      { id: 'q12-4', type: 'tf', q: 'Two processes can hold the same ticket number in the N-process Bakery algorithm.', answer: true, explain: 'That is why ties are broken by process index.' },
      { id: 'q12-5', type: 'mcq', q: 'In the 2-process version, why does p use ≤ and q use <?', options: ['to break ties when np = nq', 'because p has a higher priority in general', 'to bound the tickets', 'to avoid starvation of q'], answer: 0, explain: 'Without the asymmetry, equal tickets would let both in (with ≤ twice) or deadlock them (with < twice).' },
      { id: 'q12-6', type: 'mcq', q: 'Without choosing[] and with a non-atomic max, what can go wrong?', options: ['mutual exclusion can be violated', 'deadlock', 'only starvation', 'nothing'], answer: 0, explain: 'A process still computing its ticket looks uninterested (number = 0).' },
      { id: 'q12-7', type: 'tf', q: 'In the 2-process Bakery algorithm, a waiting process can be overtaken at most once by the other process.', answer: true, explain: 'When the other comes back, it takes a larger ticket.' },
      { id: 'q12-8', type: 'mcq', q: 'In the N-process algorithm, process i enters its CS when…', options: ['for every other j: number[j] = 0 or number[i] ≪ number[j]', 'its ticket is 1', 'all other tickets are 0', 'it has the largest ticket'], answer: 0, explain: 'Smallest (ticket, index) among the interested processes.' },
    ],

    cards: [
      { id: 'k12-1', front: 'Bakery, 2 processes (code)', back: 'np ← nq + 1; await nq = 0 or np ≤ nq; CS; np ← 0. q: nq ← np + 1; await np = 0 or nq < np.' },
      { id: 'k12-2', front: 'Bakery, N processes (code)', back: 'number[i] ← 1 + max(number); for all other j: await number[j] = 0 or number[i] ≪ number[j]; CS; number[i] ← 0.' },
      { id: 'k12-3', front: 'The order ≪', back: 'Smaller ticket, or equal ticket and smaller process index.' },
      { id: 'k12-4', front: 'Purpose of choosing[]', back: 'With a non-atomic max: wait until j has finished choosing before comparing tickets with j.' },
      { id: 'k12-5', front: 'Weakness of the Bakery algorithm', back: 'Ticket numbers are unbounded.' },
      { id: 'k12-6', front: 'Bakery 2: why no starvation', back: 'A waiting p is overtaken at most once: q returning takes nq = np + 1 > np, so then p passes and q waits.' },
    ],
  };
})();
