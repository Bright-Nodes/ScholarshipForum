import { h, $, $$, Validate, SecureCrypto, toast, showNotice } from "../core/utils.js";
import { state } from "../core/state.js";
import { Auth } from "../core/auth.js";
import { go, currentRoute } from "../core/router.js";
import { Data } from "../data/api.js";
import { CONFIG } from "../config.js";
import { FORUM_CATEGORIES, CATEGORY_NAMES } from "../data/demo-data.js";
import { Activity } from "./activity.js";
import { fillSelect } from "./filters.js";

// ---- Forum (feature module) ----
const categoryBySlug = slug => FORUM_CATEGORIES.find(c => c.slug === slug) || null;
const categoryByTitle = title => FORUM_CATEGORIES.find(c => c.title === title) || FORUM_CATEGORIES[0];

function relTime(ms) {
  const diff = Date.now() - ms, min = 60000, hr = 60 * min, day = 24 * hr;
  if (diff < min) return 'just now';
  if (diff < hr) return Math.floor(diff / min) + ' min ago';
  if (diff < day) return Math.floor(diff / hr) + ' h ago';
  if (diff < 7 * day) { const d = Math.floor(diff / day); return d + (d === 1 ? ' day ago' : ' days ago'); }
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
function groupReplies(replies) {
  const m = new Map();
  for (const r of replies) { if (!m.has(r.postId)) m.set(r.postId, []); m.get(r.postId).push(r); }
  for (const list of m.values()) list.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  return m;
}
function lastActivity(p, byPost) {
  const r = byPost.get(p.id) || [];
  return r.length ? Math.max(Date.parse(p.date), Date.parse(r[r.length - 1].date)) : Date.parse(p.date);
}
// Thread/post counts are computed from real conversations, not hard-coded.
function categoryStats(posts, byPost) {
  const stats = new Map(FORUM_CATEGORIES.map(c => [c.title, { threads: 0, posts: 0, last: null }]));
  for (const p of posts) {
    const s = stats.get(p.category); if (!s) continue;
    s.threads += 1; s.posts += 1 + (byPost.get(p.id) || []).length;
    const t = lastActivity(p, byPost);
    if (!s.last || t > s.last.time) s.last = { title: p.title, time: t };
  }
  return stats;
}
async function loadForumData() {
  const [posts, replies] = await Promise.all([Data.listPosts(), Data.listReplies()]);
  const ids = new Set(posts.map(p => p.id));
  return { posts, byPost: groupReplies(replies.filter(r => ids.has(r.postId))) };
}

// Two-click confirm for destructive actions (no browser dialogs).
function confirmButton(label, armedLabel, onConfirm) {
  const b = h('button', { class: 'btn small ghost', type: 'button' }, label);
  let t;
  b.addEventListener('click', async () => {
    if (!b.classList.contains('armed')) {
      b.classList.add('armed', 'danger'); b.textContent = armedLabel;
      t = setTimeout(() => { b.classList.remove('armed', 'danger'); b.textContent = label; }, 5000);
      return;
    }
    clearTimeout(t); b.disabled = true; await onConfirm();
  });
  return b;
}

function renderCategoryTable(stats) {
  $('#forumCategories').replaceChildren(h('table', { class: 'forum' },
    h('caption', { class: 'sr-only' }, 'Forum categories. Select a category to read its conversations.'),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Category'), h('th', { scope: 'col', class: 'num' }, 'Threads'), h('th', { scope: 'col', class: 'num hide-sm' }, 'Posts'), h('th', { scope: 'col', class: 'hide-sm' }, 'Last post'))),
    h('tbody', {}, FORUM_CATEGORIES.map(c => {
      const s = stats.get(c.title);
      return h('tr', { class: 'cat-row', onclick: e => { if (!e.target.closest('a')) go('forum-' + c.slug); } },
        h('td', {}, h('a', { class: 'cat-link', href: '#forum-' + c.slug }, c.title, h('span', { class: 'chev', 'aria-hidden': 'true' }, ' →')), h('br'), h('small', {}, c.desc)),
        h('td', { class: 'num' }, String(s.threads)),
        h('td', { class: 'num hide-sm' }, String(s.posts)),
        h('td', { class: 'hide-sm' }, s.last
          ? [h('small', { class: 'last-title' }, s.last.title), h('br'), h('small', {}, relTime(s.last.time))]
          : h('small', {}, 'No conversations yet')));
    }))));
}

function replyItem(r, post, u) {
  const isOP = r.author === post.author && r.uid === post.uid;
  return h('div', { class: 'reply' },
    h('div', { class: 'reply-head' },
      h('span', {}, h('strong', {}, r.author), isOP ? h('span', { class: 'op' }, 'Original poster') : null, ' · ', relTime(Date.parse(r.date))),
      (u && r.uid === u.id) ? confirmButton('Delete', 'Confirm delete', async () => {
        await Data.deleteReply(r.id, u.id); toast('Reply deleted.'); renderForum();
      }) : null),
    h('p', { class: 'post-body' }, r.body));
}

function rememberReturn(p) {
  state.afterLogin = currentRoute || 'forum';
  if (p) { state.openThreads.add(p.id); state.scrollToThread = p.id; }
}

function replyComposer(p, u) {
  if (!u) {
    return h('div', { class: 'reply-guest' }, 'Want to join this conversation? ',
      h('a', { href: '#register', onclick: () => rememberReturn(p) }, 'Register'), ' or ',
      h('a', { href: '#login', onclick: () => rememberReturn(p) }, 'log in'), ' to reply.');
  }
  const taId = 'reply-' + p.id;
  const status = h('span', { class: 'hint', role: 'status' });
  const form = h('form', { class: 'reply-form', novalidate: true },
    h('label', { for: taId, class: 'sr-only' }, 'Your reply to: ' + p.title),
    h('textarea', { id: taId, name: 'body', maxlength: String(CONFIG.limits.reply), placeholder: 'Write a reply…', required: true }),
    h('div', { class: 'hp', 'aria-hidden': 'true' }, h('input', { name: 'website', tabindex: '-1', autocomplete: 'off' })),
    h('div', { class: 'reply-actions' }, status, h('button', { class: 'btn small primary', type: 'submit' }, 'Reply')));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(form);
    if (fd.get('website')) return; // honeypot
    const user = Auth.user();
    if (!user) { rememberReturn(p); return go('login'); }
    const body = Validate.text(fd.get('body'), CONFIG.limits.reply, true);
    status.classList.add('err');
    if (body.length < 2) { status.textContent = 'Write a reply first.'; return; }
    const wait = CONFIG.security.postCooldownMs - (Date.now() - state.lastPostAt);
    if (wait > 0) { status.textContent = `Please wait ${Math.ceil(wait / 1000)} seconds before posting again.`; return; }
    await Data.addReply({ id: 'r_' + SecureCrypto.randomHex(8), postId: p.id, body, author: user.name, uid: user.id, date: new Date().toISOString() });
    state.lastPostAt = Date.now();
    await Activity.log('forum', p.id, 'replied', p.title, p.category);
    toast('Reply posted.');
    await renderForum();
    const ta = document.getElementById(taId); if (ta) ta.focus();
  });
  return form;
}

