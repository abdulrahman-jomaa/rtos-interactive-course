/* Chapter 14 — Distributed algorithms (syllabus pp. 97–107) + Chapter 19 ex. 45–46 (pp. 127–129). */
(function () {
  const R = String.raw;

  RT.chapters[14] = {
    id: 14,
    title: 'Distributed algorithms',
    pages: [97, 107],
    minutes: 90,
    goals: [
      'explain the model of nodes exchanging messages and why shared-memory algorithms such as Bakery do not apply directly',
      'run the Ricart–Agrawala algorithm and reason about its deferred replies',
      'define consensus and distinguish crash failures from Byzantine failures',
      'compute the one-round and two-round (Byzantine generals) decisions by hand, and apply $n\ge3t+1$',
    ],
    prereq: 'Chapters 11–12 (critical sections, the Bakery algorithm and its order ≪).',

    sections: [
      {
        id: '14.1', title: 'Distributed systems', page: 97,
        blocks: [
          { p: R`In a distributed system there is no shared memory: computers communicate only by exchanging messages over a network. Automotive and avionics networks, replicated servers and sensor networks are examples.` },
          { def: { label: 'Definition 106 (Node)', page: 97, body: R`A <b>node</b> is a computer of the distributed system, running one or more processes. Nodes communicate with the operations <b>send</b>(destination, message) and <b>receive</b>(message). The sender of a message cannot be forged: the receiver always knows which node sent it.` } },
          { p: R`We assume that every node can send to every other node, that messages are not lost (unless the node or link fails, see §14.3), but that they may be delayed arbitrarily and delivered in any order.` },
          { check: { id: 'c14-1', type: 'tf', q: 'In the distributed model of the syllabus, a node can read the variables of another node directly.', answer: false, explain: 'There is no shared memory: only messages.' } },
        ],
      },
      {
        id: '14.2', title: 'Distributed critical section: Ricart–Agrawala', page: 97,
        blocks: [
          { p: R`The Bakery algorithm needs each process to read the tickets of all the others: impossible without shared memory. Ricart and Agrawala adapted the ticket idea to messages: a node that wants to enter chooses a ticket and asks <b>permission</b> from every other node; it enters once all of them have replied.` },
          { html: R`<pre class="mono" style="margin:6px 0;white-space:pre-wrap">integer myNum ← 0, highestNum ← 0; boolean requestCS ← false; set deferred ← ∅
Main
  loop forever
    non-critical section
    requestCS ← true
    myNum ← highestNum + 1
    for all other nodes N: send(request, N, myID, myNum)
    await reply messages from all other nodes
    critical section
    requestCS ← false
    for all nodes N in deferred: remove N, send(reply, N, myID)
Receive
  loop forever
    receive(request, source, requestedNum)
    highestNum ← max(highestNum, requestedNum)
    if not requestCS or requestedNum ≪ myNum
      send(reply, source, myID)
    else add source to deferred</pre>` },
          { p: R`The comparison ≪ is the same as in the Bakery algorithm: on equal numbers, the smaller node id wins. A node replies at once unless its own pending request has priority; then it <b>defers</b> the reply until it leaves its CS. The variable highestNum makes new tickets larger than every ticket seen so far, which prevents starvation.` },
          { widget: { name: 'ricart-agrawala', title: 'Ricart–Agrawala, step by step', opts: { n: 3 }, caption: R`Use the demo: A and B request with the same number 1; the tie goes to A (smaller id). Deliver the messages in different orders and check that the result never depends on the order: B defers nothing to A, A defers B, and B enters only after A leaves.` } },
          { think: { q: R`(1) Can the deferred lists of all nodes be non-empty at the same time? (2) What is the maximum size of one deferred list? (3) What is the maximum total size of all deferred lists, for $n$ nodes?`, a: R`<p>(1) No. A node only defers requests whose priority is lower than its own pending request, and the deferred node is still requesting. So the requesting node with the <i>lowest</i> priority defers nobody (and idle nodes defer nobody).</p><p>(2) $n-1$: the node with the highest priority (e.g. in its CS) may defer every other node.</p><p>(3) Order the requesting nodes by priority; the $r$-th can defer at most the $n-r$ nodes after it. The total is at most $(n-1)+(n-2)+\dots+0=n(n-1)/2$, reached when all nodes request and all requests have been delivered.</p>` } },
          { check: { id: 'c14-2', type: 'mcq', q: 'Node B is waiting with myNum = 3 and receives request(3) from node A. What does B do?', options: ['replies immediately, since (3, A) ≪ (3, B)', 'defers the reply', 'enters its CS', 'ignores the message'], answer: 0, explain: 'Equal numbers: the smaller id (A) has priority.' } },
        ],
      },
      {
        id: '14.3', title: 'Consensus and failures', page: 99,
        blocks: [
          { p: R`For reliability, critical computations are <b>replicated</b>: several computers compute, for example, the throttle command of an aircraft engine, and must agree on the value to apply even if some of them fail.` },
          { def: { label: 'Definition 107 (Consensus)', page: 100, body: R`Each node starts with an initial value (its plan). A <b>consensus</b> algorithm makes all <b>correct</b> (non-faulty) nodes decide the <b>same</b> value. If all correct nodes start with the same value, they must decide that value.` } },
          { p: R`Two failure models:` },
          { html: R`<ul><li><b>Crash failure</b>: a node stops (or a link fails) and its later messages are lost. Under bounded communication delays, a crash can be detected with timeouts.</li><li><b>Byzantine failure</b>: a faulty node (a <i>traitor</i>) may send arbitrary, even malicious and contradictory, messages. It cannot be detected by timeouts.</li></ul>` },
          { p: R`<b>The Byzantine generals problem.</b> Divisions of an army surround a city; their generals communicate by messengers and must agree on a plan: attack (A) or retreat (R). Some generals may be traitors. We want all <b>loyal</b> generals to agree, and a small number of traitors must not make them pick a wrong plan. Generals model nodes, messengers model communication channels.` },
          { check: { id: 'c14-3', type: 'mcq', q: 'Which failure can be detected with timeouts if delays are bounded?', options: ['a crash failure', 'a Byzantine failure', 'both', 'neither'], answer: 0, explain: 'A Byzantine node keeps sending (wrong) messages on time.' } },
        ],
      },
      {
        id: '14.4', title: 'The one-round algorithm', page: 101,
        blocks: [
          { html: R`<pre class="mono" style="margin:6px 0">p1: plan[myID] ← chooseAttackOrRetreat
p2: for all other generals G
p3:     send(G, myID, plan[myID])
p4: for all other generals G
p5:     receive(G, plan[G])
p6: finalPlan ← majority(plan)          (a tie gives R)</pre>` },
          { p: R`Every general sends its plan to all others and takes the majority of the plans it knows (its own included). Fig 14.5 shows the problem: Basil crashes after sending A to Leo but before sending to Zoe. Leo sees (A, R, A) and attacks; Zoe sees (–, R, A), a tie, and retreats (Fig 14.6).` },
          { widget: { name: 'byzantine', title: 'Byzantine generals simulator', opts: { presets: ['Figs 14.5–14.9: Basil crashes', 'Figs 14.10–14.11: Basil is a traitor (3 generals)', 'Fig 14.12: Zoe is a traitor (4 generals)'] }, caption: R`Each table is one general’s point of view. Change who is loyal, the plans, and what the faulty generals send: the decisions are recomputed at once. “–” means no message.` } },
          { key: { label: 'Result', page: 102, body: R`The one-round algorithm can fail to reach consensus with a <b>single crash failure</b>.` } },
          { check: { id: 'c14-4', type: 'mcq', q: 'In Fig 14.6, why do Leo and Zoe decide differently?', options: ['they received different sets of plans because Basil crashed in the middle of sending', 'Basil sent different plans on purpose', 'Leo is a traitor', 'messages arrived in a different order'], answer: 0, explain: 'Leo got Basil’s A, Zoe got nothing from Basil.' } },
        ],
      },
      {
        id: '14.5', title: 'The two-round (Byzantine generals) algorithm', page: 103,
        blocks: [
          { p: R`In a second round every general forwards to the others what it received in the first round. Each general then votes twice (Fig 14.7):` },
          { html: R`<pre class="mono" style="margin:6px 0;white-space:pre-wrap">p1–p5:   first round: send plan[myID] to all, receive plan[G] from every G
p6–p11:  second round: for all other G, for all other G' ≠ G:
             send(G', myID, G, plan[G])                 (relay what G told me)
         receive reportedPlan[G, G'] (what G' says G sent)
p12–p13: first vote, for all other G:
             majorityPlan[G] ← majority(plan[G] ∪ reportedPlan[*, G])
p14:     majorityPlan[myID] ← plan[myID]
p15:     second vote: finalPlan ← majority(majorityPlan)</pre>` },
          { p: R`<b>Crash, 3 generals (Figs 14.8–14.9).</b> Zoe got nothing from Basil, but Leo reports that Basil said A, so Zoe’s first vote on Basil gives A. Both loyal generals see (A, R, A) and attack. The two-round algorithm tolerates one crash with three generals.` },
          { p: R`<b>Byzantine, 3 generals (Figs 14.10–14.11).</b> Basil sends A to both; Zoe chose A, Leo chose R. In round 2 Basil tells Zoe the truth about Leo (R) but tells Leo that Zoe said R. Leo’s first vote about Zoe is a tie (A from Zoe, R from Basil), so R; Leo decides (A, R, R) → R. Zoe decides (A, R, A) → A. <b>No consensus</b>: one traitor among three defeats the algorithm.` },
          { p: R`<b>Byzantine, 4 generals (Fig 14.12).</b> Add Theodora (A); Zoe is now the traitor; Basil and Theodora choose A, Leo chooses R. Whatever Zoe reports, Basil learns Theodora’s plan from three sources: Theodora herself and loyal Leo say A, Zoe’s lie is only one vote against two. The same holds for every loyal general and every loyal plan. For Zoe’s own plan, every loyal general votes on the same three values (what Zoe sent to each of them, relayed faithfully), so they all get the same majority. The second vote is therefore taken on identical vectors: consensus.` },
          { widget: { name: 'byzantine', title: 'Try to break the four-general case', opts: { presets: ['Fig 14.12: Zoe is a traitor (4 generals)', 'Figs 14.10–14.11: Basil is a traitor (3 generals)'] }, caption: R`In the four-general scenario, change any of Zoe’s messages, in either round: the loyal generals always agree. Then make a second general a traitor ($t=2>\lfloor 3/3\rfloor$) and look for a disagreement.` } },
          { check: { id: 'c14-5', type: 'tf', q: 'With three generals, one of whom is a traitor, the two-round algorithm always reaches consensus.', answer: false, explain: 'Figs 14.10–14.11 give a counter-example. It works for one crash, not for one traitor.' } },
        ],
      },
      {
        id: '14.6', title: 'Generalisation: n generals, t traitors', page: 106,
        blocks: [
          { thm: { label: 'Requirements (Table 14.1)', page: 106, body: R`To tolerate at most $t$ traitors, the number of generals must satisfy $$n\ge3t+1,\qquad\text{i.e.}\qquad t\le\left\lfloor\frac{n-1}{3}\right\rfloor,$$ and $t+1$ rounds of messages are needed. For $n$ generals with at most $\lfloor (n-1)/3\rfloor$ traitors, $t+1$ rounds suffice for all loyal generals to reach a common decision.` } },
          { widget: { name: 'byz-scaling', title: 'Table 14.1: how many generals for t traitors?' } },
          { p: R`Lamport, Shostak and Pease gave a recursive algorithm: a commander sends its order to $n-1$ lieutenants, each of which acts as commander towards the $n-2$ others, and so on until the base case. The two-round algorithm above is the case $t=1$.` },
          { check: { id: 'c14-6', type: 'num', q: 'How many generals are needed at least to tolerate 3 traitors?', answer: 10, explain: R`$3\cdot3+1=10$, with $t+1=4$ rounds.` } },
        ],
      },
    ],

    worked: [
      {
        title: 'Exercise 45: majority vote (one round)', page: 127,
        problem: R`For each table, identify loyal and treacherous generals, compute each loyal general’s one-round decision and the outcome.<br>Table 19.1: Basil → Zoe A, Leo A; Zoe → Basil R, Leo R; Leo → Basil A, Zoe A.<br>Table 19.2: Basil → Zoe A, Leo R; Zoe → Basil R, Leo R; Leo → Basil A, Zoe A.<br>Table 19.3: Basil → Zoe A, Leo A, Kenobi R; Zoe → all A; Leo → all A; Kenobi → Basil R, Zoe A, Leo R.`,
        steps: [
          R`<b>Rule:</b> a general that sends different plans to different generals is a traitor; one that sends the same plan to everybody behaves loyally in this round (its own plan is that value).`,
          R`<b>Table 19.1.</b> Everybody is consistent: all loyal, with plans Basil A, Zoe R, Leo A. Each general sees {A, R, A}: Basil A, Zoe A, Leo A. Consensus on attack: success.`,
          R`<b>Table 19.2.</b> Basil sends A to Zoe and R to Leo: traitor. Zoe (plan R) sees R, A (Basil), A (Leo) → A. Leo (plan A) sees A, R (Basil), R (Zoe) → R. The loyal generals disagree: failure.`,
          R`<b>Table 19.3.</b> Basil (A, A, R) and Kenobi (R, A, R) are traitors; Zoe and Leo are loyal with plan A. Zoe sees A, A, A, A → A. Leo sees A, A, A, R → A. Both attack: success, although $t=2$ exceeds what 4 generals can tolerate in general ($\lfloor 3/3\rfloor=1$); here the traitors were not clever enough.`,
        ],
      },
      {
        title: 'Exercise 46: the Byzantine algorithm (Tables 19.4–19.5)', page: 128,
        problem: R`Round 1 (Table 19.4): Basil → A to all; Zoe → R to all; Leo → Basil R, Zoe A, Kenobi R; Kenobi → A to all. Round 2 (Table 19.5): every general relays what it received (the traitor too). (1) Who is loyal? (2) Are there enough loyal generals? (3) One-round decisions? (4) Two-round decisions?`,
        steps: [
          R`<b>(1)</b> Leo sends R, A, R: traitor. Basil (A), Zoe (R) and Kenobi (A) are loyal. Their round-2 reports in Table 19.5 match what they received, e.g. Basil tells Zoe “Leo: R, Kenobi: A”.`,
          R`<b>(2)</b> $n=4$, $t=1$: $4\ge3\cdot1+1$. Yes, two rounds should be enough.`,
          R`<b>(3) One round.</b> Basil sees A (own), R, R, A → tie → R. Zoe sees R (own), A, A, A → A. Kenobi sees A (own), A, R, R → tie → R. Zoe disagrees with Basil and Kenobi: failure.`,
          R`<b>(4) Two rounds, Basil.</b> Zoe: R direct, Leo reports R, Kenobi reports R → R. Leo: R direct, Zoe reports A, Kenobi reports R → R. Kenobi: A, A, A → A. Vector (A, R, R, A) → tie → R.`,
          R`<b>Zoe.</b> Basil: A, A, A → A. Leo: A direct, Basil reports R, Kenobi reports R → R. Kenobi: A → A. Vector (A, R, R, A) → R. <b>Kenobi.</b> Basil → A, Zoe → R, Leo: R direct, Basil says R, Zoe says A → R. Vector (A, R, R, A) → R.`,
          R`All loyal generals decide R: consensus. Note that the three vectors are identical, as the four-general argument predicts. Check it in the simulator (scenario “Ex. 46”).`,
        ],
      },
      {
        title: 'Ricart–Agrawala with a tie', page: 98,
        problem: R`Three nodes A, B, C (ids 1, 2, 3), all with highestNum = 0. A and B request at the same time. Describe the run until both have been in their CS.`,
        steps: [
          R`A and B both choose myNum = 0 + 1 = 1 and send request(1) to the two others.`,
          R`C is not requesting: it replies to both at once. B receives request(1) from A: B is requesting, and (1, A) ≪ (1, B), so B replies to A. A receives request(1) from B: (1, B) ≪ (1, A) is false, so A defers B.`,
          R`A has replies from B and C: it enters its CS. B has only C’s reply and waits. When A leaves, it sends the deferred reply to B, which then enters.`,
          R`Whatever the delivery order, the result is the same: the decision depends only on the pair (number, id). Replay this with the demo button of the simulator.`,
        ],
      },
    ],

    quiz: [
      { id: 'q14-1', type: 'mcq', q: 'Why can the Bakery algorithm not be used as such in a distributed system?', options: ['processes cannot read the tickets of the others: there is no shared memory', 'tickets would be unbounded', 'it is not free from deadlock', 'messages can be forged'], answer: 0, explain: 'Ricart–Agrawala exchanges the tickets by messages instead.' },
      { id: 'q14-2', type: 'mcq', q: 'In Ricart–Agrawala, when does a node enter its CS?', options: ['when it has received a reply from every other node', 'when its ticket is the largest', 'immediately after sending its requests', 'when a majority has replied'], answer: 0, explain: 'All n − 1 replies are needed.' },
      { id: 'q14-3', type: 'num', q: 'What is the maximum size of a single deferred list with n = 6 nodes?', answer: 5, explain: 'n − 1.' },
      { id: 'q14-4', type: 'num', q: 'What is the maximum total size of all deferred lists with n = 4 nodes?', answer: 6, explain: R`$n(n-1)/2=6$.` },
      { id: 'q14-5', type: 'tf', q: 'A Byzantine node may send different values to different nodes.', answer: true, explain: 'That is what distinguishes it from a crash.' },
      { id: 'q14-6', type: 'mcq', q: 'In the one-round algorithm, how is a tie resolved?', options: ['retreat (R)', 'attack (A)', 'the general keeps its own plan', 'a new round is started'], answer: 0, explain: 'Ties give R.' },
      { id: 'q14-7', type: 'mcq', q: 'The two-round algorithm with 3 generals tolerates…', options: ['one crash failure but not one Byzantine failure', 'one Byzantine failure', 'no failure at all', 'two crash failures'], answer: 0, explain: 'Figs 14.8–14.11.' },
      { id: 'q14-8', type: 'num', q: 'Maximum number of traitors tolerated with n = 13 generals?', answer: 4, explain: R`$\lfloor 12/3\rfloor=4$, with 5 rounds.` },
      { id: 'q14-9', type: 'num', q: 'How many rounds are needed for t = 2 traitors?', answer: 3, explain: 't + 1.' },
      { id: 'q14-10', type: 'mcq', q: R`Leo receives (round 1) A from Basil and A from Zoe; Zoe reports that Basil said A; Basil reports that Zoe said R. Leo’s plan is R. With 3 generals, what does Leo decide with two rounds?`, options: ['R', 'A'], answer: 0, explain: R`About Basil: (A, A) → A. About Zoe: (A from Zoe, R from Basil) → tie → R. Vector (A, R, R) → R. This is Fig 14.10.` },
      { id: 'q14-11', type: 'tf', q: 'In Definition 106, a node can always tell which node sent a message.', answer: true, explain: 'Message sources cannot be forged.' },
    ],

    cards: [
      { id: 'k14-1', front: 'Node (Def 106)', back: 'A computer of the distributed system; communicates only by send/receive; the sender of a message cannot be forged.' },
      { id: 'k14-2', front: 'Ricart–Agrawala: main process', back: 'requestCS ← true; myNum ← highestNum + 1; send request to all; await all replies; CS; requestCS ← false; reply to all deferred.' },
      { id: 'k14-3', front: 'Ricart–Agrawala: on receiving request(num) from source', back: 'highestNum ← max; if not requestCS or (num, source) ≪ (myNum, me): reply now; else defer.' },
      { id: 'k14-4', front: 'Deferred lists: maxima', back: 'One list ≤ n − 1; total ≤ n(n − 1)/2; never all non-empty.' },
      { id: 'k14-5', front: 'Consensus (Def 107)', back: 'All correct nodes decide the same value; if they all start with the same value, they decide it.' },
      { id: 'k14-6', front: 'Crash vs Byzantine failure', back: 'Crash: stops, messages lost (timeouts detect it). Byzantine: arbitrary, possibly contradictory messages.' },
      { id: 'k14-7', front: 'Two-round algorithm (first vote)', back: 'majorityPlan[G] ← majority(plan[G] ∪ reportedPlan[*, G]); majorityPlan[me] ← own plan; finalPlan ← majority(majorityPlan). Ties → R.' },
      { id: 'k14-8', front: 'Byzantine fault tolerance bound', back: 'n ≥ 3t + 1 generals and t + 1 rounds (t ≤ ⌊(n − 1)/3⌋).' },
      { id: 'k14-9', front: 'Why 3 generals fail with 1 traitor', back: 'A loyal general cannot tell whether the traitor lies about the other loyal one or the other one lies: 1 vs 1, tie.' },
    ],
  };
})();
