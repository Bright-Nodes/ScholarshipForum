import { registerPage, route, currentRoute, onHashChange } from "./core/router.js";
import { $, on, Store } from "./core/utils.js";
import { CONFIG } from "./config.js";
import { state } from "./core/state.js";
import { Auth } from "./core/auth.js";
import { Data } from "./data/api.js";
import { renderAuthArea } from "./features/header.js";
import { Saved } from "./features/saved.js";
import { Activity, renderActivity, bindActivity } from "./features/activity.js";
import { syncFilterControls, renderExplore, bindFilters } from "./features/filters.js";
import { renderHome, renderCountries } from "./features/home.js";
import { renderForum, bindForum } from "./features/forum.js";
import { renderRoadmap } from "./features/roadmap.js";
import { bindAuthForms } from "./features/auth-forms.js";
import { renderAccount, bindAccount } from "./features/account.js";

/* =====================================================================
   8. PAGE REGISTRY & BOOT
   ===================================================================== */
registerPage('home', { title: 'Scholarships, Learning & Student Community', onEnter: renderHome });
registerPage('explore', { title: 'Explore Scholarships', feature: 'scholarships', onEnter: () => { syncFilterControls(); renderExplore(); } });
registerPage('countries', { title: 'Scholarships by Country', feature: 'scholarships', onEnter: renderCountries });
registerPage('forum', { title: 'Forum', feature: 'forum', onEnter: renderForum });
registerPage('roadmap', { title: 'Roadmap', onEnter: renderRoadmap });
registerPage('about', { title: 'About' });
registerPage('login', { title: 'Log in', guestOnly: true, onEnter: () => { $('#loginMsg').hidden = true; } });
registerPage('register', { title: 'Register', guestOnly: true, onEnter: () => { $('#registerMsg').hidden = true; } });
registerPage('account', { title: 'My Account', requiresAuth: true, onEnter: renderAccount });
registerPage('activity', { title: 'My Activity', feature: 'activityHistory', requiresAuth: true, onEnter: renderActivity });

on('auth:changed', async () => { await Saved.load(); await Activity.load(); renderAuthArea(); });
on('saved:changed', () => {
  const current = currentRoute || 'home';
  if (current === 'explore') renderExplore();
  else if (current === 'account') renderAccount();
  else if (current === 'home') renderHome();
  else if (current === 'activity') renderActivity();
});

async function boot() {
  const health = await Data.health();
  state.scholarships = [...await Data.listScholarships()];
  $('#databaseStatus').textContent = health.mode === 'demo' ? 'Connected to SQLite · DEMO listings only — not real opportunities.' : 'Connected to SQLite · Verified listings only.';
  await Auth.restore();
  await Saved.load();
  await Activity.load();
  renderAuthArea();
  bindFilters(); bindForum(); bindAuthForms(); bindAccount(); bindActivity();
  ['click', 'keydown'].forEach(ev => document.addEventListener(ev, () => Auth.touch(), { passive: true }));
  setInterval(() => Auth.checkExpiry(), 60000);
  $('#buildInfo').textContent = `v${CONFIG.version}${Store.persistent ? '' : ' · storage unavailable, data resets on reload'}`;
  window.addEventListener('hashchange', onHashChange);
  route();
}
document.addEventListener('DOMContentLoaded', () => boot().catch(err => { console.error(err); $('#databaseStatus').textContent = 'Unable to connect to the database. Start server.py and reload this page.'; }));
