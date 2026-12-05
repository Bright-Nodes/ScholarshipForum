import { Validate, $, h, daysLeft, fmtDate, toast } from "../core/utils.js";
import { Auth } from "../core/auth.js";
import { state } from "../core/state.js";
import { CONFIG } from "../config.js";
import { Data } from "../data/api.js";
import { go } from "../core/router.js";
import { setFilters } from "./filters.js";
import { openThread } from "./forum.js";

// ---- Activity history (feature module) ----
// Private, per-member log of interactions with scholarships and forum posts.
// Production: write these events to an append-only table keyed by user id.
const ACTIONS = Object.freeze({
  viewed: 'Viewed details', saved: 'Saved', unsaved: 'Removed from saved',
  posted: 'Posted', replied: 'Replied', read: 'Read conversation', deleted: 'Deleted post', helpful: 'Marked helpful', unhelpful: 'Removed helpful mark'
});
const KINDS = Object.freeze(['scholarship', 'forum']);
const Activity = {
  prefs: { trackActivity: true },
  helpful: new Set(),
  sanitize(e) {
    if (!e || typeof e !== 'object') return null;
    const ev = { kind: String(e.kind), ref: Validate.text(e.ref, 40), action: String(e.action),
                 title: Validate.text(e.title, CONFIG.limits.title), extra: Validate.text(e.extra, 60), at: Validate.text(e.at, 40) };
    if (!KINDS.includes(ev.kind) || !ev.ref || !(ev.action in ACTIONS) || Number.isNaN(Date.parse(ev.at))) return null;
    return ev;
  },
  async load() {
    const u = Auth.user();
    this.prefs = u ? await Data.getPrefs(u.id) : { trackActivity: true };
    this.helpful = new Set(u ? await Data.getHelpful(u.id) : []);
  },
  async events() {
    const u = Auth.user(); if (!u) return [];
    return (await Data.getActivity(u.id)).map(e => this.sanitize(e)).filter(Boolean);
  },
  async log(kind, ref, action, title, extra = '') {
    const u = Auth.user();
    if (!u || !CONFIG.features.activityHistory || !this.prefs.trackActivity) return;
    const ev = this.sanitize({ kind, ref, action, title, extra, at: new Date().toISOString() });
    if (!ev) return;
    const list = await this.events();
    const last = list[list.length - 1];
    if ((action === 'viewed' || action === 'read') && last && last.ref === ref && last.action === action && Date.now() - Date.parse(last.at) < CONFIG.security.viewDedupeMs) return;
    list.push(ev);
    await Data.setActivity(u.id, list.slice(-CONFIG.security.maxActivityEvents));
  },
  async toggleHelpful(post) {
    const u = Auth.user();
    if (!u) { state.afterLogin = 'forum'; toast('Log in to mark posts as helpful.'); return go('login'); }
    const marked = !this.helpful.has(post.id);
    if (marked) this.helpful.add(post.id); else this.helpful.delete(post.id);
    await Data.setHelpful(u.id, [...this.helpful]);
    await this.log('forum', post.id, marked ? 'helpful' : 'unhelpful', post.title, post.category);
  }
};

// Collapse the raw event log into one entry per scholarship / post, newest first.
function groupActivity(events) {
  const map = new Map();
  for (const e of events) {
    const key = e.kind + ':' + e.ref;
    if (!map.has(key)) map.set(key, { kind: e.kind, ref: e.ref, title: e.title, extra: e.extra, history: [] });
    const g = map.get(key);
    g.history.push(e); g.title = e.title || g.title; g.extra = e.extra || g.extra;
  }
  return [...map.values()].map(g => { g.history.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)); g.last = g.history[0]; return g; })
    .sort((a, b) => Date.parse(b.last.at) - Date.parse(a.last.at));
}
const fmtDateTime = iso => new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

