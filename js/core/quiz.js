/* Quiz engine.
 * Question kinds:
 *  {id, type:'mcq',   q, options:[...], answer: idx, explain}
 *  {id, type:'multi', q, options:[...], answer: [idx...], explain}      (select all that apply)
 *  {id, type:'tf',    q, answer: true|false, explain}
 *  {id, type:'num',   q, answer: number, tol?: number, unit?, explain}
 *  {id, type:'schedule', q, tasks:[{O,C,D,T}], policy, order?, horizon, explain}   (click the grid)
 */
(function () {
  'use strict';
  const { el, math, shuffle, taskColor } = RT.ui;

  function renderQuestion(q, opts) {
    opts = opts || {};
    const root = el('div', { class: 'q' });
    const head = el('div', { class: 'q-head' }, opts.num != null ? el('span', { class: 'q-num' }, opts.num + '.') : null, el('div', { class: 'q-text', html: q.q }));
    root.append(head);
    const body = el('div');
    root.append(body);
    const fb = el('div');
    root.append(fb);
    let locked = false;
    let api;

    if (q.type === 'mcq' || q.type === 'multi' || q.type === 'tf') {
      const options = q.type === 'tf' ? ['True', 'False'] : q.options;
      const answerSet = q.type === 'tf' ? [q.answer ? 0 : 1] : (q.type === 'multi' ? q.answer : [q.answer]);
      const order = (q.type === 'tf' || q.noShuffle) ? options.map((_, i) => i) : shuffle(options.map((_, i) => i));
      const selected = new Set();
      const rows = order.map(i => {
        const inp = el('input', { type: q.type === 'multi' ? 'checkbox' : 'radio', name: 'q' + (q.id || Math.random()) });
        const row = el('label', { class: 'opt' }, inp, el('span', { html: options[i] }));
        inp.addEventListener('change', () => {
          if (locked) return;
          if (q.type !== 'multi') { selected.clear(); rows.forEach(r => r.row.classList.remove('sel')); }
          if (inp.checked) selected.add(i); else selected.delete(i);
          row.classList.toggle('sel', inp.checked);
        });
        return { i, row, inp };
      });
      body.append(...rows.map(r => r.row));
      api = {
        answered: () => selected.size > 0,
        grade() {
          const ok = selected.size === answerSet.length && answerSet.every(a => selected.has(a));
          rows.forEach(r => {
            r.inp.disabled = true;
            if (answerSet.includes(r.i)) r.row.classList.add('correct');
            else if (selected.has(r.i)) r.row.classList.add('wrong');
          });
          return ok;
        },
      };
    } else if (q.type === 'num') {
      const inp = el('input', { class: 'num-in', type: 'text', inputmode: 'decimal', placeholder: 'your answer' });
      body.append(el('div', { class: 'btn-row' }, inp, q.unit ? el('span', { class: 'muted' }, q.unit) : null));
      api = {
        answered: () => inp.value.trim() !== '',
        grade() {
          inp.disabled = true;
          const v = parseFloat(inp.value.replace(',', '.').replace(/[^\d.\-eE/]/g, ''));
          let val = v;
          if (/^\s*-?\d+\s*\/\s*\d+\s*$/.test(inp.value)) { const [a, b] = inp.value.split('/').map(Number); val = a / b; }
          return Math.abs(val - q.answer) <= (q.tol || 1e-9);
        },
      };
    } else if (q.type === 'schedule') {
      const res = RT.sched.simulate(q.tasks, { policy: q.policy, order: q.order, horizon: q.horizon });
      const n = q.tasks.length, H = q.horizon;
      const pick = new Array(H).fill(-1);
      const table = el('table', { class: 'sched-grid' });
      const thead = el('tr', null, el('th'), ...Array.from({ length: H }, (_, t) => el('th', null, String(t))));
      table.append(el('thead', null, thead));
      const cells = [];
      for (let i = n - 1; i >= 0; i--) {
        const tr = el('tr', null, el('th', { html: RT.ui.tex('\\tau_' + (i + 1)) }));
        cells[i] = [];
        for (let t = 0; t < H; t++) {
          const td = el('td', { style: { '--c': taskColor(i) } });
          td.addEventListener('click', () => {
            if (locked) return;
            pick[t] = pick[t] === i ? -1 : i;
            for (let k = 0; k < n; k++) cells[k][t].classList.toggle('on', pick[t] === k);
          });
          cells[i][t] = td; tr.append(td);
        }
        table.append(tr);
      }
      body.append(el('div', { class: 'muted', style: { fontSize: '14px' } }, 'Click a cell to say which task runs in time unit t (leave a column empty for idle).'), el('div', { class: 'scroll-x' }, table));
      const truth = res.slots.slice(0, H).map(s => (s[0] === null ? -1 : res.jobs[s[0]].task));
      api = {
        answered: () => pick.some(p => p !== -1),
        grade() {
          let ok = true;
          for (let t = 0; t < H; t++) if (pick[t] !== truth[t]) { ok = false; for (let k = 0; k < n; k++) cells[k][t].classList.add('diff'); }
          const g = el('div', { style: { marginTop: '10px' } }, el('div', { class: 'muted', style: { fontSize: '14px' } }, 'Correct schedule:'));
          RT.gantt.draw(g, res, { cut: H });
          body.append(g);
          return ok;
        },
      };
    }

    function finish(ok) {
      locked = true; root.classList.add('locked');
      fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
      fb.innerHTML = `<span class="verdict">${ok ? '✓ Correct.' : '✗ Not quite.'}</span> ` + (q.type === 'num' && !ok ? `Answer: <b>${q.answerText || q.answer}</b>. ` : '') + (q.explain || '');
      math(fb);
    }

    if (opts.immediate) {
      const btn = el('button', { class: 'btn small', type: 'button' }, 'Check');
      btn.addEventListener('click', () => {
        if (!api.answered()) { btn.textContent = 'Answer first'; setTimeout(() => (btn.textContent = 'Check'), 1200); return; }
        const ok = api.grade(); finish(ok); btn.remove();
        if (q.id) RT.store.recordCheck(q.id, ok);
        if (opts.onDone) opts.onDone(ok);
      });
      root.append(el('div', { class: 'btn-row' }, btn));
    }
    math(root);
    return { node: root, answered: () => api.answered(), submit() { const ok = api.grade(); finish(ok); return ok; } };
  }

  /** Full chapter quiz with score + persistence. */
  function renderQuiz(container, questions, chId, title) {
    container.innerHTML = '';
    const qs = questions.map((q, i) => renderQuestion(q, { num: i + 1 }));
    const result = el('div');
    const submit = el('button', { class: 'btn', type: 'button' }, 'Submit quiz');
    const retry = el('button', { class: 'btn ghost', type: 'button', style: { display: 'none' } }, 'Retake (reshuffled)');
    submit.addEventListener('click', () => {
      const unanswered = qs.filter(x => !x.answered()).length;
      if (unanswered && !confirm(`${unanswered} question(s) unanswered. Submit anyway?`)) return;
      let score = 0; const wrong = [];
      qs.forEach((x, i) => { if (x.submit()) score++; else wrong.push(questions[i].id || String(i)); });
      RT.store.recordQuiz(chId, score, qs.length, wrong);
      const pct = Math.round((100 * score) / qs.length);
      result.innerHTML = '';
      result.append(el('div', { class: 'card', style: { textAlign: 'center' } },
        el('div', { class: 'score-big' }, `${score} / ${qs.length}`),
        el('div', null, pct >= 80 ? 'Mastered. This chapter counts as passed (≥ 80%).' : 'Below 80%. Read the explanations, revisit the linked sections, then retake.')));
      submit.style.display = 'none'; retry.style.display = '';
      result.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (RT.app) RT.app.refreshNav();
    });
    retry.addEventListener('click', () => renderQuiz(container, questions, chId, title));
    container.append(...qs.map(x => x.node), el('div', { class: 'btn-row' }, submit, retry), result);
  }

  RT.quiz = { renderQuestion, renderQuiz };
})();
