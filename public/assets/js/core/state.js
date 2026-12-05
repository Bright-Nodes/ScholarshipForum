
const state = {
  scholarships: [],
  filters: { q: '', country: '', level: '', funding: '', sort: 'deadline', openOnly: true },
  saved: new Set(),
  afterLogin: null,
  lastPostAt: 0,
  forumCat: null,          // slug of the open forum category, or null for the index
  openThreads: new Set(),  // conversations currently expanded
  scrollToThread: null,
  composeIntent: false     // return a guest to the composer after login/register
};


export { state };
