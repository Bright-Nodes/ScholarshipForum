import { state } from "./state.js";
import { Auth } from "./auth.js";
import { CONFIG } from "../config.js";
import { $, $$ } from "./utils.js";
import { categoryBySlug } from "../features/forum.js";
import { closeMenu } from "../features/header.js";

const Pages = new Map();
function registerPage(name, opts = {}) { Pages.set(name, Object.freeze({ title: name, ...opts })); }

let firstRoute = true;
function route(requested) {
  // SECURITY: the hash is untrusted input. Only lowercase slugs are accepted;
  // anything else falls back to home. #forum-<slug> opens one forum category.
  const raw = typeof requested === 'string' ? requested : currentHashName();
  let name = /^[a-z0-9-]{1,48}$/.test(raw) ? raw : 'home';
  state.forumCat = null;
  if (name.startsWith('forum-')) { const c = categoryBySlug(name.slice(6)); state.forumCat = c ? c.slug : null; name = 'forum'; }
  if (!Pages.has(name)) name = 'home';
  let page = Pages.get(name);
  if (page.feature && !CONFIG.features[page.feature]) { name = 'roadmap'; page = Pages.get(name); }
  if (page.requiresAuth && !Auth.user()) { state.afterLogin = raw; return go('login'); }
  if (page.guestOnly && Auth.user()) return go('account');

  currentRoute = state.forumCat ? 'forum-' + state.forumCat : name;
  $$('.page').forEach(sec => { sec.hidden = sec.dataset.page !== name; });
  $$('#navLinks a:not(.btn)').forEach(a => {
    if (a.getAttribute('href') === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.title = (page.title ? page.title + ' | ' : '') + CONFIG.appName;
  closeMenu();
  if (typeof page.onEnter === 'function') page.onEnter();
  window.scrollTo(0, 0);
  if (!firstRoute) { const h1 = $(`.page[data-page="${name}"] h1`); if (h1) h1.focus({ preventScroll: true }); }
  firstRoute = false;
  Auth.touch();
}
const isSafeRoute = r => typeof r === 'string' && /^[a-z0-9-]{1,48}$/.test(r);
// Navigation never depends on the browser following an href. The page may run inside
// an embedded frame (e.g. the Claude artifact viewer) whose base URL is the outer page,
// where a plain href="#forum" would try to leave the site. So we route in script first,
// then mirror the route into location.hash (best effort) for back/forward and bookmarks.
let currentRoute = null, pendingHash = null;
function currentHashName() {
  try { return decodeURIComponent(String(location.hash || '').replace(/^#/, '')); } catch (e) { return ''; }
}
function go(name) {
  if (!isSafeRoute(name)) name = 'home';
  route(name);
  try {
    if (currentHashName() !== name) { pendingHash = name; location.hash = name; }
  } catch (e) { /* hash not writable in this frame: in-page routing still works */ }
}
function onHashChange() {
  const name = currentHashName();
  if (name === pendingHash) { pendingHash = null; return; }  // our own update
  pendingHash = null;
  if (name !== currentRoute) route(name);                     // back/forward or typed URL
}
// Intercept every in-page link (capture phase, before anything else can act on it).
// Element-level handlers (e.g. remembering where to return after login) still run,
// so the actual navigation is deferred one tick.
window.addEventListener('click', e => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
  if (!a) return;
  e.preventDefault();
  const target = a.getAttribute('href').slice(1);
  if (target === 'main-content') { $('#main-content').focus(); return; }
  if (!target) return;
  setTimeout(() => go(target), 0);
}, true);


export { registerPage, route, go, isSafeRoute, currentRoute, onHashChange };
