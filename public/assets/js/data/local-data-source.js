import { Validate, Store } from "../core/utils.js";
import { CONFIG } from "../config.js";
import { CATEGORY_NAMES, SCHOLARSHIPS, FORUM_CATEGORIES, SAMPLE_POSTS, SAMPLE_REPLIES } from "./demo-data.js";

/* =====================================================================
   4. DATA SOURCE: async interface, swap LocalDataSource for an API client
   with the same methods (e.g. fetch('/api/scholarships')) when a backend exists.
   ===================================================================== */
function sanitizeReply(r) {
  if (!r || typeof r !== 'object') return null;
  const reply = {
    id: Validate.text(r.id, 40), postId: Validate.text(r.postId, 40),
    body: Validate.text(r.body, CONFIG.limits.reply, true), author: Validate.text(r.author, CONFIG.limits.name),
    uid: typeof r.uid === 'string' ? Validate.text(r.uid, 40) : null, date: Validate.text(r.date, 40)
  };
  if (!reply.id || !reply.postId || !reply.body || Number.isNaN(Date.parse(reply.date))) return null;
  return reply;
}
function sanitizePost(p) {
  if (!p || typeof p !== 'object') return null;
  const post = {
    id: Validate.text(p.id, 40),
    category: Validate.text(p.category, 60),
    title: Validate.text(p.title, CONFIG.limits.title),
    body: Validate.text(p.body, CONFIG.limits.body, true),
    author: Validate.text(p.author, CONFIG.limits.name),
    uid: typeof p.uid === 'string' ? Validate.text(p.uid, 40) : null,
    date: Validate.text(p.date, 40)
  };
  if (!post.id || !post.title || !post.body || !Validate.oneOf(post.category, CATEGORY_NAMES)) return null;
  if (Number.isNaN(Date.parse(post.date))) return null;
  return post;
}

const LocalDataSource = {
  async listScholarships() { return SCHOLARSHIPS; },
  async listForumCategories() { return FORUM_CATEGORIES; },
  async listPosts() {
    const stored = Store.get('posts', []);
    const clean = Array.isArray(stored) ? stored.map(sanitizePost).filter(Boolean) : [];
    return [...clean, ...SAMPLE_POSTS].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  },
  async addPost(post) {
    const stored = Store.get('posts', []);
    const list = Array.isArray(stored) ? stored : [];
    list.push(post);
    Store.set('posts', list.slice(-CONFIG.security.maxStoredPosts));
  },
  async deletePost(id, uid) {
    const stored = Store.get('posts', []);
    if (!Array.isArray(stored)) return;
    Store.set('posts', stored.filter(p => !(p && p.id === id && p.uid === uid)));
  },
  async listReplies() {
    const stored = Store.get('replies', []);
    const clean = Array.isArray(stored) ? stored.map(sanitizeReply).filter(Boolean) : [];
    return [...SAMPLE_REPLIES, ...clean];
  },
  async addReply(reply) {
    const stored = Store.get('replies', []);
    const list = Array.isArray(stored) ? stored : [];
    list.push(reply);
    Store.set('replies', list.slice(-CONFIG.security.maxStoredReplies));
  },
  async deleteReply(id, uid) {
    const stored = Store.get('replies', []);
    if (Array.isArray(stored)) Store.set('replies', stored.filter(r => !(r && r.id === id && r.uid === uid)));
  },
  async deleteRepliesByPost(postId) {
    const stored = Store.get('replies', []);
    if (Array.isArray(stored)) Store.set('replies', stored.filter(r => r && r.postId !== postId));
  },
  async deleteRepliesByUser(uid) {
    const stored = Store.get('replies', []);
    if (Array.isArray(stored)) Store.set('replies', stored.filter(r => r && r.uid !== uid));
  },
  async deletePostsByUser(uid) {
    const stored = Store.get('posts', []);
    if (Array.isArray(stored)) Store.set('posts', stored.filter(p => p && p.uid !== uid));
  },
  async getUsers() { const u = Store.get('users', []); return Array.isArray(u) ? u : []; },
  async saveUsers(users) { Store.set('users', users); },
  async getSaved(uid) { const s = Store.get('saved:' + uid, []); return Array.isArray(s) ? s.filter(id => typeof id === 'string') : []; },
  async setSaved(uid, ids) { Store.set('saved:' + uid, ids); },
  async clearSaved(uid) { Store.remove('saved:' + uid); },
  async getActivity(uid) { const a = Store.get('activity:' + uid, []); return Array.isArray(a) ? a : []; },
  async setActivity(uid, events) { Store.set('activity:' + uid, events); },
  async clearActivity(uid) { Store.remove('activity:' + uid); },
  async getHelpful(uid) { const s = Store.get('helpful:' + uid, []); return Array.isArray(s) ? s.filter(id => typeof id === 'string') : []; },
  async setHelpful(uid, ids) { Store.set('helpful:' + uid, ids); },
  async getPrefs(uid) { const p = Store.get('prefs:' + uid, {}); return (p && typeof p === 'object') ? { trackActivity: p.trackActivity !== false } : { trackActivity: true }; },
  async setPrefs(uid, prefs) { Store.set('prefs:' + uid, { trackActivity: !!prefs.trackActivity }); },
  async clearUserExtras(uid) { ['activity:', 'helpful:', 'prefs:'].forEach(k => Store.remove(k + uid)); }
};

export { LocalDataSource };
