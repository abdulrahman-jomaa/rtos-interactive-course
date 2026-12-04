/* Progress store: localStorage (wrapped in try/catch) + JSON export/import. */
(function () {
  'use strict';
  window.RT = window.RT || {};
  const KEY = 'rtos-course-v1';
  let mem = null;

  function blank() { return { sections: {}, checks: {}, quizzes: {}, cards: {}, settings: {}, visited: {} }; }
  function load() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY)) || blank(); } catch (e) { mem = blank(); }
    const b = blank();
    for (const k in b) if (!mem[k]) mem[k] = b[k];
    return mem;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* storage unavailable: progress lives for this tab only */ } }

  const DAY = 86400000;
  const INTERVALS = [0, 1, 2, 4, 8, 16, 32, 64]; // days per Leitner box

  RT.store = {
    get: load,
    save,
    isSection(id) { return !!load().sections[id]; },
    setSection(id, v) { load().sections[id] = v ? Date.now() : undefined; if (!v) delete mem.sections[id]; save(); },
    recordCheck(id, ok) { const c = load().checks; c[id] = { ok, at: Date.now(), tries: ((c[id] && c[id].tries) || 0) + 1 }; save(); },
    recordQuiz(ch, score, total, wrongIds) {
      const q = load().quizzes; const prev = q[ch] || { best: 0, attempts: 0, wrong: {} };
      prev.attempts += 1; prev.last = score / total; prev.best = Math.max(prev.best, score / total); prev.at = Date.now();
      wrongIds.forEach(id => { prev.wrong[id] = (prev.wrong[id] || 0) + 1; });
      q[ch] = prev; save();
    },
    quiz(ch) { return load().quizzes[ch]; },
    visit(ch) { load().visited[ch] = Date.now(); mem.lastChapter = ch; save(); },
    card(id) { return load().cards[id]; },
    gradeCard(id, grade) { // grade: 0 again, 1 good, 2 easy
      const c = load().cards[id] || { box: 0 };
      if (grade === 0) { c.box = 0; c.due = Date.now() + 5 * 60000; }
      else { c.box = Math.min(INTERVALS.length - 1, c.box + grade); c.due = Date.now() + INTERVALS[c.box] * DAY; }
      c.seen = (c.seen || 0) + 1; mem.cards[id] = c; save();
    },
    isDue(id) { const c = load().cards[id]; return !c || c.due <= Date.now(); },
    setting(k, v) { const s = load().settings; if (v === undefined) return s[k]; s[k] = v; save(); },
    exportJSON() { return JSON.stringify(load(), null, 1); },
    importJSON(txt) { const d = JSON.parse(txt); mem = Object.assign(blank(), d); save(); },
    reset() { mem = blank(); save(); },
  };
})();
