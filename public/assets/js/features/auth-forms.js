import { $, Validate, showNotice, toast } from "../core/utils.js";
import { Auth } from "../core/auth.js";
import { CONFIG } from "../config.js";
import { state } from "../core/state.js";
import { go, isSafeRoute } from "../core/router.js";

// ---- Auth forms ----
function bindAuthForms() {
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, msg = $('#loginMsg'), btn = $('button[type=submit]', form);
    const fd = new FormData(form);
    if (fd.get('website')) return;
    const email = Validate.text(fd.get('email'), CONFIG.limits.email).toLowerCase();
    const password = String(fd.get('password') || '').slice(0, CONFIG.limits.password);
    if (!Validate.email(email) || !password) return showNotice(msg, 'Enter your email and password.', true);
    btn.disabled = true; btn.textContent = 'Checking…';
    try {
      const res = await Auth.login(email, password);
      if (!res.ok) { showNotice(msg, res.error, true); $('#lPassword').value = ''; return; }
      form.reset(); msg.hidden = true;
      toast('Welcome back!');
      const next = state.afterLogin; state.afterLogin = null;
      go(isSafeRoute(next) ? next : 'account');
    } catch (err) { showNotice(msg, 'Something went wrong. Please try again.', true); }
    finally { btn.disabled = false; btn.textContent = 'Log in'; }
  });

  $('#registerForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, msg = $('#registerMsg'), btn = $('button[type=submit]', form);
    const fd = new FormData(form);
    if (fd.get('website')) return;
    const name = Validate.text(fd.get('name'), CONFIG.limits.name);
    const email = Validate.text(fd.get('email'), CONFIG.limits.email).toLowerCase();
    const password = String(fd.get('password') || '');
    const confirm = String(fd.get('confirm') || '');
    const checks = [
      [$('#rName'), Validate.name(name), 'Enter your full name using letters, spaces, apostrophes or hyphens.'],
      [$('#rEmail'), Validate.email(email), 'Enter a valid email address.'],
      [$('#rPassword'), Validate.password(password), 'Passwords need at least 10 characters, including a letter and a number.'],
      [$('#rConfirm'), password === confirm, 'Passwords do not match.'],
      [$('#rConsent'), !!fd.get('consent'), 'Please agree to the community guidelines.']
    ];
    checks.forEach(([el, ok]) => el.setAttribute('aria-invalid', String(!ok)));
    const failed = checks.find(([, ok]) => !ok);
    if (failed) { failed[0].focus(); return showNotice(msg, failed[2], true); }
    btn.disabled = true; btn.textContent = 'Creating account…';
    try {
      const res = await Auth.register({ name, email, password });
      if (!res.ok) return showNotice(msg, res.error, true);
      form.reset(); msg.hidden = true;
      toast('Account created. Welcome to Bright Nodes!');
      const next = state.afterLogin; state.afterLogin = null;
      go(isSafeRoute(next) ? next : 'forum');
    } catch (err) { showNotice(msg, 'Something went wrong. Please try again.', true); }
    finally { btn.disabled = false; btn.textContent = 'Create account'; }
  });
}


export { bindAuthForms };
