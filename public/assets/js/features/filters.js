import { h, $, Validate, daysLeft } from "../core/utils.js";
import { Data } from "../data/api.js";
import { state } from "../core/state.js";
import { CONFIG } from "../config.js";
import { byDeadline, scholarshipCard } from "./scholarships.js";
import { go } from "../core/router.js";

// ---- Filters ----
function uniqueSorted(key) { return [...new Set(state.scholarships.flatMap(s => key === "funding" ? [s[key]] : s[key].split(", ")).filter(Boolean))].sort((a, b) => a.localeCompare(b)); }
function fillSelect(sel, values) { values.forEach(v => sel.append(h('option', { value: v }, v))); }
function setFilters(partial) {
  const f = state.filters;
  if ('q' in partial) f.q = Validate.text(partial.q, CONFIG.limits.search);
  if ('country' in partial) f.country = uniqueSorted('country').includes(partial.country) ? partial.country : '';
  if ('level' in partial) f.level = uniqueSorted('level').includes(partial.level) ? partial.level : '';
  if ('funding' in partial) f.funding = uniqueSorted('funding').includes(partial.funding) ? partial.funding : '';
  if ('sort' in partial) f.sort = ['deadline', 'country', 'title'].includes(partial.sort) ? partial.sort : 'deadline';
  if ('openOnly' in partial) f.openOnly = !!partial.openOnly;
}
function syncFilterControls() {
  const f = state.filters;
  $('#fQ').value = f.q; $('#fCountry').value = f.country; $('#fLevel').value = f.level;
  $('#fFunding').value = f.funding; $('#fSort').value = f.sort; $('#fOpenOnly').checked = f.openOnly;
}
let searchSequence = 0;
async function renderExplore() {
  const sequence = ++searchSequence;
  let data;
  try { data = await Data.searchScholarships({...state.filters}); }
  catch (err) {
    if (sequence !== searchSequence) return;
    $('#scholarshipList').replaceChildren(h('div', {class:'card empty'}, 'Database search failed. Check that server.py is running and try again.'));
    $('#resultCount').textContent = '0'; return;
  }
  if (sequence !== searchSequence) return;
  const list = $('#scholarshipList');
  list.replaceChildren(...(data.length ? data.map(scholarshipCard)
    : [h('div', { class: 'card empty' }, 'No scholarships match your filters. ', h('button', { class: 'btn small ghost', type: 'button', onclick: () => { setFilters({ q: '', country: '', level: '', funding: '' }); syncFilterControls(); renderExplore(); } }, 'Clear filters'))]));
  $('#resultCount').textContent = String(data.length);
}
function bindFilters() {
  fillSelect($('#fCountry'), uniqueSorted('country'));
  fillSelect($('#fLevel'), uniqueSorted('level'));
  fillSelect($('#fFunding'), uniqueSorted('funding'));
  fillSelect($('#heroCountry'), uniqueSorted('country'));
  fillSelect($('#heroLevel'), uniqueSorted('level'));
  let t;
  const update = () => {
    setFilters({ q: $('#fQ').value, country: $('#fCountry').value, level: $('#fLevel').value, funding: $('#fFunding').value, sort: $('#fSort').value, openOnly: $('#fOpenOnly').checked });
    renderExplore();
  };
  $('#filters').addEventListener('input', () => { clearTimeout(t); t = setTimeout(update, 120); });
  $('#filters').addEventListener('submit', e => { e.preventDefault(); update(); });
  $('#fOpenOnly').addEventListener('change', update);
  $('#heroSearch').addEventListener('submit', e => {
    e.preventDefault();
    setFilters({ q: $('#heroQ').value, country: $('#heroCountry').value, level: $('#heroLevel').value, funding: '' });
    go('explore');
  });
}


export { setFilters, syncFilterControls, renderExplore, bindFilters, fillSelect };
