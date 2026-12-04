/* Chapter 10 — Introduction to concurrency (syllabus pp. 79–82). */
(function () {
  const R = String.raw;

  RT.chapters[10] = {
    id: 10,
    title: 'Introduction to concurrency',
    pages: [79, 82],
    minutes: 45,
    goals: [
      'define processes and concurrent programs, and explain execution as an interleaving of atomic statements',
      'build the state diagram of a small concurrent program and read scenarios as paths in it',
      'explain why the choice of atomic statements matters, with the lost-update example',
    ],
    prereq: 'None beyond basic programming. Part V follows Ben-Ari, <i>Principles of Concurrent and Distributed Programming</i> (bibliography [9]).',

    sections: [
      {
        id: '10.1', title: 'Processes and concurrent programs', page: 79,
        blocks: [
          { p: R`Real-time tasks are rarely independent: they share data (sensor values, buffers, a common bus) and must coordinate. Part V studies how to write such programs <b>correctly</b>, whatever the order in which the scheduler happens to run them.` },
          { def: { label: 'Definition 101 (Process)', page: 79, body: R`A <b>process</b> is a sequential program in execution: a sequence of statements executed one after the other, with its own control pointer (the next statement to execute).` } },
          { def: { label: 'Definition 102 (Concurrent program)', page: 79, body: R`A <b>concurrent program</b> is a finite set of processes. Its execution is obtained by <b>interleaving</b> the statements of its processes: for two processes executing $A$ and $B$, the possible executions are $AB$ and $BA$.` } },
          { p: R`Concurrency does not require several processors. On one processor the processes take turns (preemption); on several they may truly overlap. The abstraction of interleaving covers both, as long as each statement is atomic (§10.4): a true overlap of two atomic statements gives the same result as one of the two orders.` },
          { key: { label: 'The central difficulty', page: 79, body: R`A concurrent program must be correct for <b>every</b> possible interleaving. Testing a few runs is not enough: the bad interleaving may be rare. This is why we reason with state diagrams and explore them exhaustively.` } },
          { check: { id: 'c10-1', type: 'num', q: 'Process p executes 2 statements and process q executes 2 statements, each once. How many different interleavings exist?', answer: 6, explain: R`Choose the 2 positions of p’s statements among 4: $\binom{4}{2}=6$. In general $\binom{m+n}{m}$ for $m$ and $n$ statements.` } },
        ],
      },
      {
        id: '10.2', title: 'States and state diagrams', page: 80,
        blocks: [
          { p: R`The <b>state</b> of a (concurrent) program is the tuple made of the control pointer of each process and the values of all variables. A statement executed in a state leads to a new state. The <b>state diagram</b> has one node per reachable state and one arrow per possible transition, starting from the initial state.` },
          { p: R`For a sequential program (Algorithm 5 of the syllabus) the diagram is a single path. For a concurrent program, a state has one outgoing arrow per process that can execute its next statement, so the diagram branches.` },
          { p: R`<b>The trivial concurrent program (Fig 10.2).</b> Process p executes n ← k1 with k1 = 1; process q executes n ← k2 with k2 = 2; n is shared and starts at 0. Explore it: choose the order yourself, then analyse and show the state diagram (Fig 10.3).` },
          { widget: { name: 'interleave', title: 'Fig 10.2–10.3: the trivial concurrent program', opts: { protocol: 'trivial', diagram: true }, caption: R`Two final states are reachable: $n=2$ (p then q) and $n=1$ (q then p). The result depends on the interleaving.` } },
          { check: { id: 'c10-2', type: 'mcq', q: 'In a state diagram, what does a state contain?', options: ['the control pointer of every process and the value of every variable', 'only the values of the shared variables', 'the list of statements already executed', 'the identity of the running process'], answer: 0, explain: 'Two executions that reach the same pointers and values are in the same state, whatever their history.' } },
        ],
      },
      {
        id: '10.3', title: 'Scenarios and interleavings', page: 81,
        blocks: [
          { def: { label: 'Definition 103 (Scenario)', page: 81, body: R`A <b>scenario</b> is a directed path through the state diagram starting at the initial state. It is usually written as a table: one line per step, with the process, the statement executed and the resulting state (Table 10.1).` } },
          { def: { label: 'Definition 104 (Interleaving)', page: 81, body: R`An <b>interleaving</b> is the sequence of statements of a scenario: an arbitrary merge of the statement sequences of the processes, preserving the order inside each process.` } },
          { p: R`Every scenario corresponds to a possible execution; conversely a property “holds” only if it holds in <b>all</b> scenarios. To show that a property fails, one bad scenario is enough. In the explorer, the table under the code is exactly such a scenario.` },
          { think: { q: R`Why does the model allow <i>arbitrary</i> interleavings instead of assuming, for instance, that processes alternate?`, a: R`<p>Because we make no assumption about the relative speeds of the processes (requirement 6 of Chapter 11): the scheduler, interrupts, cache misses or other processors may delay any process at any time. A program that is only correct for some interleavings is incorrect.</p>` } },
          { check: { id: 'c10-3', type: 'tf', q: 'To prove that a concurrent program is correct, it suffices to find one scenario in which it works.', answer: false, explain: 'Correctness must hold for every scenario; one scenario suffices to show it is incorrect.' } },
        ],
      },
      {
        id: '10.4', title: 'Atomic statements', page: 81,
        blocks: [
          { def: { label: 'Definition 105 (Atomic statement)', page: 81, body: R`A statement is <b>atomic</b> if it executes completely without the possibility of interleaving with statements of other processes: it is indivisible. In the syllabus, assignments and the evaluation of conditions are atomic.` } },
          { p: R`We also assume <b>sequential consistency</b>: every process sees the memory operations of the others in one common order consistent with the program order. (Real processors may reorder memory operations; then memory barriers are needed. That is beyond this course.)` },
          { p: R`The choice of the atomic statements changes the result. Consider two processes that both execute n ← n + 1 with n = 0. If the statement is atomic, n always ends at 2. On a real machine it is a load into a register followed by a store: temp ← n; n ← temp + 1.` },
          { widget: { name: 'interleave', title: 'The lost update', opts: { choices: [['incr-atomic', 'atomic n ← n + 1'], ['incr-split', 'load / store']], diagram: true }, caption: R`With load/store, the scenario p1, q1, p2, q2 makes both processes read 0 and write 1: one increment is lost. Analyse both versions and compare the possible final states.` } },
          { key: { label: 'Consequence', page: 81, body: R`Every correctness argument depends on what is assumed atomic. Any shared variable updated with more than one atomic step needs protection: this is the <b>critical section problem</b> of the next chapters.` } },
          { check: { id: 'c10-4', type: 'multi', q: 'With temp ← n; n ← temp + 1 in two processes (n = 0 initially), which final values of n are possible?', options: ['0', '1', '2', '3'], answer: [1, 2], explain: 'n = 2 if one process finishes before the other loads; n = 1 if both load 0 before either stores.' } },
        ],
      },
    ],

    worked: [
      {
        title: 'Build a scenario table', page: 81,
        problem: R`For the load/store increment (p: p1 temp ← n, p2 n ← temp + 1; q: q1, q2 the same with its own temp), write the scenario p1, q1, p2, q2 as a table and give the final state.`,
        steps: [
          R`Initial state: (p1, q1, n = 0, temp<sub>p</sub> = 0, temp<sub>q</sub> = 0).`,
          R`p executes p1: temp<sub>p</sub> ← 0, state (p2, q1, n = 0). q executes q1: temp<sub>q</sub> ← 0, state (p2, q2, n = 0).`,
          R`p executes p2: n ← 1, state (end, q2, n = 1). q executes q2: n ← temp<sub>q</sub> + 1 = 1, state (end, end, n = 1).`,
          R`Final n = 1 although two increments were executed: the update of p is lost. Any scenario where both loads come before both stores gives the same result.`,
        ],
      },
      {
        title: 'Counting states', page: 80,
        problem: R`How many reachable states does the trivial program of Fig 10.2 have, and how many final states?`,
        steps: [
          R`Initial: (p1, q1, n = 0).`,
          R`After p: (end, q1, n = 1). After q: (p1, end, n = 2).`,
          R`From (end, q1, 1), q gives (end, end, 2); from (p1, end, 2), p gives (end, end, 1).`,
          R`5 states in total, 2 of them final, with different values of n. Compare with the explorer’s count.`,
        ],
      },
    ],

    quiz: [
      { id: 'q10-1', type: 'mcq', q: 'A concurrent program with processes executing A and B can execute as…', options: ['AB or BA', 'only AB', 'A and B at exactly the same time, with an undefined result', 'only in the order chosen by the programmer'], answer: 0, explain: 'Definition 102: executions are interleavings.' },
      { id: 'q10-2', type: 'num', q: 'p has 3 statements and q has 2, each executed once. How many interleavings?', answer: 10, explain: R`$\binom{5}{2}=10$.` },
      { id: 'q10-3', type: 'tf', q: 'A scenario is a path in the state diagram starting from the initial state.', answer: true, explain: 'Definition 103.' },
      { id: 'q10-4', type: 'tf', q: 'Concurrency requires a multiprocessor.', answer: false, explain: 'Interleaving on one processor (preemption) already creates concurrency.' },
      { id: 'q10-5', type: 'mcq', q: 'In the syllabus model, which of these are atomic?', options: ['an assignment and the evaluation of a condition', 'a whole loop', 'a procedure call with all its statements', 'nothing: everything can be interleaved'], answer: 0, explain: 'Definition 105 and the assumptions of §10.4.' },
      { id: 'q10-6', type: 'multi', q: R`For Fig 10.2 (p: n ← 1, q: n ← 2, n = 0 initially), which final values of n are possible?`, options: ['0', '1', '2', '3'], answer: [1, 2], explain: 'The last writer wins: 2 if q writes last, 1 if p writes last.' },
      { id: 'q10-7', type: 'mcq', q: 'Why must a correctness proof consider all interleavings?', options: ['because no assumption is made about the relative speeds of processes', 'because the processor executes statements randomly', 'because atomic statements may be interrupted', 'because the compiler reorders processes'], answer: 0, explain: 'Any interleaving can happen at run time.' },
      { id: 'q10-8', type: 'tf', q: 'If n ← n + 1 is executed by two processes as one atomic statement, the final value is always 2 (from 0).', answer: true, explain: 'Both orders give 2.' },
    ],

    cards: [
      { id: 'k10-1', front: 'Process (Def 101)', back: 'A sequential program in execution: statements executed one after the other, with its own control pointer.' },
      { id: 'k10-2', front: 'Concurrent program (Def 102)', back: 'A finite set of processes; its executions are the interleavings of their atomic statements (AB or BA).' },
      { id: 'k10-3', front: 'State of a concurrent program', back: 'Control pointer of each process + values of all variables.' },
      { id: 'k10-4', front: 'Scenario (Def 103)', back: 'A directed path in the state diagram from the initial state; written as a table of steps.' },
      { id: 'k10-5', front: 'Interleaving (Def 104)', back: 'Merge of the statement sequences of the processes that keeps the order inside each process.' },
      { id: 'k10-6', front: 'Atomic statement (Def 105)', back: 'Executes indivisibly. In the course: assignments and condition evaluations. Sequential consistency is assumed.' },
      { id: 'k10-7', front: 'Lost update', back: 'n ← n + 1 as load/store in two processes: both read 0, both write 1 → final 1 instead of 2.' },
    ],
  };
})();
