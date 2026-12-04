/* Chapter 11 — The critical section problem with 2 processes (syllabus pp. 83–88) + Chapter 18 ex. 35–43 (pp. 123–125). */
(function () {
  const R = String.raw;

  RT.chapters[11] = {
    id: 11,
    title: 'Critical sections with 2 processes',
    pages: [83, 88],
    minutes: 90,
    goals: [
      'state the requirements of a solution to the critical section problem',
      'find, for each of the four failed attempts, the requirement it violates and a scenario that shows it',
      'distinguish deadlock, livelock and starvation precisely',
      'explain how Dekker’s algorithm combines the ideas of the first and fourth attempts',
    ],
    prereq: 'Chapter 10: states, scenarios, atomic statements.',

    sections: [
      {
        id: '11.1', title: 'The critical section problem', page: 83,
        blocks: [
          { p: R`Each process repeatedly executes a <b>non-critical section</b> and a <b>critical section</b> (CS) that accesses shared resources. We must add a <b>pre-protocol</b> before and a <b>post-protocol</b> after the CS so that the processes cooperate correctly. The template is:` },
          { html: R`<pre class="mono" style="margin:6px 0">loop forever
  p1: non-critical section
  p2: pre-protocol
  p3: critical section
  p4: post-protocol</pre>` },
          { key: { label: 'Requirements of a correct solution', page: 83, body: R`<ol style="margin:4px 0 0 18px;padding:0"><li><b>Mutual exclusion</b>: statements of the critical sections of two (or more) processes are never interleaved.</li><li>A process may halt in its non-critical section; this must not interfere with the others. It may not halt in its CS or protocols.</li><li><b>No deadlock</b>: if some processes try to enter, one of them eventually succeeds.</li><li><b>No starvation</b>: every process that tries to enter eventually succeeds.</li><li>In the absence of contention, a process that wants to enter does so without delay.</li><li>No assumption on the relative speeds of the processes.</li><li>A process stays in its CS for a finite time only.</li><li><b>No livelock</b>: processes must not keep executing statements forever without anyone entering.</li></ol>` } },
          { def: { label: 'Deadlock, livelock, starvation', page: 83, body: R`<b>Deadlock</b>: a state in which no process can execute anything that changes the state; they wait for each other forever. <b>Livelock</b>: processes keep executing statements (the state keeps changing) but none of them ever enters its CS, in some scenario. <b>Starvation</b>: some scenario in which one particular process wants to enter, keeps getting the processor, but never enters, while others may.` } },
          { think: { q: R`A “solution” whose pre-protocol is an infinite empty loop (nobody ever enters) trivially guarantees mutual exclusion. Which requirement does it violate?`, a: R`<p>No starvation (requirement 4), and also no deadlock in the wider sense (requirement 3: if someone tries, someone must eventually succeed) and entry without delay (5). This is why mutual exclusion alone is never enough.</p>` } },
          { check: { id: 'c11-1', type: 'mcq', q: 'In a livelock…', options: ['the state keeps changing but no process ever enters its CS', 'no process can execute any statement', 'two processes are in their CS at once', 'one process is in its CS forever'], answer: 0, explain: 'That is the difference with a deadlock, where nothing changes any more.' } },
        ],
      },
      {
        id: '11.2', title: 'First attempt: taking turns', page: 84,
        blocks: [
          { p: R`A shared variable turn says whose turn it is. p waits until turn = 1, enters, and gives the turn to q.` },
          { widget: { name: 'interleave', title: 'First attempt', opts: { choices: [['first-simple', 'simplified'], ['first', 'with non-critical section']] }, caption: R`The simplified version keeps only the lines that touch shared variables: being at p2 means being in the CS. Analyse both versions. Starvation appears only when a process may halt in its non-critical section.` } },
          { p: R`<b>Verdict.</b> Mutual exclusion holds and there is no deadlock. But the processes must strictly <b>alternate</b>. If q halts in its non-critical section (allowed by requirement 2) after p has set turn ← 2, p waits forever at p2: <b>starvation</b>. It also violates requirement 5: p cannot enter twice in a row even when q does not want to.` },
          { check: { id: 'c11-2', type: 'mcq', q: 'Which requirement does the first attempt violate?', options: ['no starvation, when a process halts in its non-critical section', 'mutual exclusion', 'no deadlock', 'none'], answer: 0, explain: 'Strict alternation makes one process depend on the other.' } },
        ],
      },
      {
        id: '11.3', title: 'Second attempt: one flag per process, test then set', page: 86,
        blocks: [
          { p: R`Each process has its own flag (wantp, wantq), true while it is in its CS. p waits until q’s flag is false, then raises its own.` },
          { widget: { name: 'interleave', title: 'Second attempt', opts: { choices: [['second-simple', 'simplified (Fig 11.5)'], ['second', 'full']] }, caption: R`Try: p1, q1, p2, q2. Both tested the other’s flag while it was still false, then both raised their own flags and entered. Fig 11.5 of the syllabus reaches the state (p3, q3, true, true).` } },
          { p: R`<b>Verdict.</b> Mutual exclusion is <b>violated</b>: the test (await) and the setting of the flag are two separate atomic statements, and the other process can slip in between.` },
          { check: { id: 'c11-3', type: 'tf', q: 'The second attempt fails because the test of the other flag and the setting of the own flag are not done in one atomic step.', answer: true, explain: 'The scenario p1, q1, p2, q2 exploits exactly this gap.' } },
        ],
      },
      {
        id: '11.4', title: 'Third attempt: set then test', page: 87,
        blocks: [
          { p: R`Swap the two statements: first raise the flag (announce the intention), then wait until the other flag is false.` },
          { widget: { name: 'interleave', title: 'Third attempt', opts: { choices: [['third-simple', 'simplified'], ['third', 'full']] }, caption: R`Try p1 then q1 in the simplified version: both flags are true and both processes wait for each other forever.` } },
          { p: R`<b>Verdict.</b> Mutual exclusion now holds: whichever process tests second sees the other’s flag already raised. But <b>deadlock</b> is possible: p1, q1 (both flags true) and both awaits are false forever.` },
          { check: { id: 'c11-4', type: 'mcq', q: 'In the deadlock of the third attempt (simplified), what is the state?', options: ['(p2, q2, true, true)', '(p3, q3, true, true)', '(p1, q1, false, false)', '(p2, q1, true, false)'], answer: 0, explain: 'Both processes raised their flags and wait at their await statement.' } },
        ],
      },
      {
        id: '11.5', title: 'Fourth attempt: politely backing off', page: 87,
        blocks: [
          { p: R`To escape the deadlock, a process that sees the other’s flag lowers its own for a moment, then raises it again and retries.` },
          { widget: { name: 'interleave', title: 'Fourth attempt', opts: { protocol: 'fourth' }, caption: R`Run the livelock found by the analysis: after p1, q1, p2, q2 both flags are true; the processes then execute p3, q3, p4, q4, p5, q5 in perfect lock-step and come back to the same state, forever (Fig 11.8).` } },
          { p: R`<b>Verdict.</b> Mutual exclusion holds and there is no deadlock: some interleaving always lets a process enter. But in the lock-step scenario neither process ever enters: <b>livelock</b> (and thus starvation). It is a “perfectly polite” pair of people in a corridor, stepping aside to the same side forever.` },
          { check: { id: 'c11-5', type: 'tf', q: 'In the fourth attempt, the livelock is a deadlock because the processes never enter their critical section.', answer: false, explain: 'In a livelock the processes keep executing statements and the state changes; another interleaving would let one of them in. In a deadlock no process can change anything.' } },
        ],
      },
      {
        id: '11.6', title: 'Dekker’s algorithm', page: 88,
        blocks: [
          { p: R`Dekker’s algorithm combines the flags of the fourth attempt with the turn variable of the first: the turn is consulted <b>only in case of contention</b>, to decide who backs off.` },
          { html: R`<pre class="mono" style="margin:6px 0;white-space:pre-wrap">boolean wantp ← false, wantq ← false; integer turn ← 1
p1: non-critical section
p2: wantp ← true
p3: while wantq
p4:     if turn = 2
p5:         wantp ← false
p6:         await turn = 1
p7:         wantp ← true
p8: critical section
p9: turn ← 2
p10: wantp ← false          (q is symmetric)</pre>` },
          { widget: { name: 'interleave', title: 'Dekker’s algorithm', opts: { protocol: 'dekker' }, caption: R`Analyse it: mutual exclusion, no deadlock, no livelock, no starvation (134 reachable states). Then try to build a bad scenario by hand: the process that does not have the turn lowers its flag and waits for the turn.` } },
          { key: { label: 'Why it works (intuition)', page: 88, body: R`Without contention a process enters immediately (requirement 5), unlike the first attempt. With contention, exactly one process has the turn: the other backs off and waits at p6 with its flag down, so the first one enters. After its CS it gives the turn away, so the one that backed off cannot be overtaken forever: no starvation. The full proof is not part of the course.` } },
          { check: { id: 'c11-6', type: 'mcq', q: 'In Dekker’s algorithm, when is the variable turn used?', options: ['only when both processes want to enter', 'at every entry, like in the first attempt', 'never, it is only for documentation', 'only in the post-protocol'], answer: 0, explain: 'It breaks ties between contending processes.' } },
        ],
      },
    ],

    worked: [
      {
        title: 'Exercises 35–37: Protocol 1 (first attempt)', page: 123,
        problem: R`For the first attempt (simplified: p1 await turn = 1, p2 turn ← 2, and symmetrically for q): (35) show mutual exclusion with a state diagram; (36) show the absence of deadlock; (37) show starvation if the non-critical section may not terminate.`,
        steps: [
          R`<b>States</b> (pc<sub>p</sub>, pc<sub>q</sub>, turn), from (p1, q1, 1): p moves to (p2, q1, 1); from there p gives the turn: (p1, q1, 2); q moves to (p1, q2, 2); q gives the turn: (p1, q1, 1). These 4 states are all the reachable ones (the explorer counts 4).`,
          R`<b>35.</b> The CS corresponds to p2 / q2. No reachable state has the form (p2, q2, ·): mutual exclusion holds. Reason: p is at p2 only if turn = 1, and only p can change turn from 1 (likewise for q).`,
          R`<b>36.</b> In every reachable state, turn is 1 or 2, so the process whose turn it is can move: there is always an arrow leaving each state. No deadlock.`,
          R`<b>37.</b> In the full version, suppose p leaves its CS and sets turn ← 2 while q stays forever in its non-critical section (allowed). p loops back and waits at “await turn = 1” forever: starvation of p. The explorer’s “Starvation of p” scenario shows it.`,
        ],
      },
      {
        title: 'Exercises 38–39: Protocol 2 (second attempt)', page: 124,
        problem: R`(38) Show that the second attempt does not guarantee mutual exclusion. (39) Could it deadlock or livelock?`,
        steps: [
          R`<b>38.</b> Simplified version, from (p1, q1, false, false): p1 (wantq is false, p passes), q1 (wantp is still false, q passes), p2 (wantp ← true), q2 (wantq ← true). State (p3, q3, true, true): both processes are in their CS.`,
          R`<b>39, deadlock.</b> A process waits at its await only while the other flag is true, i.e. while the other process is past its own test, in its CS or about to enter it. That process then lowers its flag in a finite time (requirement 7). So whenever someone waits, someone else progresses: no deadlock.`,
          R`<b>39, livelock.</b> There is no cycle of states in which processes keep moving while nobody enters: from the await, a process only goes forward to its CS. No livelock. (The explorer finds a starvation scenario under adversarial timing, where q tests wantp exactly when it is true each time; this is not a livelock since p keeps entering.)`,
        ],
      },
      {
        title: 'Exercises 40–41: Protocol 3 (third attempt)', page: 125,
        problem: R`For the simplified third attempt (p1 wantp ← true, p2 await wantq = false, p3 wantp ← false): (40) build the state diagram and verify mutual exclusion; (41) show a deadlock scenario.`,
        steps: [
          R`<b>40.</b> Note the invariant: wantp is true exactly when p is at p2 or p3 (and likewise for q). The reachable states are (p1,q1,F,F), (p2,q1,T,F), (p1,q2,F,T), (p3,q1,T,F), (p1,q3,F,T), (p2,q2,T,T), (p3,q2,T,T), (p2,q3,T,T): 8 states, as in the explorer.`,
          R`To reach (p3, q3) one process must pass its await last, but at that moment the other flag is already true (the other process is at p2/q2 or beyond). So (p3, q3, ·, ·) is unreachable: mutual exclusion holds.`,
          R`<b>41.</b> Scenario: p1 (wantp ← true), q1 (wantq ← true). State (p2, q2, true, true): both awaits are false and nobody can change a flag. Deadlock.`,
        ],
      },
      {
        title: 'Exercises 42–43: Protocol 4 (fourth attempt)', page: 125,
        problem: R`(42) Using part of the state diagram, show how the fourth attempt can lead to the livelock of Fig 18.1, where the state (p3, q3, true, true) is visited over and over. (43) Why is it a livelock and not a deadlock?`,
        steps: [
          R`<b>42.</b> From the start: p1, q1 (non-critical sections), p2 (wantp ← true), q2 (wantq ← true): state (p3, q3, true, true).`,
          R`Then p3 (wantq is true: enter the loop) → (p4, q3), q3 → (p4, q4), p4 (wantp ← false), q4 (wantq ← false), p5 (wantp ← true) → (p3, q4), q5 (wantq ← true) → (p3, q3, true, true) again. Repeating these six steps forever, neither process reaches p6/q6.`,
          R`<b>43.</b> During this cycle the state keeps changing and both processes execute statements: it is not a deadlock. Moreover, the state diagram has a way out: for example, if p executes p3 while wantq is false (e.g. after q4), p enters its CS. The bad behaviour needs a perfectly synchronised interleaving, repeated forever. That is a livelock.`,
        ],
      },
    ],

    quiz: [
      { id: 'q11-1', type: 'multi', q: 'Which are requirements of a correct critical section solution?', options: ['mutual exclusion', 'no deadlock', 'no starvation', 'processes alternate strictly', 'no assumption about relative speeds'], answer: [0, 1, 2, 4], explain: 'Strict alternation is the defect of the first attempt (it violates requirement 5).' },
      { id: 'q11-2', type: 'mcq', q: 'First attempt: what happens if q halts in its non-critical section while turn = 2?', options: ['p starves', 'mutual exclusion is violated', 'both processes deadlock in their CS', 'nothing: p enters freely'], answer: 0, explain: 'p waits forever for turn = 1.' },
      { id: 'q11-3', type: 'mcq', q: 'Which scenario violates mutual exclusion in the simplified second attempt?', options: ['p1, q1, p2, q2', 'p1, p2, q1, q2', 'p1, p2, p3, q1', 'q1, q2, q3, p1'], answer: 0, explain: 'Both test before either sets its flag.' },
      { id: 'q11-4', type: 'mcq', q: 'The third attempt can lead to…', options: ['deadlock', 'violation of mutual exclusion', 'livelock only', 'nothing bad'], answer: 0, explain: 'Both flags raised, both awaits false forever.' },
      { id: 'q11-5', type: 'mcq', q: 'The fourth attempt can lead to…', options: ['livelock', 'deadlock', 'violation of mutual exclusion', 'nothing bad'], answer: 0, explain: 'Lock-step backing off forever (Fig 11.8).' },
      { id: 'q11-6', type: 'tf', q: 'Dekker’s algorithm guarantees mutual exclusion and freedom from deadlock and starvation.', answer: true, explain: 'And without contention a process enters immediately.' },
      { id: 'q11-7', type: 'tf', q: 'Freedom from starvation implies freedom from deadlock.', answer: true, explain: 'If every trying process eventually enters, some trying process eventually enters.' },
      { id: 'q11-8', type: 'tf', q: 'A process is allowed to halt inside its critical section.', answer: false, explain: 'Only in its non-critical section (requirement 2); the CS takes finite time (requirement 7).' },
      { id: 'q11-9', type: 'num', q: 'How many reachable states does the simplified third attempt have?', answer: 8, explain: 'See the worked Exercise 40.' },
      { id: 'q11-10', type: 'mcq', q: 'In Dekker’s algorithm, what does the process without the turn do when both want to enter?', options: ['lowers its flag and waits until it gets the turn', 'enters anyway', 'keeps its flag up and spins', 'resets turn to itself'], answer: 0, explain: 'Lines p5–p7.' },
    ],

    cards: [
      { id: 'k11-1', front: 'Template of a critical section solution', back: 'loop forever: non-critical section; pre-protocol; critical section; post-protocol.' },
      { id: 'k11-2', front: 'The 8 requirements (critical section)', back: 'Mutual exclusion; halting in NCS must not interfere; no deadlock; no starvation; entry without delay if no contention; no speed assumptions; finite CS; no livelock.' },
      { id: 'k11-3', front: 'Deadlock vs livelock', back: 'Deadlock: nobody can change the state. Livelock: the state keeps changing but nobody ever enters.' },
      { id: 'k11-4', front: 'First attempt (turn): defect', back: 'Strict alternation → starvation if the other process halts in its NCS.' },
      { id: 'k11-5', front: 'Second attempt (test then set flag): defect', back: 'Mutual exclusion violated: p1, q1, p2, q2 → (p3, q3, true, true).' },
      { id: 'k11-6', front: 'Third attempt (set flag then test): defect', back: 'Deadlock: both flags true, both awaits false (p1, q1 → (p2, q2, true, true)).' },
      { id: 'k11-7', front: 'Fourth attempt (back off and retry): defect', back: 'Livelock: lock-step p3 q3 p4 q4 p5 q5 forever.' },
      { id: 'k11-8', front: 'Dekker’s algorithm idea', back: 'Flags of the 4th attempt + turn of the 1st, used only under contention to decide who backs off. Correct for 2 processes.' },
    ],
  };
})();
