import { $, h, toast } from "../core/utils.js";
import { Auth } from "../core/auth.js";
import { CONFIG } from "../config.js";
import { state } from "../core/state.js";
import { Activity, groupActivity } from "./activity.js";
import { byDeadline, scholarshipCard } from "./scholarships.js";
import { go } from "../core/router.js";

// ---- Account ----
function renderAccount() {
  const u = Auth.user(); if (!u) return;
  $('#accountTitle').textContent = `Welcome, ${u.name.split(' ')[0]}`;
  $('#accountMeta').textContent = 'Member since ' + new Date(u.created).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  $('#accountEmail').textContent = u.email;
  $('#activityLink').hidden = !CONFIG.features.activityHistory;
  Activity.events().then(ev => { const n = groupActivity(ev).length; $('#activityBadge').textContent = n ? String(n) : ''; });
  const saved = state.scholarships.filter(s => state.saved.has(s.id)).sort(byDeadline);
  $('#savedList').replaceChildren(...(saved.length ? saved.map(scholarshipCard)
    : [h('div', { class: 'card empty' }, 'You have not saved any scholarships yet. ', h('a', { href: '#explore' }, h('strong', {}, 'Explore scholarships')))]));
  resetDeleteBtn();
}
let deleteTimer;
function resetDeleteBtn() { const b = $('#deleteBtn'); b.classList.remove('armed'); b.textContent = 'Delete my account & data'; clearTimeout(deleteTimer); }
function bindAccount() {
  $('#logoutBtn').addEventListener('click', () => { Auth.logout(); toast('You have been logged out.'); go('home'); });
  $('#deleteBtn').addEventListener('click', async () => {
    const b = $('#deleteBtn');
    if (!b.classList.contains('armed')) {
      b.classList.add('armed'); b.textContent = 'Click again to permanently delete';
      deleteTimer = setTimeout(resetDeleteBtn, 6000); return;
    }
    resetDeleteBtn();
    await Auth.deleteAccount();
    toast('Your account and data have been deleted.');
    go('home');
  });
}


export { renderAccount, bindAccount };
