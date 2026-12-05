
/* =====================================================================
   1. CONFIG: feature flags and security settings.
   Switch on a planned feature by setting its flag and registering its module.
   ===================================================================== */
const CONFIG = Object.freeze({
  appName: 'Bright Nodes',
  version: '0.2.0-prototype',
  features: Object.freeze({
    scholarships: true,
    forum: true,
    savedScholarships: true,
    activityHistory: true,
    deadlineAlerts: false,
    learningPaths: false,
    aiMatching: false,
    mentorship: false,
    multiLanguage: false
  }),
  security: Object.freeze({
    pbkdf2Iterations: 210000,
    sessionIdleMs: 30 * 60 * 1000,
    maxLoginAttempts: 5,
    lockoutMs: 60 * 1000,
    postCooldownMs: 20 * 1000,
    maxStoredPosts: 200,
    maxActivityEvents: 500,
    maxStoredReplies: 1000,
    viewDedupeMs: 10 * 60 * 1000
  }),
  limits: Object.freeze({ name: 60, email: 254, password: 128, title: 120, body: 2000, reply: 1000, search: 80 })
});


export { CONFIG };