function threadCard(p, byPost, showCategory) {
  const u = Auth.user();
  const replies = byPost.get(p.id) || [];
  const open = state.openThreads.has(p.id);
  const convId = 'conv-' + p.id;
  const cat = categoryByTitle(p.category);
  const n = replies.length;
  const ownActions = (u && p.uid === u.id)
    ? confirmButton('Delete', 'Confirm delete', async () => {
        await Data.deletePost(p.id, u.id); await Data.deleteRepliesByPost(p.id);
        await Activity.log('forum', p.id, 'deleted', p.title, p.category);
        state.openThreads.delete(p.id); toast('Conversation deleted.'); renderForum();
      })
    : (CONFIG.features.activityHistory ? h('button', { class: 'btn small' + (Activity.helpful.has(p.id) ? ' saved' : ' ghost'), type: 'button', 'aria-pressed': String(Activity.helpful.has(p.id)),
        onclick: async () => { await Activity.toggleHelpful(p); if (Auth.user()) renderForum(); } }, Activity.helpful.has(p.id) ? '👍 Helpful' : '👍 Mark helpful') : null);
  return h('article', { class: 'card thread' + (open ? ' open' : ''), id: 'thread-' + p.id },
    h('div', { class: 'tags' },
      showCategory ? h('a', { class: 'tag tag-link', href: '#forum-' + cat.slug }, p.category) : null,
      p.sample ? h('span', { class: 'tag planned' }, 'Sample') : null,
      (u && p.uid === u.id) ? h('span', { class: 'tag live' }, 'Your post') : null),
    h('h3', {}, p.title),
    h('p', { class: 'post-body' + (open ? '' : ' clamp') }, p.body),
    h('div', { class: 'post-foot' },
      h('span', {}, 'Started by ', h('strong', {}, p.author), ' · ', relTime(Date.parse(p.date)),
        n ? ` · last reply ${relTime(Date.parse(replies[n - 1].date))}` : ''),
      ownActions),
    h('button', { class: 'linkbtn', type: 'button', 'aria-expanded': String(open), 'aria-controls': convId, onclick: () => toggleThread(p) },
      open ? 'Hide conversation' : (n ? `View conversation (${n} ${n === 1 ? 'reply' : 'replies'})` : 'View conversation · be the first to reply')),
    open ? h('div', { class: 'conversation', id: convId },
      n ? replies.map(r => replyItem(r, p, u)) : h('p', { class: 'muted' }, 'No replies yet.'),
      replyComposer(p, u)) : null);
}

