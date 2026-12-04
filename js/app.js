/* Router, navigation and top-level pages (home, chapter, sandbox, review, settings). */
(function () {
  'use strict';
  const { el, math, taskColor } = RT.ui;
  const main = document.getElementById('main');
  const sidebar = document.getElementById('sidebar');

  const flat = () => RT.course.flatMap(p => p.chapters.map(c => Object.assign({ part: p.part }, c)));
  const available = c => !!RT.chapters[c.id];

  function ring(frac) {
    const r = 7, C = 2 * Math.PI * r;
    return el('span', {
      class: 'ring', html: `<svg viewBox="0 0 18 18" width="18" height="18"><circle cx="9" cy="9" r="${r}" fill="none" stroke="var(--border)" stroke-width="2.5"/>` +
        `<circle cx="9" cy="9" r="${r}" fill="none" stroke="${frac >= 1 ? 'var(--ok)' : 'var(--accent)'}" stroke-width="2.5" stroke-dasharray="${C * frac} ${C}" transform="rotate(-90 9 9)" stroke-linecap="round"/></svg>`
    });
  }

  function refreshNav() {
    const route = location.hash || '#/';
    sidebar.innerHTML = '';
    const top = el('div', { class: 'nav-top' },
      el('a', { href: '#/', class: route === '#/' ? 'active' : '' }, '⌂ Course map'),
      el('a', { href: '#/sandbox', class: route.startsWith('#/sandbox') ? 'active' : '' }, '▦ Scheduler sandbox'),
      el('a', { href: '#/review', class: route.startsWith('#/review') ? 'active' : '' }, `↻ Flashcard review (${dueCards().length})`),
      el('a', { href: '#/exam', class: route.startsWith('#/exam') ? 'active' : '' }, '★ Mastery: mixed exam'),
      el('a', { href: '#/reference', class: route.startsWith('#/reference') ? 'active' : '' }, '☰ Reference & appendices'),
      el('a', { href: '#/settings', class: route === '#/settings' ? 'active' : '' }, '⚙ Progress & settings'));
    sidebar.append(top);
    RT.course.forEach(p => {
      sidebar.append(el('div', { class: 'nav-part' }, `Part ${p.part} · ${p.title}`));
      p.chapters.forEach(c => {
        const ok = available(c);
        const a = el(ok ? 'a' : 'span', { class: 'nav-ch' + (ok ? '' : ' locked') + (route === '#/ch/' + c.id ? ' active' : ''), href: ok ? '#/ch/' + c.id : null, title: ok ? '' : `Coming in module ${c.module}` },
          el('span', { class: 'num' }, c.id), el('span', { class: 'ttl' }, c.title), ok ? ring(RT.lesson.chapterProgress(RT.chapters[c.id])) : el('span', { class: 'muted', style: { fontSize: '12px' } }, 'soon'));
        sidebar.append(a);
      });
    });
  }

  function allCards() { return flat().filter(available).flatMap(c => RT.chapters[c.id].cards.map(k => Object.assign({ ch: c.id }, k))); }
  function dueCards(ch) { return allCards().filter(k => (ch == null || k.ch === ch) && RT.store.isDue(k.id)); }

  /* ---------- pages ---------- */
  function home() {
    main.innerHTML = '';
    const chs = flat();
    const avail = chs.filter(available);
    const overall = avail.length ? avail.reduce((s, c) => s + RT.lesson.chapterProgress(RT.chapters[c.id]), 0) / chs.length : 0;
    const last = RT.store.get().lastChapter;
    main.append(el('div', { class: 'card' },
      el('div', { class: 'eyebrow' }, 'INFO-F404 · ULB'),
      el('h1', null, 'Real-Time Operating Systems — interactive course'),
      el('p', { class: 'credit' }, 'Based on the syllabus ', el('i', null, 'Real-Time Operating Systems'), ' (INFO-F404) by ', el('b', null, 'Joël Goossens'), ', ',
        el('b', null, 'Université libre de Bruxelles (ULB)'), ', published by the Presses Universitaires de Bruxelles. All definitions, theorems, figures and exercises referenced here are from that syllabus; the explanations and interactive tools are a personal study aid, not an official course resource.'),
      el('p', null, 'Each chapter follows the same loop: short rigorous text → a simulation to play with → a quick check → worked exercises → a chapter quiz (pass at 80%) → flashcards for spaced repetition. Definitions and theorems keep the syllabus numbering, and every section links to its page in the PDF.'),
      el('div', { class: 'progress-bar' }, el('div', { style: { width: (overall * 100).toFixed(1) + '%' } })),
      el('p', { class: 'muted' }, `Whole course: ${Math.round(overall * 100)}% · ${dueCards().length} flashcards due`),
      el('div', { class: 'btn-row' },
        el('a', { class: 'btn', href: '#/ch/' + (last && RT.chapters[last] ? last : (avail[0] ? avail[0].id : 2)) }, last ? 'Continue where you left off →' : 'Start with Chapter 2 →'),
        el('a', { class: 'btn ghost', href: '#/sandbox' }, 'Open the scheduler sandbox'))));
    const grid = el('div', { class: 'grid2' });
    RT.course.forEach(p => {
      const card = el('div', { class: 'card part-card', style: { margin: 0 } }, el('div', { class: 'eyebrow' }, 'Part ' + p.part), el('h3', null, p.title));
      p.chapters.forEach(c => {
        const ok = available(c);
        const prog = ok ? RT.lesson.chapterProgress(RT.chapters[c.id]) : 0;
        card.append(el('div', { class: 'ch-row' }, ok ? ring(prog) : el('span', { class: 'ring' }),
          el('div', { class: 'fill' }, ok ? el('a', { href: '#/ch/' + c.id }, `${c.id}. ${c.title}`) : el('span', { class: 'muted' }, `${c.id}. ${c.title}`),
            el('div', { class: 'muted' }, ok ? `pp. ${c.pages[0]}–${c.pages[1]} · ${Math.round(prog * 100)}%` : `Coming in module ${c.module}`))));
      });
      grid.append(card);
    });
    main.append(grid);
  }

  function chapter(id) {
    const list = flat().filter(available);
    const i = list.findIndex(c => c.id === id);
    if (i < 0) { main.innerHTML = '<div class="card"><h2>Not available yet</h2><p>This chapter will be added in a later module.</p></div>'; return; }
    RT.lesson.renderChapter(main, RT.chapters[id], { part: list[i].part, prev: list[i - 1], next: list[i + 1] });
    const sec = location.hash.split('#sec-')[1];
    const target = sec && document.getElementById('sec-' + sec);
    if (target) setTimeout(() => target.scrollIntoView({ block: 'start' }), 0); else window.scrollTo(0, 0);
  }

  function sandbox() {
    main.innerHTML = '';
    const card = el('div', { class: 'card' }, el('div', { class: 'eyebrow' }, 'Tool'), el('h1', null, 'Scheduler sandbox'),
      el('p', { class: 'muted' }, 'Build any task set, choose a scheduler and watch the schedule unfold. The decision panel shows the ready queue and the reason for each choice at the selected instant.'));
    main.append(card);
    let tasks = [{ O: 0, C: 2, D: 4, T: 5 }, { O: 0, C: 2, D: 4, T: 4 }];
    let policy = 'EDF', H = null, m = 1;
    const out = el('div');
    const stats = el('div', { class: 'stats' });
    const presets = {
      'System 13 (§2.5.11)': [{ C: 2, D: 4, T: 5 }, { C: 2, D: 4, T: 4 }],
      'Adaptive cruise control (Table 2.1)': [{ C: 4, D: 20, T: 20 }, { C: 2, D: 10, T: 10 }, { C: 3, D: 5, T: 5 }],
      'Overloaded (U > 1)': [{ C: 3, D: 4, T: 4 }, { C: 2, D: 5, T: 5 }],
      'Asynchronous example': [{ O: 2, C: 1, D: 3, T: 4 }, { O: 0, C: 2, D: 5, T: 6 }],
      'System 36 (arbitrary deadlines)': [{ C: 52, D: 110, T: 100 }, { C: 52, D: 154, T: 140 }],
      'System 47 (asynchronous)': [{ O: 0, C: 7, D: 10, T: 10 }, { O: 0, C: 1, D: 16, T: 16 }, { O: 4, C: 3, D: 15, T: 15 }],
      'System 48 (DM fails)': [{ O: 10, C: 1, D: 12, T: 12 }, { O: 0, C: 6, D: 12, T: 12 }, { O: 0, C: 3, D: 8, T: 8 }],
      'System 67 (EDF vs LLF)': [{ C: 4, D: 8, T: 10 }, { C: 5, D: 9, T: 10 }],
      'System 108 (Ex. 1–4)': [{ C: 1, D: 5, T: 5 }, { C: 2, D: 8, T: 8 }, { C: 1, D: 10, T: 10 }, { C: 5, D: 20, T: 20 }],
      'System 110/117 (Ex. 7, 21)': [{ C: 1, D: 5, T: 5 }, { C: 2, D: 4, T: 8 }, { C: 1, D: 3, T: 10 }, { C: 5, D: 15, T: 20 }],
      'System 111 (FTP-infeasible)': [{ C: 3, D: 5, T: 5 }, { C: 2, D: 8, T: 9 }, { C: 1, D: 4, T: 11 }],
      'System 73 (m = 2, Fig 6.2)': [{ C: 1, D: 4, T: 4 }, { C: 3, D: 5, T: 5 }, { C: 7, D: 20, T: 20 }],
      'System 75 (m = 2, Lemma 74)': [{ C: 2, D: 2, T: 3 }, { C: 3, D: 3, T: 4 }, { C: 5, D: 12, T: 12 }],
      'System 77 (m = 2, Lemma 76)': [{ C: 2, D: 2, T: 3 }, { C: 3, D: 3, T: 4 }, { C: 4, D: 12, T: 12 }, { C: 3, D: 12, T: 12 }],
      'System 83 (m = 2, anomaly)': [{ C: 1, D: 2, T: 4 }, { C: 3, D: 3, T: 5 }, { C: 7, D: 8, T: 20 }],
      'Ex. 29 implicit (m = 2, global RM)': [{ C: 2, D: 5, T: 5 }, { C: 5, D: 6, T: 6 }, { C: 4, D: 6, T: 6 }],
      'Dhall-type set (m = 2)': [{ C: 1, D: 5, T: 5 }, { C: 1, D: 4, T: 4 }, { C: 8, D: 8, T: 8 }],
    };
    const ed = el('div');
    RT.taskEditor(ed, tasks, ts => { tasks = ts; run(); }, { presets });
    const hIn = el('input', { type: 'number', min: 5, max: 300, placeholder: 'auto', style: { width: '70px' } });
    hIn.addEventListener('change', () => { H = hIn.value ? Math.max(1, Math.min(300, +hIn.value)) : null; run(); });
    const mSel = el('select', null, ...[1, 2, 3, 4].map(k => el('option', { value: k }, k)));
    mSel.addEventListener('change', () => { m = +mSel.value; run(); });
    const ctl = el('div', { class: 'controls' }, el('label', null, 'Scheduler ', RT.ui.seg(['RM', 'DM', 'EDF', 'LLF', 'RR', 'PFAIR'], policy, v => { policy = v; run(); })),
      el('label', null, 'Horizon ', hIn), el('label', null, 'Processors ', mSel));
    const card2 = el('div', { class: 'card' }, el('h3', { style: { marginTop: 0 } }, 'Task set'), ed, ctl, stats, out);
    main.append(card2);
    function run() {
      out.innerHTML = ''; stats.innerHTML = '';
      const S = RT.sched;
      const P = S.hyperperiod(tasks), U = S.utilisation(tasks), Om = S.maxOffset(tasks);
      const horizon = H || Math.min(300, Om + 2 * P);
      const res = S.simulate(tasks, { policy, horizon, m });
      const st = (b, s) => el('div', { class: 'stat' }, el('b', null, b), el('span', null, s));
      stats.append(st(U.toFixed(3), 'utilisation U(τ)'), st(P, 'hyperperiod P'), st(S.deadlineClass(tasks), 'deadlines'), st(S.isSynchronous(tasks) ? 'sync' : 'async', 'offsets'),
        st(res.misses.length ? `${res.misses.length} miss${res.misses.length > 1 ? 'es' : ''}` : 'none', 'deadline misses in window'),
        st(S.preemptions(res), 'preemptions'), m > 1 ? st(S.migrations(res).length, 'migrations') : '');
      if (policy === 'PFAIR' && S.deadlineClass(tasks) !== 'implicit') out.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, 'PFAIR is defined for implicit deadlines (D = T); with other deadlines its decisions ignore D.'));
      if (horizon < Om + 2 * P) out.append(el('div', { class: 'muted', style: { fontSize: '13px' } }, `Note: the window [0, ${horizon}) is shorter than O_max + 2P = ${Om + 2 * P}, so the absence of misses here proves nothing (see Ch. 3).`));
      RT.gantt.player(out, res, { start: horizon });
    }
    run();
    math(main);
  }

  function review(chFilter) {
    main.innerHTML = '';
    const queue = RT.ui.shuffle(dueCards(chFilter));
    const total = queue.length;
    const card = el('div', { class: 'card' }, el('div', { class: 'eyebrow' }, 'Spaced repetition'), el('h1', null, 'Flashcard review' + (chFilter ? ` · Chapter ${chFilter}` : '')));
    const stage = el('div');
    card.append(stage);
    main.append(card);
    function next() {
      stage.innerHTML = '';
      if (!queue.length) {
        stage.append(el('p', null, total ? `Done: ${total} card${total > 1 ? 's' : ''} reviewed. Cards come back after growing intervals (1, 2, 4, 8… days), and sooner if you pressed "Again".` : 'Nothing due right now. Come back tomorrow, or study a new chapter.'), el('a', { class: 'btn ghost', href: '#/' }, 'Back to the course map'));
        refreshNav(); return;
      }
      const k = queue.shift();
      const done = total - queue.length - 1;
      stage.append(el('div', { class: 'progress-bar' }, el('div', { style: { width: (100 * done / total) + '%' } })), el('p', { class: 'muted' }, `Card ${done + 1} of ${total} · Chapter ${k.ch}`));
      const back = el('div', { class: 'back', html: k.back, style: { display: 'none' } });
      const fl = el('div', { class: 'card flash' }, el('div', { html: k.front }), back);
      const grades = el('div', { class: 'btn-row', style: { display: 'none', justifyContent: 'center' } });
      [['Again', 0, 'ghost'], ['Good', 1, ''], ['Easy', 2, 'ghost']].forEach(([lbl, g, cls]) => {
        const b = el('button', { class: 'btn ' + cls, type: 'button' }, lbl);
        b.addEventListener('click', () => { RT.store.gradeCard(k.id, g); if (g === 0) queue.push(k); next(); });
        grades.append(b);
      });
      const showBtn = el('button', { class: 'btn', type: 'button' }, 'Show answer');
      showBtn.addEventListener('click', () => { back.style.display = ''; grades.style.display = ''; showBtn.remove(); math(back); });
      stage.append(fl, el('div', { class: 'btn-row', style: { justifyContent: 'center' } }, showBtn), grades);
      math(fl);
    }
    next();
  }

  function settings() {
    main.innerHTML = '';
    const card = el('div', { class: 'card' }, el('h1', null, 'Progress & settings'));
    const st = RT.store.get();
    const rows = flat().filter(available).map(c => {
      const q = RT.store.quiz('ch' + c.id);
      return el('tr', null, el('td', null, `${c.id}. ${c.title}`), el('td', null, Math.round(RT.lesson.chapterProgress(RT.chapters[c.id]) * 100) + '%'), el('td', null, q ? Math.round(q.best * 100) + '%' : '—'), el('td', null, q ? q.attempts : 0));
    });
    card.append(el('table', { class: 'table' }, el('tr', null, el('th', null, 'Chapter'), el('th', null, 'Progress'), el('th', null, 'Best quiz'), el('th', null, 'Attempts')), ...rows));
    // --- syllabus PDF: chosen file (stored in this browser) or typed path/URL ---
    const P = RT.ui.pdf;
    const pdfStatus = el('div', { class: 'info-panel' });
    const pick = el('input', { type: 'file', accept: 'application/pdf,.pdf', style: { display: 'none' } });
    const pickBtn = el('button', { class: 'btn', type: 'button' }, 'Choose your syllabus PDF…');
    const forgetBtn = el('button', { class: 'btn ghost small', type: 'button' }, 'Forget the stored PDF');
    const testBtn = el('button', { class: 'btn ghost small', type: 'button' }, 'Test: open page 23');
    pickBtn.addEventListener('click', () => pick.click());
    pick.addEventListener('change', async () => { const f = pick.files[0]; if (!f) return; try { await P.choose(f); } catch (e) { alert('Could not store the file in this browser: ' + e.message); } showPdf(); });
    forgetBtn.addEventListener('click', async () => { await P.forget(); showPdf(); });
    testBtn.addEventListener('click', () => { const u = RT.ui.pdfUrl(23); if (u) window.open(u, '_blank', 'noopener'); });
    const pdfIn = el('input', { type: 'text', value: P.path(), placeholder: 'file:///C:/Users/you/Downloads/syllabus.pdf  or  https://…', style: { width: '100%', padding: '6px', border: '1px solid var(--border)', borderRadius: '6px', background: 'var(--surface)', color: 'var(--text)' } });
    pdfIn.addEventListener('change', () => { const v = P.normalize(pdfIn.value); pdfIn.value = v; RT.store.setting('pdf', v || undefined); showPdf(); });
    function showPdf() {
      const f = P.file(), p = P.path();
      let msg;
      if (f) msg = `<b style="color:var(--ok)">✓ Using “${f.name}”</b> (${(f.size / 1048576).toFixed(1)} MB), stored in this browser only. Page links open it at the right page.`;
      else if (p && P.pathBlocked()) msg = `<b style="color:var(--bad)">This path cannot be opened from the website.</b> Browsers never let a web page (https://) open a file on your disk (file:///). Use “Choose your syllabus PDF…” above instead. The typed path only works when you open index.html directly from your computer.`;
      else if (p) msg = `<b style="color:var(--ok)">✓ Using the path below.</b> If a link shows an error, check that the file exists at that exact location.`;
      else msg = 'No PDF set yet: page links lead here.';
      pdfStatus.innerHTML = msg;
      forgetBtn.style.display = f ? '' : 'none';
      testBtn.style.display = RT.ui.pdfUrl(23) ? '' : 'none';
    }
    card.append(el('h3', null, 'Syllabus PDF'),
      el('p', { class: 'muted' }, 'The “syllabus p.XX” links can open your own copy of the syllabus at the right page. Choose the PDF once: it is kept in this browser (nothing is uploaded) and used on every visit.'),
      el('div', { class: 'btn-row' }, pickBtn, testBtn, forgetBtn, pick), pdfStatus,
      el('details', null, el('summary', { style: { cursor: 'pointer' } }, 'Or type a path / URL instead'),
        el('p', { class: 'muted', style: { fontSize: '13.5px' } }, 'A file:/// path only works when you open index.html from your disk, not on the website. Typos like “file///” or a plain C:\\… path are corrected automatically. A chosen file (above) takes priority.'), pdfIn));
    P.ready.then(showPdf);
    const exp = el('button', { class: 'btn ghost', type: 'button' }, 'Export progress (.json)');
    exp.addEventListener('click', () => { const a = el('a', { href: URL.createObjectURL(new Blob([RT.store.exportJSON()], { type: 'application/json' })), download: 'rtos-progress.json' }); document.body.append(a); a.click(); a.remove(); });
    const imp = el('input', { type: 'file', accept: '.json', style: { display: 'none' } });
    imp.addEventListener('change', async () => { try { RT.store.importJSON(await imp.files[0].text()); alert('Progress imported.'); route(); } catch (e) { alert('Could not read that file.'); } });
    const impBtn = el('button', { class: 'btn ghost', type: 'button' }, 'Import progress');
    impBtn.addEventListener('click', () => imp.click());
    const rst = el('button', { class: 'btn ghost', type: 'button', style: { color: 'var(--bad)', borderColor: 'var(--bad)' } }, 'Reset all progress');
    rst.addEventListener('click', () => { if (confirm('Erase all progress, quiz scores and flashcard history?')) { RT.store.reset(); route(); } });
    card.append(el('h3', null, 'Backup'), el('p', { class: 'muted' }, 'Progress is saved in this browser only. Export it now and then to keep a copy.'), el('div', { class: 'btn-row' }, exp, impBtn, imp, rst));
    main.append(card);
  }

  function route() {
    const h = location.hash || '#/';
    document.body.classList.remove('nav-open');
    const m = h.match(/^#\/ch\/(\d+)/);
    if (m) chapter(+m[1]);
    else if (h.startsWith('#/sandbox')) sandbox();
    else if (h.startsWith('#/review')) { const c = h.split('/')[2]; review(c ? +c : null); }
    else if (h.startsWith('#/settings')) settings();
    else if (h.startsWith('#/exam')) RT.pages.exam(main);
    else if (h.startsWith('#/reference')) RT.pages.reference(main);
    else if (h.startsWith('#sec-')) { const el2 = document.getElementById(h.slice(1)); if (el2) el2.scrollIntoView(); return; }
    else home();
    refreshNav();
    if (!m) window.scrollTo(0, 0);
  }

  // in-chapter anchors (#sec-…) must not trigger a full re-render
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#sec-"]');
    if (!a) return;
    e.preventDefault();
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  window.addEventListener('hashchange', route);
  document.getElementById('menuBtn').addEventListener('click', () => document.body.classList.toggle('nav-open'));
  const themeBtn = document.getElementById('themeBtn');
  function applyTheme(t) { if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }
  applyTheme(RT.store.setting('theme'));
  themeBtn.addEventListener('click', () => {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark' || (!document.documentElement.getAttribute('data-theme') && matchMedia('(prefers-color-scheme: dark)').matches);
    const t = dark ? 'light' : 'dark'; RT.store.setting('theme', t); applyTheme(t);
  });

  RT.app = { refreshNav, route };
  route();
})();
