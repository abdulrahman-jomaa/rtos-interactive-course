/* Course map. A chapter is available when content/chNN.js has registered RT.chapters[id]. */
(function () {
  window.RT = window.RT || {};
  RT.chapters = RT.chapters || {};
  RT.course = [
    { part: 'II', title: 'Uniprocessor scheduling', chapters: [
      { id: 2, title: 'Introduction to real-time systems', pages: [7, 22], module: 1 },
      { id: 3, title: 'Fixed Task Priority (FTP) assignment', pages: [23, 40], module: 2 },
      { id: 4, title: 'Fixed Job Priority (FJP): EDF', pages: [41, 46], module: 3 },
      { id: 5, title: 'Dynamic Priority (DP): LLF', pages: [47, 48], module: 3 },
    ] },
    { part: 'III', title: 'Multiprocessor scheduling', chapters: [
      { id: 6, title: 'Introduction & motivation', pages: [51, 56], module: 4 },
      { id: 7, title: 'Partitioning', pages: [57, 60], module: 4 },
      { id: 8, title: 'Global scheduling', pages: [61, 68], module: 4 },
    ] },
    { part: 'IV', title: 'Parallel algorithms', chapters: [
      { id: 9, title: 'Parallel algorithms', pages: [71, 76], module: 5 },
    ] },
    { part: 'V', title: 'Concurrency', chapters: [
      { id: 10, title: 'Introduction to concurrency', pages: [79, 82], module: 6 },
      { id: 11, title: 'Critical sections with 2 processes', pages: [83, 88], module: 6 },
      { id: 12, title: 'Critical sections with N processes', pages: [89, 90], module: 6 },
      { id: 13, title: 'Semaphores', pages: [91, 96], module: 6 },
      { id: 14, title: 'Distributed algorithms', pages: [97, 108], module: 7 },
    ] },
  ];
})();
