/* Editable task-set table: τ_i = (O_i, C_i, D_i, T_i). */
(function () {
  'use strict';
  const { el, taskColor, tex, math } = RT.ui;

  function randomSet(n, U) {
    // UUniFast-like split of U, periods from a harmonic-friendly pool
    const periods = [4, 5, 6, 8, 10, 12, 15, 20];
    let sum = U; const us = [];
    for (let i = 1; i < n; i++) { const next = sum * Math.pow(Math.random(), 1 / (n - i)); us.push(sum - next); sum = next; }
    us.push(sum);
    return us.map(u => {
      const T = periods[Math.floor(Math.random() * periods.length)];
      const C = Math.max(1, Math.min(T, Math.round(u * T)));
      return { O: 0, C, D: T, T };
    });
  }

  /**
   * taskEditor(container, tasks, onChange, opts)
   * opts: {cols: ['O','C','D','T'], max: 6, presets: {label: tasks}, random: true}
   */
  function taskEditor(container, tasks, onChange, opts) {
    opts = opts || {};
    const cols = opts.cols || ['O', 'C', 'D', 'T'];
    const max = opts.max || 6;
    let data = tasks.map(t => Object.assign({ O: 0 }, t));
    const root = el('div');
    const tbl = el('table', { class: 'task-ed' });
    const tools = el('div', { class: 'btn-row' });

    function emit() { onChange(data.map(t => Object.assign({}, t))); }
    function valid(t) { return t.C >= 1 && t.T >= 1 && t.D >= 1 && t.O >= 0; }

    function render() {
      tbl.innerHTML = '';
      tbl.append(el('tr', null, el('th'), ...cols.map(c => el('th', { html: tex(c + '_i') })), el('th', { html: tex('U_i') }), el('th')));
      data.forEach((t, i) => {
        const tr = el('tr', null, el('td', null, el('span', { class: 'sw', style: { background: taskColor(i) } }), el('span', { html: tex('\\tau_' + (i + 1)) })));
        cols.forEach(c => {
          const inp = el('input', { type: 'number', min: c === 'O' ? 0 : 1, max: 999, value: t[c] });
          inp.addEventListener('change', () => {
            const v = Math.round(+inp.value);
            t[c] = isNaN(v) ? t[c] : v;
            if (opts.implicit && c === 'T') t.D = t.T;
            if (!valid(t)) { inp.style.borderColor = 'var(--bad)'; return; }
            inp.style.borderColor = ''; render(); emit();
          });
          tr.append(el('td', null, inp));
        });
        tr.append(el('td', { class: 'mono' }, (t.C / t.T).toFixed(3)));
        const x = el('button', { class: 'x-btn', type: 'button', title: 'Remove task' }, '×');
        x.addEventListener('click', () => { if (data.length > 1) { data.splice(i, 1); render(); emit(); } });
        tr.append(el('td', null, x));
        tbl.append(tr);
      });
    }
    const add = el('button', { class: 'btn ghost small', type: 'button' }, '+ task');
    add.addEventListener('click', () => { if (data.length < max) { data.push({ O: 0, C: 1, D: 10, T: 10 }); render(); emit(); } });
    tools.append(add);
    if (opts.random !== false) {
      const rnd = el('button', { class: 'btn ghost small', type: 'button' }, 'Random set');
      const uSel = el('select', null, ...[0.5, 0.7, 0.8, 0.9, 1.0, 1.1].map(u => el('option', { value: u, selected: u === 0.8 }, 'U ≈ ' + u)));
      rnd.addEventListener('click', () => { data = randomSet(Math.min(max, 3), +uSel.value); render(); emit(); });
      tools.append(rnd, uSel);
    }
    if (opts.presets) {
      const sel = el('select', null, el('option', { value: '' }, 'Load example…'), ...Object.keys(opts.presets).map(k => el('option', { value: k }, k)));
      sel.addEventListener('change', () => { if (!sel.value) return; data = opts.presets[sel.value].map(t => Object.assign({ O: 0 }, t)); sel.value = ''; render(); emit(); });
      tools.append(sel);
    }
    root.append(el('div', { class: 'scroll-x' }, tbl), tools);
    container.append(root);
    render();
    return { set(ts) { data = ts.map(t => Object.assign({ O: 0 }, t)); render(); }, get: () => data };
  }

  RT.taskEditor = taskEditor;
  RT.randomTaskSet = randomSet;
})();
