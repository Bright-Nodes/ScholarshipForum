import { Store, SecureCrypto, emit, toast } from "./utils.js";
import { CONFIG } from "../config.js";
import { Data } from "../data/api.js";

/* =====================================================================
   5. AUTH (prototype). Production: move to the server with Argon2id,
   HttpOnly + Secure + SameSite cookies, CSRF tokens and server-side rate limits.
   ===================================================================== */
const Auth = (() => {
  let currentUser = null;
  const DUMMY_SALT = '00'.repeat(16);

  async function restore() {
    const s = Store.get('session', null, { session: true });
    if (!s || typeof s !== 'object' || typeof s.uid !== 'string' || typeof s.expires !== 'number' || Date.now() > s.expires) {
      Store.remove('session', { session: true });
      currentUser = null; return null;
    }
    const users = await Data.getUsers();
    const u = users.find(x => x && x.id === s.uid);
    currentUser = u ? { id: u.id, name: u.name, email: u.email, created: u.created } : null;
    if (!currentUser) Store.remove('session', { session: true });
    else touch();
    return currentUser;
  }
  function startSession(u) {
    Store.set('session', { uid: u.id, token: SecureCrypto.randomHex(32), expires: Date.now() + CONFIG.security.sessionIdleMs }, { session: true });
    currentUser = { id: u.id, name: u.name, email: u.email, created: u.created };
    emit('auth:changed', currentUser);
  }
  let lastTouch = 0;
  function touch() {
    if (!currentUser || Date.now() - lastTouch < 15000) return;
    lastTouch = Date.now();
    const s = Store.get('session', null, { session: true });
    if (s && typeof s === 'object') { s.expires = Date.now() + CONFIG.security.sessionIdleMs; Store.set('session', s, { session: true }); }
  }
  function checkExpiry() {
    if (!currentUser) return;
    const s = Store.get('session', null, { session: true });
    if (!s || Date.now() > s.expires) { logout(); toast('You were logged out after 30 minutes of inactivity.'); }
  }
  function lockState() {
    const a = Store.get('loginAttempts', { count: 0, until: 0 });
    return (a && typeof a.count === 'number') ? a : { count: 0, until: 0 };
  }

  async function register({ name, email, password }) {
    if (!SecureCrypto.available) return { ok: false, error: 'Secure registration needs a modern browser over HTTPS.' };
    const users = await Data.getUsers();
    if (users.some(u => u && u.email === email)) return { ok: false, error: "We couldn't create an account with those details. If you already have one, try logging in." };
    const salt = SecureCrypto.randomHex(16);
    const hash = await SecureCrypto.hashPassword(password, salt, CONFIG.security.pbkdf2Iterations);
    const user = { id: 'u_' + SecureCrypto.randomHex(12), name, email, salt, hash, iterations: CONFIG.security.pbkdf2Iterations, created: new Date().toISOString() };
    users.push(user);
    await Data.saveUsers(users);
    startSession(user);
    return { ok: true };
  }

  async function login(email, password) {
    if (!SecureCrypto.available) return { ok: false, error: 'Secure login needs a modern browser over HTTPS.' };
    const lock = lockState();
    if (lock.until > Date.now()) {
      return { ok: false, error: `Too many attempts. Try again in ${Math.ceil((lock.until - Date.now()) / 1000)} seconds.` };
    }
    const users = await Data.getUsers();
    const u = users.find(x => x && x.email === email);
    // Hash even when the user doesn't exist so response time doesn't reveal valid emails.
    const hash = await SecureCrypto.hashPassword(password, u ? u.salt : DUMMY_SALT, u ? (u.iterations || CONFIG.security.pbkdf2Iterations) : CONFIG.security.pbkdf2Iterations);
    if (!u || !SecureCrypto.safeEqual(hash, u.hash)) {
      const count = lock.count + 1;
      const locked = count >= CONFIG.security.maxLoginAttempts;
      Store.set('loginAttempts', { count: locked ? 0 : count, until: locked ? Date.now() + CONFIG.security.lockoutMs : 0 });
      return { ok: false, error: locked ? 'Too many attempts. Login is paused for 60 seconds.' : 'Incorrect email or password.' };
    }
    Store.remove('loginAttempts');
    startSession(u);
    return { ok: true };
  }

  function logout() {
    Store.remove('session', { session: true });
    currentUser = null;
    emit('auth:changed', null);
  }

  async function deleteAccount() {
    if (!currentUser) return;
    const uid = currentUser.id;
    const users = await Data.getUsers();
    await Data.saveUsers(users.filter(u => u && u.id !== uid));
    await Data.clearSaved(uid);
    await Data.clearUserExtras(uid);
    await Data.deletePostsByUser(uid);
    await Data.deleteRepliesByUser(uid);
    logout();
  }

  return Object.freeze({ restore, register, login, logout, deleteAccount, touch, checkExpiry, user: () => currentUser });
})();


export { Auth };
