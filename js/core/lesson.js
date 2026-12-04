/* Renders a chapter: header, sections with typed blocks, worked exercises, quiz. */
(function () {
  'use strict';
  const { el, math, pageLink } = RT.ui;
  RT.widgets = RT.widgets || {};

  function block(b, ctx) {
    if (b.p) return el('p', { class: 'blk', html: b.p });
    if (b.html) return el('div', { class: 'blk', html: b.html });
    if (b.def || b.thm || b.key || b.box) {
      const kind = b.def ? 'def' : b.thm ? 'thm' : b.key ? 'key' : 'think';
      const d = b.def || b.thm || b.key || b.box;
      const box = el('div', { class: 'blk box ' + kind });
      if (d.label) box.append(el('div', { class: 'label' }, d.label, d.page ? ' ' : null, d.page ? pageLink(d.page, 'p.' + d.page) : null));
      box.append(el('div', { html: d.body }));
      return box;
    }
    if (b.think) {
      const box = el('div', { class: 'blk box think' }, el('div', { class: 'label' }, '🎓 Think first'), el('div', { html: b.think.q }));
      const ans = el('div', { class: 'reveal', html: b.think.a, style: { display: 'none' } });
      const btn = el('button', { class: 'btn ghost small', type: 'button' }, 'I have an answer: show the reasoning');
      btn.addEventListener('click', () => { ans.style.display = ''; btn.remove(); math(ans); });
      box.append(el('div', { class: 'btn-row' }, btn), ans);
      return box;
    }
    if (b.proof) {
      const steps = b.proof.steps || b.proof;
      const box = el('div', { class: 'blk box proof' }, el('div', { class: 'label' }, b.proof.label || 'Proof'));
      const list = el('div');
      box.append(list);
      let shown = 0;
      const next = el('button', { class: 'btn ghost small', type: 'button' }, 'Next step');
      const all = el('button', { class: 'btn ghost small', type: 'button' }, 'Show all');
      const row = el('div', { class: 'btn-row' }, next, all);
      function show(k) {
        while (shown < k && shown < steps.length) {
          const st = el('div', { class: 'proof-step' }, el('span', { class: 'n' }, `(${shown + 1})`), el('span', { html: steps[shown] }));
          list.append(st); math(st); shown++;
        }
        if (shown >= steps.length) { row.remove(); box.append(el('div', { class: 'qed' }, '□')); }
      }
      next.addEventListener('click', () => show(shown + 1));
      all.addEventListener('click', () => show(steps.length));
      box.append(row);
      if (b.proof.open) show(steps.length);
      return box;
    }
    if (b.check) {
      const w = el('div', { class: 'blk' }, el('div', { class: 'eyebrow', style: { color: 'var(--think)' } }, 'Check yourself'));
      w.append(RT.quiz.renderQuestion(b.check, { immediate: true }).node);
      return w;
    }
    if (b.widget) {
      const w = el('div', { class: 'widget' });
      if (b.widget.title) w.append(el('div', { class: 'w-title' }, b.widget.title));
      const body = el('div');
      w.append(body);
      const fn = RT.widgets[b.widget.name];
      if (fn) { try { fn(body, b.widget.opts || {}); } catch (e) { body.append(el('pre', null, 'Widget error: ' + e.message)); console.error(e); } }
      else body.append(el('div', { class: 'muted' }, 'Missing widget: ' + b.widget.name));
      if (b.widget.caption) w.append(el('div', { class: 'muted', style: { fontSize: '14px', marginTop: '8px' }, html: b.widget.caption }));
      return w;
    }
    return el('div', null, '');
  }

  function worked(w) {
    const card = el('div', { class: 'blk box key' });
    card.append(el('div', { class: 'label' }, '✎ ' + w.title, w.page ? ' ' : null, w.page ? pageLink(w.page, 'p.' + w.page) : null));
    card.append(el('div', { html: w.problem }));
    const list = el('div');
    card.append(list);
    let k = 0;
    const btn = el('button', { class: 'btn small', type: 'button' }, 'Reveal step 1');
    btn.addEventListener('click', () => {
      const st = el('div', { class: 'proof-step' }, el('span', { class: 'n' }, `Step ${k + 1}`), el('span', { html: w.steps[k] }));
      list.append(st); math(st); k++;
      if (k >= w.steps.length) btn.remove(); else btn.textContent = `Reveal step ${k + 1}`;
    });
    card.append(el('div', { class: 'btn-row' }, btn));
    return card;
  }

  function chapterProgress(ch) {
    if (!ch.sections) return 0;
    const done = ch.sections.filter(s => RT.store.isSection(ch.id + ':' + s.id)).length;
    const q = RT.store.quiz('ch' + ch.id);
    const quizDone = q && q.best >= 0.8 ? 1 : 0;
    return (done + quizDone) / (ch.sections.length + 1);
  }

  function renderChapter(main, ch, meta) {
    RT.store.visit(ch.id);
    main.innerHTML = '';
    const head = el('div', { class: 'card' });
    head.append(el('div', { class: 'eyebrow' }, `Part ${meta.part} · Chapter ${ch.id}`), el('h1', null, ch.title));
    const pills = el('div', { class: 'btn-row' }, pageLink(ch.pages[0], `Syllabus pp. ${ch.pages[0]}–${ch.pages[1]}`), el('span', { class: 'pill' }, `≈ ${ch.minutes} min`), el('span', { class: 'pill' }, `${ch.sections.length} sections · ${ch.quiz.length}-question quiz · ${ch.cards.length} flashcards`));
    head.append(pills);
    if (ch.goals) head.append(el('h3', null, 'After this chapter you can'), el('ul', { class: 'goals' }, ...ch.goals.map(g => el('li', { html: g }))));
    if (ch.prereq) head.append(el('p', { class: 'muted', html: '<b>Prerequisites:</b> ' + ch.prereq }));
    const toc = el('div', { class: 'toc-mini' });
    ch.sections.forEach(s => toc.append(el('a', { href: '#sec-' + s.id.replace(/\./g, '-'), class: RT.store.isSection(ch.id + ':' + s.id) ? 'done' : '' }, `${s.id}  ${s.title}`)));
    toc.append(el('a', { href: '#sec-worked' }, 'Worked exercises'), el('a', { href: '#sec-quiz' }, 'Chapter quiz'));
    head.append(el('h3', null, 'Contents'), toc);
    main.append(head);

    ch.sections.forEach(s => {
      const card = el('section', { class: 'card', id: 'sec-' + s.id.replace(/\./g, '-') });
      card.append(el('div', { class: 'section-head' }, el('h2', null, `${s.id}  ${s.title}`), s.page ? pageLink(s.page) : null));
      s.blocks.forEach(b => card.append(block(b, ch)));
      const key = ch.id + ':' + s.id;
      const on = RT.store.isSection(key);
      const tog = el('label', { class: 'check-done' + (on ? ' on' : '') }, el('input', { type: 'checkbox', checked: on }), 'I understand this section');
      tog.querySelector('input').addEventListener('change', e => { RT.store.setSection(key, e.target.checked); tog.classList.toggle('on', e.target.checked); RT.app.refreshNav(); });
      card.append(el('div', { class: 'done-row' }, tog));
      main.append(card);
    });

    if (ch.worked && ch.worked.length) {
      const card = el('section', { class: 'card', id: 'sec-worked' }, el('h2', null, 'Worked exercises'), el('p', { class: 'muted' }, 'Try each one on paper first, then reveal the solution one step at a time.'));
      ch.worked.forEach(w => card.append(worked(w)));
      main.append(card);
    }

    const qc = el('section', { class: 'card', id: 'sec-quiz' }, el('h2', null, 'Chapter quiz'));
    const prev = RT.store.quiz('ch' + ch.id);
    qc.append(el('p', { class: 'muted' }, 'Pass mark 80%. Options are shuffled on every attempt. ' + (prev ? `Your best so far: ${Math.round(prev.best * 100)}% (${prev.attempts} attempt${prev.attempts > 1 ? 's' : ''}).` : '')));
    const qbody = el('div');
    qc.append(qbody);
    RT.quiz.renderQuiz(qbody, ch.quiz, 'ch' + ch.id);
    main.append(qc);

    const fc = el('section', { class: 'card' }, el('h2', null, 'Flashcards'), el('p', null, `This chapter adds ${ch.cards.length} cards to your spaced-repetition deck. `, el('a', { href: '#/review/' + ch.id }, 'Review them now →')));
    main.append(fc);

    if (meta.prev || meta.next) {
      main.append(el('div', { class: 'btn-row', style: { justifyContent: 'space-between' } },
        meta.prev ? el('a', { class: 'btn ghost', href: '#/ch/' + meta.prev.id }, '← ' + meta.prev.title) : el('span'),
        meta.next ? el('a', { class: 'btn', href: '#/ch/' + meta.next.id }, meta.next.title + ' →') : el('span')));
    }
    math(main);
  }

  RT.lesson = { renderChapter, chapterProgress, block };
})();