async function toggleThread(p) {
  const opening = !state.openThreads.has(p.id);
  if (opening) { state.openThreads.add(p.id); await Activity.log('forum', p.id, 'read', p.title, p.category); }
  else state.openThreads.delete(p.id);
  await renderForum();
  const btn = $(`#thread-${CSS.escape(p.id)} .linkbtn`); if (btn) btn.focus();
}
function openThread(p) {
  state.openThreads.add(p.id); state.scrollToThread = p.id;
  go('forum-' + categoryByTitle(p.category).slug);
}

function emptyCategory(cat, u) {
  const icon = h('div', { class: 'icon', 'aria-hidden': 'true' });
  icon.append(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
  const svg = icon.firstChild;
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', '#b86e06'); svg.setAttribute('stroke-width', '2');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', 'M4 5h16v11H8l-4 4zM12 8v5M9.5 10.5h5'); svg.append(path);
  if (!u) {
    return h('div', { class: 'card empty-cta' }, icon,
      h('h3', {}, `No conversations in ${cat.title} yet`),
      h('p', {}, 'Be the first to start one. Create a free account and you’ll come straight back here to begin the conversation.'),
      h('div', { class: 'cta-row' },
        h('a', { class: 'btn primary', href: '#register', onclick: () => { rememberReturn(); state.composeIntent = true; } }, 'Register to start the conversation'),
        h('a', { class: 'btn ghost', href: '#login', onclick: () => { rememberReturn(); state.composeIntent = true; } }, 'I already have an account')));
  }
  return h('div', { class: 'card empty-cta' }, icon,
    h('h3', {}, `No conversations in ${cat.title} yet`),
    h('p', {}, 'Start the first one. Ask a question or share an experience, and other members can reply.'),
    h('div', { class: 'cta-row' }, h('button', { class: 'btn primary', type: 'button', onclick: focusComposer }, 'Start the conversation')));
}
function focusComposer() {
  const card = $('#composerCard');
  if (card.scrollIntoView) card.scrollIntoView({ block: 'start' });
  $('#pTitle').focus({ preventScroll: true });
}

async function renderForum() {
  const u = Auth.user();
  const cat = state.forumCat ? categoryBySlug(state.forumCat) : null;
  const { posts, byPost } = await loadForumData();
  const stats = categoryStats(posts, byPost);

  $('#forumIndex').hidden = !!cat;
  $('#forumCategoryView').hidden = !cat;
  $('#forumCrumbs').hidden = !cat;
  $('#catStats').hidden = !cat;
  (cat ? $('#composerSlotCat') : $('#composerSlotIndex')).append($('#composerCard'));
  $('#postGuestNote').hidden = !!u;

  if (cat) {
    const s = stats.get(cat.title);
    $('#crumbCat').textContent = cat.title;
    $('#forumEyebrow').textContent = 'Forum category';
    $('#forumTitle').textContent = cat.title;
    $('#forumLead').textContent = cat.desc + ' Anyone can read; members can start conversations and reply.';
    $('#catStats').replaceChildren(
      h('span', {}, h('strong', {}, String(s.threads)), s.threads === 1 ? ' conversation' : ' conversations'),
      h('span', {}, h('strong', {}, String(s.posts)), s.posts === 1 ? ' post' : ' posts'),
      h('span', {}, s.last ? 'Last activity ' + relTime(s.last.time) : 'No activity yet'));
    $('#composerHeading').textContent = 'Start a conversation';
    $('#pCategory').value = cat.title;
    $('#catJump').value = cat.slug;
    document.title = `${cat.title} | Forum | ${CONFIG.appName}`;
    const threads = posts.filter(p => p.category === cat.title).sort((a, b) => lastActivity(b, byPost) - lastActivity(a, byPost));
    $('#catThreadsSub').textContent = threads.length ? 'Most recently active first. Select a conversation to read the replies.' : '';
    $('#categoryThreads').replaceChildren(...(threads.length ? threads.map(p => threadCard(p, byPost, false)) : [emptyCategory(cat, u)]));
  } else {
    $('#forumEyebrow').textContent = 'Community';
    $('#forumTitle').textContent = 'Bright Nodes forum';
    $('#forumLead').textContent = 'Discuss scholarships, admissions, study destinations, fellowships and student life. Pick a category to read its conversations. Anyone can browse; members can post and reply.';
    $('#composerHeading').textContent = 'Start a discussion';
    renderCategoryTable(stats);
    const filter = $('#postFilter').value;
    const latest = posts.filter(p => !filter || p.category === filter).sort((a, b) => lastActivity(b, byPost) - lastActivity(a, byPost)).slice(0, 8);
    $('#communityPosts').replaceChildren(...(latest.length ? latest.map(p => threadCard(p, byPost, true))
      : [h('div', { class: 'card empty' }, 'No discussions in this category yet. ', h('a', { href: '#forum-' + (categoryByTitle(filter) || FORUM_CATEGORIES[0]).slug }, h('strong', {}, 'Open the category')))]));
  }

  if (state.scrollToThread) {
    const el = document.getElementById('thread-' + state.scrollToThread);
    state.scrollToThread = null;
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
  }
  if (state.composeIntent && u) { state.composeIntent = false; focusComposer(); }
}

function bindForum() {
  fillSelect($('#pCategory'), CATEGORY_NAMES);
  fillSelect($('#postFilter'), CATEGORY_NAMES);
  FORUM_CATEGORIES.forEach(c => $('#catJump').append(h('option', { value: c.slug }, c.title)));
  $('#catJump').addEventListener('change', e => { if (categoryBySlug(e.target.value)) go('forum-' + e.target.value); });
  $('#postFilter').addEventListener('change', renderForum);
  $$('[data-compose-intent]').forEach(a => a.addEventListener('click', () => { rememberReturn(); state.composeIntent = true; }));
  const counter = (input, out, max) => { const f = () => { out.textContent = `${input.value.length}/${max}`; }; input.addEventListener('input', f); f(); };
  counter($('#pTitle'), $('#pTitleCount'), CONFIG.limits.title);
  counter($('#pBody'), $('#pBodyCount'), CONFIG.limits.body);
  $('#threadForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, msg = $('#postMsg');
    const u = Auth.user();
    if (!u) { rememberReturn(); state.composeIntent = true; toast('Log in or register to post. Your draft is kept.'); return go('login'); }
    const fd = new FormData(form);
    if (fd.get('website')) return; // honeypot tripped: silently drop
    const category = String(fd.get('category'));
    const title = Validate.text(fd.get('title'), CONFIG.limits.title);
    const body = Validate.text(fd.get('body'), CONFIG.limits.body, true);
    $('#pTitle').setAttribute('aria-invalid', String(title.length < 5));
    $('#pBody').setAttribute('aria-invalid', String(body.length < 10));
    if (!Validate.oneOf(category, CATEGORY_NAMES)) return showNotice(msg, 'Choose a valid category.', true);
    if (title.length < 5) return showNotice(msg, 'Titles need at least 5 characters.', true);
    if (body.length < 10) return showNotice(msg, 'Messages need at least 10 characters.', true);
    const wait = CONFIG.security.postCooldownMs - (Date.now() - state.lastPostAt);
    if (wait > 0) return showNotice(msg, `Please wait ${Math.ceil(wait / 1000)} seconds before posting again.`, true);
    const postId = 'p_' + SecureCrypto.randomHex(8);
    await Data.addPost({ id: postId, category, title, body, author: u.name, uid: u.id, date: new Date().toISOString() });
    await Activity.log('forum', postId, 'posted', title, category);
    state.lastPostAt = Date.now();
    form.reset();
    $('#pTitle').dispatchEvent(new Event('input')); $('#pBody').dispatchEvent(new Event('input'));
    msg.hidden = true;
    toast('Your conversation is live.');
    state.openThreads.add(postId); state.scrollToThread = postId;
    const slug = categoryByTitle(category).slug;
    if (state.forumCat === slug) renderForum(); else go('forum-' + slug);
  });
}


export { categoryBySlug, openThread, renderForum, bindForum };
