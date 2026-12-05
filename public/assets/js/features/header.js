import { $, $$, h, toast } from "../core/utils.js";
import { Auth } from "../core/auth.js";
import { CONFIG } from "../config.js";
import { go } from "../core/router.js";

// ---- Header / auth area ----
function renderAuthArea() {
  const area = $('#authArea'); area.replaceChildren();
  const u = Auth.user();
  if (u) {
    area.append(
      h('span', {}, 'Hi, ', h('strong', {}, u.name.split(' ')[0])),
      h('a', { href: '#account' }, 'My account'),
      CONFIG.features.activityHistory ? h('a', { href: '#activity' }, 'My activity') : null,
      h('button', { class: 'linklike', type: 'button', onclick: () => { Auth.logout(); toast('You have been logged out.'); go('home'); } }, 'Log out')
    );
  } else {
    area.append(h('span', {}, 'Guest'), h('a', { href: '#login' }, 'Log in'), h('a', { href: '#register' }, 'Register'));
  }
  $$('[data-guest-only]').forEach(el => { el.hidden = !!u; });
  $$('[data-member-only]').forEach(el => { el.hidden = !u; });
}
function closeMenu() { $('#navLinks').classList.remove('open'); $('#menuToggle').setAttribute('aria-expanded', 'false'); }
$('#menuToggle').addEventListener('click', () => {
  const open = $('#navLinks').classList.toggle('open');
  $('#menuToggle').setAttribute('aria-expanded', String(open));
});


export { renderAuthArea, closeMenu };
