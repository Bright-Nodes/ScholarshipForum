import { h, daysLeft, fmtDate, parseISODate } from "../core/utils.js";
import { state } from "../core/state.js";
import { CONFIG } from "../config.js";

// ---- Scholarship card ----
let cardSeq = 0;
function scholarshipCard(s) {
  const dl = daysLeft(s.deadline);
  const isSaved = state.saved.has(s.id);
  const badge = s.deadline_type === "rolling" ? h("span", {class:"days"}, "Rolling") : !s.deadline ? h("span", {class:"days"}, "Unknown") : dl < 0
    ? h('span', { class: 'days closed' }, 'Closed')
    : h('div', { class: 'days' + (dl <= 21 ? ' urgent' : '') }, h('strong', {}, dl === 0 ? 'Today' : String(dl)), h('small', {}, dl === 0 ? 'last day' : dl === 1 ? 'day left' : 'days left'));
  const saveBtn = CONFIG.features.savedScholarships
    ? h('button', { class: 'btn small' + (isSaved ? ' saved' : ' ghost'), type: 'button', 'aria-pressed': String(isSaved), 'aria-label': (isSaved ? 'Remove from saved: ' : 'Save: ') + s.title, dataset: { save: s.id } }, isSaved ? '★ Saved' : '☆ Save')
    : null;
  const panelId = 'det-' + (++cardSeq);
  return h('article', { class: 'card scholarship' },
    h('div', {},
      h('div', { class: 'tags' }, h('span', { class: 'tag' }, s.level), h('span', { class: 'tag' }, s.country), h('span', { class: 'tag funding' }, s.funding)),
      h('h3', {}, s.title),
      s.is_demo ? h('span', {class:'tag'}, 'DEMO — not a real opportunity') : null,
      h('p', {}, s.desc),
      h('div', { class: 'meta' }, h('span', {}, s.org), h('span', { class: 'deadline' }, 'Deadline: ' + fmtDate(s.deadline))),
      h('button', { class: 'linkbtn', type: 'button', 'aria-expanded': 'false', 'aria-controls': panelId, dataset: { details: s.id } }, 'View details'),
      h('div', { class: 'details-panel', id: panelId, hidden: true },
        h('dl', {},
          h('dt', {}, 'Provider'), h('dd', {}, s.org),
          h('dt', {}, 'Study level'), h('dd', {}, s.level),
          h('dt', {}, 'Destination'), h('dd', {}, s.country),
          h('dt', {}, 'Funding'), h('dd', {}, s.funding),
          h('dt', {}, 'Deadline'), h('dd', {}, fmtDate(s.deadline) + (dl < 0 ? ' (closed)' : ''))),
        h('p', { class: 'hint' }, s.eligibility || 'Eligibility criteria not provided.'),
        !s.is_demo && /^https:\/\//i.test(s.application_url || '') ? h('a', {href:s.application_url, target:'_blank', rel:'noopener noreferrer'}, 'Official application') : null)
    ),
    h('div', { class: 'card-side' }, badge, saveBtn)
  );
}
const byDeadline = (a, b) => parseISODate(a.deadline) - parseISODate(b.deadline);


export { scholarshipCard, byDeadline };
