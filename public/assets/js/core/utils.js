import { CONFIG } from "../config.js";

/* =====================================================================
   3. UTILITIES: safe DOM building, storage, validation, crypto
   ===================================================================== */

// SECURITY: all dynamic content is created with textContent / createElement.
// innerHTML is never used with data, so injected markup is rendered as text.
const SAFE_HREF = /^(#[a-z0-9-]*|https:\/\/[^\s"'<>]+)$/i;
function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on')) { if (typeof v === 'function') el.addEventListener(k.slice(2), v); }
    else if (k === 'href') { if (SAFE_HREF.test(String(v))) el.setAttribute('href', v); }
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Storage wrapper: namespaced, JSON-safe, survives blocked or missing storage.
const Store = (() => {
  const NS = 'bn:';
  const memory = new Map();
  const probe = kind => { try { const s = window[kind]; s.setItem(NS + 't', '1'); s.removeItem(NS + 't'); return s; } catch (e) { return null; } };
  const backends = { local: probe('localStorage'), session: probe('sessionStorage') };
  const pick = o => (o && o.session) ? 'session' : 'local';
  function get(key, fallback, opts) {
    const kind = pick(opts), s = backends[kind];
    let raw = null;
    try { raw = s ? s.getItem(NS + key) : memory.get(kind + key); } catch (e) { raw = memory.get(kind + key); }
    if (raw === null || raw === undefined) return fallback;
    try { return JSON.parse(raw); } catch (e) { return fallback; }
  }
  function set(key, value, opts) {
    const kind = pick(opts), s = backends[kind], raw = JSON.stringify(value);
    try { if (s) s.setItem(NS + key, raw); else memory.set(kind + key, raw); } catch (e) { memory.set(kind + key, raw); }
  }
  function remove(key, opts) {
    const kind = pick(opts), s = backends[kind];
    try { if (s) s.removeItem(NS + key); } catch (e) { /* ignore */ }
    memory.delete(kind + key);
  }
  return Object.freeze({ get, set, remove, persistent: !!backends.local });
})();

const Validate = Object.freeze({
  // Strip control characters (keeps newlines when multiline) and clamp length.
  text(v, max, multiline = false) {
    let s = String(v ?? '').normalize('NFC');
    s = multiline ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F‪-‮⁦-⁩]/g, '')
                  : s.replace(/[\u0000-\u001F\u007F‪-‮⁦-⁩]/g, ' ');
    return s.trim().slice(0, max);
  },
  email(v) { return /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9.-]{1,185}\.[a-z]{2,24}$/i.test(v); },
  name(v) { return /^[\p{L}\p{M}][\p{L}\p{M}' .-]{1,59}$/u.test(v); },
  password(v) { return typeof v === 'string' && v.length >= 10 && v.length <= CONFIG.limits.password && /[A-Za-z]/.test(v) && /\d/.test(v); },
  oneOf(v, list) { return list.includes(v); }
});

const SecureCrypto = (() => {
  const enc = new TextEncoder();
  const toHex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  const fromHex = hex => new Uint8Array((hex.match(/.{2}/g) || []).map(b => parseInt(b, 16)));
  const available = !!(window.crypto && crypto.subtle && crypto.getRandomValues);
  function randomHex(n = 16) { const a = new Uint8Array(n); crypto.getRandomValues(a); return toHex(a); }
  async function hashPassword(password, saltHex, iterations) {
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(saltHex), iterations }, key, 256);
    return toHex(new Uint8Array(bits));
  }
  // Constant-time comparison avoids leaking how many characters matched.
  function safeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return r === 0;
  }
  return Object.freeze({ available, randomHex, hashPassword, safeEqual });
})();

const Bus = new EventTarget();
const emit = (name, detail) => Bus.dispatchEvent(new CustomEvent(name, { detail }));
const on = (name, fn) => Bus.addEventListener(name, e => fn(e.detail));

function toast(message, isError = false) {
  const t = h('div', { class: 'toast' + (isError ? ' error' : '') }, message);
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 4200);
}
function showNotice(el, message, isError = false) {
  el.textContent = message;
  el.classList.toggle('error', isError);
  el.hidden = false;
}

function parseISODate(d) { if (!d) return new Date(8640000000000000); const [y, m, day] = d.split('-').map(Number); return new Date(y, m - 1, day, 23, 59, 59); }
function fmtDate(d) { if (!d) return "Not specified"; return parseISODate(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); }
// Whole calendar days until the deadline: 0 = closes today, negative = closed.
function daysLeft(d) {
  if (!d) return Infinity;
  const [y, m, day] = d.split('-').map(Number);
  const now = new Date();
  return Math.round((new Date(y, m - 1, day) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
}


export { h, $, $$, Store, Validate, SecureCrypto, emit, on, toast, showNotice, fmtDate, daysLeft, parseISODate };
