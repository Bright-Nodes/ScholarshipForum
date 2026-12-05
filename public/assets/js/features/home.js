import { h, $, daysLeft } from "../core/utils.js";
import { state } from "../core/state.js";
import { byDeadline, scholarshipCard } from "./scholarships.js";
import { FORUM_CATEGORIES } from "../data/demo-data.js";

// ---- Home & countries ----
function countryCards(limit) {
  const counts = Object.create(null);
  state.scholarships.forEach(s => s.country.split(", ").filter(Boolean).forEach(c => { counts[c] = (counts[c] || 0) + 1; }));
  return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)).slice(0, limit).map(([c, n]) =>
    h('button', { class: 'card country-card', type: 'button', dataset: { country: c }, 'aria-label': `Show ${n} scholarship${n === 1 ? '' : 's'} in ${c}` },
      h('h3', {}, c), h('span', { class: 'count' }, `${n} opportunit${n === 1 ? 'y' : 'ies'} →`)));
}
function renderHome() {
  const open = state.scholarships.filter(s => (!s.opening_date || daysLeft(s.opening_date) <= 0) && (s.deadline_type === "rolling" || (s.deadline && daysLeft(s.deadline) >= 0))).sort(byDeadline);
  $('#featured').replaceChildren(...open.slice(0, 3).map(scholarshipCard));
  $('#homeCountries').replaceChildren(...countryCards(8));
  const countries = new Set(state.scholarships.flatMap(s => s.country.split(", ").filter(Boolean))).size;
  $('#heroStats').replaceChildren(
    h('div', {}, h('strong', {}, String(open.length)), 'open opportunities'),
    h('div', {}, h('strong', {}, String(countries)), 'countries'),
    h('div', {}, h('strong', {}, String(FORUM_CATEGORIES.length)), 'forum categories'));
}
function renderCountries() { $('#countryGrid').replaceChildren(...countryCards(Infinity)); }


export { renderHome, renderCountries };
