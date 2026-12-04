# Real-Time Operating Systems — interactive course

An interactive study companion for **INFO-F404 _Real-Time Operating Systems_** (Université libre de Bruxelles), based on the syllabus by **Joël Goossens**, published by the Presses Universitaires de Bruxelles.

**Live site:** https://abdulrahman-jomaa.github.io/rtos-interactive-course/

> This is a personal study aid, not an official course resource. Definitions, theorems, figures and exercises follow the syllabus numbering; the explanations, simulators and quizzes are written independently. The syllabus itself is not included.

## What's inside

Every chapter follows the same loop: short rigorous text → an interactive simulation → quick checks → worked exercises → a chapter quiz → flashcards (spaced repetition).

| Part | Chapters | Interactive tools |
|---|---|---|
| II — Uniprocessor scheduling | 2–5 | scheduler simulator (RM, DM, EDF, LLF), response-time analysis, Audsley, demand bound |
| III — Multiprocessor scheduling | 6–8 | partitioning (FFDU, bin packing), global EDF / EDF^(k), PFAIR, anomalies |
| IV — Parallel algorithms | 9 | Amdahl's law, rank sort, bitonic sequences and sorting network |
| V — Concurrency | 10–13 | interleaving explorer with state diagrams and exhaustive checks (mutual exclusion, deadlock, livelock, starvation): the four attempts, Dekker, Bakery, semaphores, producer–consumer |
| V — Distributed algorithms | 14 | Ricart–Agrawala message simulator, Byzantine generals (one and two rounds) |

Also: a scheduler sandbox, a mixed-exam generator with a weak-topic dashboard, and a reference page (glossary, symbols, searchable index, appendices).

Progress is stored in your browser only (`localStorage`); export/import is available under *Progress & settings*. To make the "syllabus p.XX" links open your own copy of the PDF at the right page, choose the file once there ("Choose your syllabus PDF…"); it is kept in your browser (IndexedDB) and never uploaded. Typing a `file:///` path only works when `index.html` is opened from disk, because browsers block local-file links from web pages.

## Running locally

No build step: open `index.html` in a browser. Math is rendered with KaTeX from a CDN.

Optional local server and engine tests (Node.js):

```sh
node tests/serve.js        # http://localhost:8765
node tests/engine.test.js  # scheduling, parallel, concurrency and distributed engines
```
