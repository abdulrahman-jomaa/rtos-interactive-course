/* Chapter 9 — Parallel algorithms (syllabus pp. 71–76). */
(function () {
  const R = String.raw;

  RT.chapters[9] = {
    id: 9,
    title: 'Parallel algorithms',
    pages: [71, 76],
    minutes: 70,
    goals: [
      'define the speed-up $S(n)$ and prove that it can never exceed $n$',
      'list the costs of parallelisation and use Amdahl’s law to bound the speed-up',
      'run rank sort sequentially and in parallel, and compare time and cost',
      'recognise bitonic sequences, state Lemma 100 and use it to sort with a bitonic network in $O((\log n)^2)$ steps',
    ],
    prereq: 'Chapter 6 (why multicore platforms are used); basic algorithm complexity ($O$-notation).',

    sections: [
      {
        id: '9.1', title: 'Why parallel algorithms? Speed-up', page: 71,
        blocks: [
          { p: R`Real-time systems increasingly run on <b>COTS</b> (commercial off-the-shelf) multicore processors, for instance in on-board computers. Part III shared the cores among <i>independent tasks</i>. This part asks a different question: how can <i>one</i> computation use several cores at once, to finish sooner or to save energy by running each core at a lower frequency?` },
          { def: { label: 'Definition 96 (Speed-up)', page: 71, body: R`Let $t_s$ be the execution time of the best sequential algorithm for a problem, and $t_p(n)$ the execution time of a parallel algorithm on $n$ processors. The <b>speed-up</b> is $$S(n)\overset{\text{def}}{=}\frac{t_s}{t_p(n)}.$$` } },
          { thm: { label: 'Maximum speed-up', page: 71, body: R`For every parallel algorithm, $S(n)\le n$.` } },
          { proof: { label: 'Why S(n) ≤ n (simulation argument)', steps: [
            R`Take the parallel algorithm on $n$ processors. One processor can simulate it: at each parallel step it executes, one after the other, the $n$ operations that the $n$ processors execute simultaneously.`,
            R`This sequential simulation takes at most $n\cdot t_p(n)$ time units.`,
            R`It is a sequential algorithm for the same problem, and $t_s$ is the time of the <i>best</i> one, so $t_s\le n\cdot t_p(n)$, i.e. $S(n)=t_s/t_p(n)\le n$.`,
          ] } },
          { p: R`The quantity $n\cdot t_p(n)$ is the <b>cost</b> of the parallel algorithm: the total processor time it occupies. The speed-up is <b>linear</b> (ideal) when $S(n)=n$, i.e. when the cost equals $t_s$. The <b>efficiency</b> $S(n)/n$ measures the fraction of the ideal that is reached.` },
          { widget: { name: 'speedup-calc', title: 'Speed-up, efficiency and cost', caption: R`Try to enter a speed-up larger than $n$ (e.g. $t_s=100$, $t_p=10$, $n=8$): the calculator explains why the model rules it out.` } },
          { check: { id: 'c9-1', type: 'num', q: R`A sequential program runs in $t_s=120$ ms. On $n=8$ cores the parallel version runs in $t_p(8)=20$ ms. What is the efficiency $S(8)/8$ (as a decimal)?`, answer: 0.75, tol: 0.005, explain: R`$S(8)=120/20=6$ and $6/8=0.75$. The cost is $8\cdot20=160$ ms, so 40 ms of processor time are lost.` } },
        ],
      },
      {
        id: '9.2', title: 'The cost of parallelisation and Amdahl’s law', page: 72,
        blocks: [
          { p: R`In practice the speed-up stays below $n$. The syllabus lists the main reasons:` },
          { html: R`<ul><li><b>Idle processors</b>: some cores wait because there is not enough parallel work at that moment.</li><li><b>Extra computation</b>: the parallel algorithm does work that the sequential one does not need (e.g. recomputing values locally, or a less efficient method that parallelises better).</li><li><b>Communication and synchronisation</b>: sending data between cores and waiting for each other costs time.</li><li><b>Design effort</b>: parallel algorithms are harder to design, prove and debug (Part V shows how subtle concurrent code is).</li></ul>` },
          { p: R`The first limit is structural: most programs contain a part that cannot be parallelised at all.` },
          { def: { label: 'Definition 97 (Amdahl’s law)', page: 71, body: R`Let $f$ be the fraction of the sequential execution time $t_s$ that is inherently sequential ($0\le f\le1$). If the remaining fraction $1-f$ is perfectly parallelised on $n$ processors, $$S(n)=\frac{t_s}{f\,t_s+\dfrac{(1-f)\,t_s}{n}}=\frac{n}{1+(n-1)f}.$$` } },
          { proof: { label: 'Consequences', steps: [
            R`<b>Derivation.</b> The sequential part still takes $f\,t_s$; the parallel part takes $(1-f)t_s/n$ in the best case. Divide $t_s$ by their sum and multiply numerator and denominator by $n/t_s$.`,
            R`<b>Limit.</b> As $n\to\infty$, $(1-f)t_s/n\to0$, so $S(n)\to1/f$. With $f=5\%$ the speed-up can never exceed $20$, whatever the number of processors.`,
            R`<b>Diminishing returns.</b> The efficiency $S(n)/n=1/(1+(n-1)f)$ falls as $n$ grows: each extra processor brings less.`,
          ] } },
          { widget: { name: 'amdahl', title: 'Amdahl’s law', caption: R`Move $f$ and watch the curve flatten towards $1/f$. Even a small sequential part caps the speed-up very quickly.` } },
          { think: { q: R`A program has $f=10\%$. How many processors are needed for a speed-up of 8? And for a speed-up of 10?`, a: R`<p>Solve $n/(1+0.1(n-1))=8$: $n=8+0.8(n-1)$, so $0.2n=7.2$ and $n=36$. A speed-up of $10=1/f$ is the limit: it is never reached with a finite number of processors.</p>` } },
          { check: { id: 'c9-2', type: 'num', q: R`With Amdahl’s law, $f=0.2$ and $n=4$: what is $S(4)$?`, answer: 2.5, tol: 0.01, explain: R`$S(4)=4/(1+3\times0.2)=4/1.6=2.5$.` } },
        ],
      },
      {
        id: '9.3', title: 'Parallel sorting: rank sort', page: 73,
        blocks: [
          { p: R`Sorting is the classic example of parallel algorithms (see Akl’s book in the bibliography). The simplest one is <b>rank sort</b>: the final position of an element is the number of elements smaller than it.` },
          { box: { label: 'Algorithm 2 (rank sort, sequential)', page: 73, body: R`For each $i$ from 1 to $n$: count $x_i=\#\{j: a_j \lt a_i\}$, then place $b[x_i]\leftarrow a_i$. Two nested loops of $n$ iterations: $O(n^2)$ comparisons. (With equal values, break ties by index so every element gets a distinct position.)` } },
          { box: { label: 'Algorithm 3 (rank sort, parallel)', page: 73, body: R`Run the iterations of the <b>outer loop in parallel</b>: processor $P_i$ computes the rank of $a_i$ on its own. With $n$ processors each one does $n$ comparisons, so the time is $O(n)$.` } },
          { widget: { name: 'rank-sort', title: 'Rank sort, step by step', caption: R`In the parallel mode, step $j$ is one time unit in which <i>all</i> processors compare their element with $a_j$. Switch to “sequential” to see the $n^2$ comparisons of Algorithm 2.` } },
          { key: { label: 'Speed-up versus cost', page: 73, body: R`Compared with the sequential rank sort, the speed-up is $n$ (linear). But the cost is $n\cdot O(n)=O(n^2)$, while good sequential sorts need only $O(n\log n)$. Relative to the <i>best</i> sequential algorithm (Definition 96), the speed-up is only $O(\log n)$ with $n$ processors.` } },
          { check: { id: 'c9-3', type: 'mcq', q: 'With n processors, what is the execution time of the parallel rank sort?', options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(n²)'], answer: 0, explain: 'Each processor computes one rank with n comparisons; all ranks are computed at the same time.' } },
        ],
      },
      {
        id: '9.4', title: 'Bitonic sequences', page: 74,
        blocks: [
          { p: R`To do better we need many processors working on <i>small</i> independent operations. Batcher’s <b>bitonic sort</b> uses only one operation, compare-and-swap, on sequences of a special shape.` },
          { def: { label: 'Definition 98 (Bitonic sequence)', page: 74, body: R`A sequence $a_1,\dots,a_{2k}$ is <b>bitonic</b> if there is an index $j$ with $a_1\le\dots\le a_j\ge\dots\ge a_{2k}$ (first non-decreasing, then non-increasing), or if it is a cyclic shift of such a sequence. Example: $3\;5\;8\;9\;7\;4\;2\;1$.` } },
          { def: { label: 'Definition 99 (compare-and-swap)', page: 74, body: R`compare-and-swap$(i,j,\text{dir})$ compares $a_i$ and $a_j$ and exchanges them if they are not in the order dir (ASCENDING or DESCENDING). It takes <b>one time unit</b>. We assume the length of the sequence is a power of 2.` } },
          { thm: { label: 'Lemma 100', page: 74, body: R`Let $a_1,\dots,a_{2k}$ be bitonic, and for $1\le i\le k$ let $$d_i=\min(a_i,a_{k+i}),\qquad e_i=\max(a_i,a_{k+i}).$$ Then $d_1,\dots,d_k$ and $e_1,\dots,e_k$ are both bitonic, and $\max_i d_i\le\min_i e_i$.` } },
          { proof: { label: 'Proof sketch (via the 0–1 principle, not required by the syllabus)', steps: [
            R`A known result (Knuth’s 0–1 principle) says that a network of compare-and-swaps sorts every input iff it sorts every input made of 0s and 1s. The same reasoning applies to this one-step split, so it suffices to look at 0/1 sequences.`,
            R`A bitonic 0/1 sequence is, read cyclically, a single block of 1s among 0s. Suppose the block has at most $k$ ones. Positions $i$ and $i+k$ are $k$ apart, so the block cannot contain both. Each pair holds at most one 1: every $d_i=0$, and the 1s all go to $e$, where they still form one cyclic block (so $e$ is bitonic).`,
            R`If there are more than $k$ ones, the same argument applies to the 0s: every $e_i=1$ and $d$ is bitonic.`,
            R`In both cases one half is “clean” (all 0s or all 1s), so $\max d\le\min e$.`,
          ] } },
          { widget: { name: 'bitonic-check', title: 'Is it bitonic? Lemma 100 in action', caption: R`Type your own sequence or generate one. For a bitonic sequence of length $2k$, the widget splits it into $d$ and $e$ and checks the three claims of Lemma 100.` } },
          { check: { id: 'c9-4', type: 'multi', q: 'Which sequences are bitonic?', options: ['1 4 6 8 7 5 3 2', '7 5 3 2 1 4 6 8', '1 3 2 4', '9 9 9 9'], answer: [0, 1, 3], explain: R`The second is a cyclic shift of 1 4 6 8 7 5 3 2 (start reading at the 1). “1 3 2 4” goes up, down, up and, read cyclically, down again: four changes. A constant sequence is trivially bitonic.` } },
        ],
      },
      {
        id: '9.5', title: 'Bitonic merge and bitonic sort', page: 74,
        blocks: [
          { p: R`Lemma 100 gives a recursive way to sort a bitonic sequence of length $2k$ (Merge$_{2k}$): compute $d$ and $e$ (one parallel step of $k$ compare-and-swaps), sort $d$ and $e$ recursively (they are bitonic), and concatenate them (every element of $d$ is $\le$ every element of $e$).` },
          { box: { label: 'Algorithm 4 (bitonicMerge)', page: 75, body: R`<pre class="mono" style="white-space:pre-wrap;margin:0">bitonicMerge(lo, cnt, dir):
  if cnt > 1:
    k ← cnt / 2
    for i from lo to lo + k − 1   (in parallel)
      compare-and-swap(i, i + k, dir)
    bitonicMerge(lo, k, dir)
    bitonicMerge(lo + k, k, dir)</pre>compare-and-swap exchanges $a_i$ and $a_j$ when dir $=(a_i>a_j)$, with ASCENDING $=1$ and DESCENDING $=0$.` } },
          { think: { q: R`What is the complexity of the first step of bitonicMerge (the for loop) when there are enough cores?`, a: R`<p>$O(1)$: the $k$ compare-and-swaps act on disjoint pairs $(i,i+k)$, so they run at the same time, one per core, in one time unit.</p>` } },
          { p: R`<b>Sorting an arbitrary sequence.</b> Any two elements form a bitonic sequence. Compare-and-swap the pairs, the 1st pair ascending, the 2nd descending, the 3rd ascending, and so on: neighbouring pairs now form $n/4$ bitonic sequences of length 4. Apply Merge$_4$ to them, again alternating ascending and descending, to get $n/8$ bitonic sequences of length 8, and so on, until one bitonic sequence of length $n$ remains; a last Merge$_n$ (ascending) sorts it (Fig 9.1).` },
          { widget: { name: 'bitonic-network', title: 'Bitonic sorting network', opts: { n: 8 }, caption: R`Each column is one parallel step. The shaded bands are the phases: runs of 2, runs of 4, …, the final merge. Step through and watch the values (red bars swapped in the current step).` } },
          { key: { label: 'Complexity', page: 76, body: R`Merge$_{2k}$ takes $1+$ the time of Merge$_k$, so $\log_2(2k)$ steps. Sorting $n=2^p$ values runs merges of length $2,4,\dots,2^p$: $$1+2+\dots+p=\frac{p(p+1)}{2}=O((\log n)^2)\ \text{parallel steps},$$ each with $n/2$ compare-and-swaps, i.e. $O(n(\log n)^2)$ compare-and-swaps in total.` } },
          { check: { id: 'c9-5', type: 'num', q: 'How many parallel steps does the bitonic network need to sort n = 16 values?', answer: 10, explain: R`$p=4$, so $4\cdot5/2=10$ steps.` } },
        ],
      },
    ],

    worked: [
      {
        title: 'Amdahl’s law in practice', page: 71,
        problem: R`A control program takes 50 ms on one core; 10% of it must run sequentially. (a) What speed-up does it get on 8 cores? (b) What is the best possible speed-up? (c) How many cores give a speed-up of 8?`,
        steps: [
          R`(a) $S(8)=8/(1+7\times0.1)=8/1.7\approx4.71$, i.e. about $10.6$ ms instead of 50.`,
          R`(b) $\lim_{n\to\infty}S(n)=1/f=10$: the 5 ms sequential part alone takes $50/10$ ms.`,
          R`(c) $n/(1+0.1(n-1))=8 \iff n=8+0.8n-0.8 \iff 0.2n=7.2 \iff n=36$. Doubling the speed-up from 4.7 to 8 needs 4.5 times more cores.`,
        ],
      },
      {
        title: 'Parallel rank sort of 4 1 3 5 2', page: 73,
        problem: R`Five processors rank-sort $a=(4,1,3,5,2)$. Give the counters after each parallel step and the final array.`,
        steps: [
          R`Step 1 compares everyone with $a_1=4$: elements greater than 4 count it. Counters: $(0,0,0,1,0)$.`,
          R`Step 2 (with $a_2=1$): every other element is larger, so all except $P_2$ increment: $(1,0,1,2,1)$.`,
          R`Steps 3, 4, 5 (with 3, 5, 2) give $(2,0,1,3,1)$, then $(2,0,1,3,1)$ (nobody is larger than 5), then $(3,0,2,4,1)$.`,
          R`Final ranks $(3,0,2,4,1)$ (0-based), so $b=(1,2,3,4,5)$. Time: 5 parallel steps instead of 25 comparisons; cost $5\times5=25$.`,
        ],
      },
      {
        title: 'Bitonic sort of 8 values', page: 75,
        problem: R`Sort $7\;3\;6\;8\;1\;4\;2\;5$ with the bitonic network. Give the sequence after each phase.`,
        steps: [
          R`<b>Runs of 2</b> (pairs ascending, descending, ascending, descending): $3\,7\mid 8\,6\mid 1\,4\mid 5\,2$. Now $3\,7\,8\,6$ and $1\,4\,5\,2$ are bitonic.`,
          R`<b>Runs of 4</b>: Merge$_4$ ascending on the first half, descending on the second. Step (distance 2): $3\,6\,8\,7\mid 5\,4\,1\,2$; step (distance 1): $3\,6\,7\,8\mid 5\,4\,2\,1$. The whole sequence $3\,6\,7\,8\,5\,4\,2\,1$ is bitonic.`,
          R`<b>Final Merge$_8$</b> (ascending). Distance 4: $d=(3,4,2,1)$, $e=(5,6,7,8)$, giving $3\,4\,2\,1\,5\,6\,7\,8$, and indeed $\max d=4\le\min e=5$.`,
          R`Distance 2: $2\,1\,3\,4\,5\,6\,7\,8$. Distance 1: $1\,2\,3\,4\,5\,6\,7\,8$. Total: $1+2+3=6$ parallel steps of 4 compare-and-swaps each.`,
        ],
      },
    ],

    quiz: [
      { id: 'q9-1', type: 'tf', q: R`Under the model of Definition 96, a parallel algorithm on $n$ processors can achieve a speed-up larger than $n$.`, answer: false, explain: R`A single processor could simulate it in $n\cdot t_p(n)\lt t_s$, contradicting that $t_s$ is the best sequential time.` },
      { id: 'q9-2', type: 'num', q: R`Amdahl’s law: what is the limit of the speed-up when 5% of the program is sequential?`, answer: 20, explain: R`$1/f=1/0.05=20$.` },
      { id: 'q9-3', type: 'num', q: R`Amdahl’s law with $f=0.25$ and $n=3$: compute $S(3)$.`, answer: 2, tol: 0.01, explain: R`$3/(1+2\times0.25)=3/1.5=2$.` },
      { id: 'q9-4', type: 'multi', q: 'Which of these reduce the speed-up of a parallel algorithm below n?', options: ['idle processors', 'extra computation', 'communication and synchronisation delays', 'a smaller sequential fraction f'], answer: [0, 1, 2], explain: 'A smaller f increases the speed-up.' },
      { id: 'q9-5', type: 'mcq', q: R`What is the cost $n\cdot t_p(n)$ of the parallel rank sort with $n$ processors?`, options: ['O(n²)', 'O(n log n)', 'O(n)', 'O((log n)²)'], answer: 0, explain: R`$n$ processors for $O(n)$ time: $O(n^2)$, more than the $O(n\log n)$ of a good sequential sort.` },
      { id: 'q9-6', type: 'mcq', q: R`For the bitonic sequence $3\,5\,8\,9\,7\,4\,2\,1$, what is $d=(\min(a_i,a_{i+4}))_{i=1..4}$?`, options: ['3 4 2 1', '7 5 8 9', '3 5 2 1', '1 2 3 4'], answer: 0, explain: R`$\min(3,7)=3$, $\min(5,4)=4$, $\min(8,2)=2$, $\min(9,1)=1$. And $e=(7,5,8,9)$, with $\max d=4\le\min e=5$.` },
      { id: 'q9-7', type: 'tf', q: R`The sequence $2\;6\;4\;8$ is bitonic.`, answer: false, explain: R`Read cyclically: up (2→6), down (6→4), up (4→8), down (8→2): four changes of direction. A bitonic sequence has at most two.` },
      { id: 'q9-8', type: 'num', q: R`How many compare-and-swaps does the bitonic network perform in total for $n=8$?`, answer: 24, explain: R`$6$ steps $\times\ n/2=4$ comparators $=24$.` },
      { id: 'q9-9', type: 'mcq', q: 'What is the parallel time complexity of bitonic sort with n/2 processors?', options: ['O((log n)²)', 'O(log n)', 'O(n)', 'O(n log n)'], answer: 0, explain: R`$p(p+1)/2$ steps for $n=2^p$.` },
      { id: 'q9-10', type: 'mcq', q: 'Why can the k compare-and-swaps of the first step of bitonicMerge run simultaneously?', options: ['they act on disjoint pairs (i, i+k)', 'they all use the same direction', 'the sequence is already sorted', 'compare-and-swap is atomic'], answer: 0, explain: 'No element belongs to two pairs, so the operations are independent.' },
      { id: 'q9-11', type: 'num', q: R`$t_s=100$, $t_p(8)=20$. What is the cost minus $t_s$ (the wasted processor time)?`, answer: 60, explain: R`Cost $=8\times20=160$; $160-100=60$.` },
    ],

    cards: [
      { id: 'k9-1', front: 'Speed-up S(n) (Def 96)', back: R`$S(n)=t_s/t_p(n)$, with $t_s$ the time of the best sequential algorithm. Always $S(n)\le n$.` },
      { id: 'k9-2', front: 'Why is S(n) ≤ n?', back: 'One processor can simulate the n processors in time n·t_p(n); since t_s is the best sequential time, t_s ≤ n·t_p(n).' },
      { id: 'k9-3', front: 'Cost and efficiency of a parallel algorithm', back: R`Cost $=n\cdot t_p(n)$; efficiency $=S(n)/n$. Linear speed-up iff cost $=t_s$.` },
      { id: 'k9-4', front: 'Costs of parallelisation (§9.2)', back: 'Idle processors, extra computation, communication and synchronisation delays, harder design.' },
      { id: 'k9-5', front: 'Amdahl’s law (Def 97)', back: R`$S(n)=\dfrac{n}{1+(n-1)f}$, limit $1/f$ as $n\to\infty$ ($f$ = sequential fraction).` },
      { id: 'k9-6', front: 'Rank sort: sequential and parallel complexity', back: R`Sequential $O(n^2)$; with $n$ processors (outer loop in parallel) $O(n)$ time, cost $O(n^2)$.` },
      { id: 'k9-7', front: 'Bitonic sequence (Def 98)', back: 'Non-decreasing then non-increasing, or a cyclic shift of such a sequence. Example 3 5 8 9 7 4 2 1.' },
      { id: 'k9-8', front: 'Lemma 100', back: R`For bitonic $a$ of length $2k$: $d_i=\min(a_i,a_{i+k})$ and $e_i=\max(a_i,a_{i+k})$ are bitonic and $\max d\le\min e$.` },
      { id: 'k9-9', front: 'bitonicMerge (Algorithm 4)', back: 'k = cnt/2; compare-and-swap(i, i+k, dir) for all i in parallel; then merge both halves recursively with the same dir.' },
      { id: 'k9-10', front: 'Bitonic sort complexity', back: R`$\frac{p(p+1)}{2}=O((\log n)^2)$ parallel steps for $n=2^p$; $O(n(\log n)^2)$ compare-and-swaps.` },
    ],
  };
})();