async function renderActivity() {
  const u = Auth.user(); if (!u) return;
  $('#aTrack').checked = Activity.prefs.trackActivity;
  const q = Validate.text($('#aQ').value, CONFIG.limits.search).toLowerCase();
  const type = $('#aType').value, action = $('#aAction').value;
  const posts = await Data.listPosts();
  const postById = new Map(posts.map(p => [p.id, p]));
  const all = groupActivity(await Activity.events());
  const items = all.filter(g =>
    (!type || g.kind === type) &&
    (!action || g.history.some(e => e.action === action)) &&
    (!q || (g.title + ' ' + g.extra).toLowerCase().includes(q)));
  $('#activityCount').textContent = String(items.length);
  $('#activitySummary').textContent = all.length
    ? `${all.filter(g => g.kind === 'scholarship').length} scholarships · ${all.filter(g => g.kind === 'forum').length} forum discussions`
    : '';

  const cards = items.map(g => {
    let status = null, meta = [], actions = [];
    if (g.kind === 'scholarship') {
      const s = state.scholarships.find(x => x.id === g.ref);
      if (s) {
        const dl = daysLeft(s.deadline);
        status = state.saved.has(s.id) ? h('span', { class: 'tag live' }, 'Saved')
               : dl < 0 ? h('span', { class: 'tag' }, 'Closed') : h('span', { class: 'tag funding' }, 'Open');
        meta = [s.org, s.funding, 'Deadline: ' + fmtDate(s.deadline)];
        actions.push(
          h('button', { class: 'btn small ghost', type: 'button', onclick: () => { setFilters({ q: s.title, country: '', level: '', funding: '', openOnly: false }); go('explore'); } }, 'Open in directory'),
          CONFIG.features.savedScholarships ? h('button', { class: 'btn small' + (state.saved.has(s.id) ? ' saved' : ' ghost'), type: 'button', 'aria-pressed': String(state.saved.has(s.id)), dataset: { save: s.id } }, state.saved.has(s.id) ? '★ Saved' : '☆ Save') : null);
      } else {
        status = h('span', { class: 'tag' }, 'No longer listed');
      }
    } else {
      const p = postById.get(g.ref);
      status = !p ? h('span', { class: 'tag' }, 'Deleted')
             : p.uid === u.id ? h('span', { class: 'tag live' }, 'Your post')
             : Activity.helpful.has(p.id) ? h('span', { class: 'tag funding' }, 'Marked helpful') : null;
      meta = [g.extra || (p && p.category) || 'Forum'];
      if (p) actions.push(h('button', { class: 'btn small ghost', type: 'button', onclick: () => openThread(p) }, 'Open conversation'));
    }
    return h('article', { class: 'card activity-item' },
      h('div', { class: 'tags' }, h('span', { class: 'tag ' + (g.kind === 'forum' ? 'planned' : '') }, g.kind === 'forum' ? 'Forum discussion' : 'Scholarship / funding'), status),
      h('h3', {}, g.title || '(untitled)'),
      h('div', { class: 'meta' }, meta.map(m => h('span', {}, m))),
      h('p', { class: 'last-action' }, h('strong', {}, ACTIONS[g.last.action]), ' · ', fmtDateTime(g.last.at)),
      h('details', {}, h('summary', {}, `Full history (${g.history.length})`),
        h('ul', { class: 'history' }, g.history.map(e => h('li', {}, h('span', {}, ACTIONS[e.action]), h('time', { datetime: e.at }, fmtDateTime(e.at)))))),
      actions.length ? h('div', { class: 'item-actions' }, actions) : null);
  });
  $('#activityList').replaceChildren(...(cards.length ? cards : [h('div', { class: 'card empty' },
    all.length ? 'Nothing matches these filters.' : 'No activity yet. Open a scholarship’s details, save one, or join a forum discussion, and it will show up here.')]));
  resetClearBtn();
}
let clearTimer;
function resetClearBtn() { const b = $('#aClear'); b.classList.remove('armed'); b.textContent = 'Clear history'; clearTimeout(clearTimer); }
function bindActivity() {
  let t;
  $('#activityFilters').addEventListener('input', () => { clearTimeout(t); t = setTimeout(renderActivity, 120); });
  $('#activityFilters').addEventListener('submit', e => { e.preventDefault(); renderActivity(); });
  $('#aTrack').addEventListener('change', async e => {
    const u = Auth.user(); if (!u) return;
    Activity.prefs.trackActivity = e.target.checked;
    await Data.setPrefs(u.id, Activity.prefs);
    toast(e.target.checked ? 'Activity recording is on.' : 'Activity recording is paused. Existing history is kept.');
  });
  $('#aClear').addEventListener('click', async () => {
    const b = $('#aClear'), u = Auth.user(); if (!u) return;
    if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Click again to clear'; clearTimer = setTimeout(resetClearBtn, 6000); return; }
    await Data.clearActivity(u.id);
    toast('Your activity history has been cleared.');
    renderActivity();
  });
}


export { Activity, groupActivity, renderActivity, bindActivity };
