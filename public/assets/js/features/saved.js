import { state } from "../core/state.js";
import { Auth } from "../core/auth.js";
import { currentRoute, go } from "../core/router.js";
import { toast, emit } from "../core/utils.js";
import { Data } from "../data/api.js";
import { Activity } from "./activity.js";
import { CONFIG } from "../config.js";
import { setFilters } from "./filters.js";

// ---- Saved scholarships (feature module) ----
const Saved = {
  async load() { const u = Auth.user(); state.saved = new Set(u ? await Data.getSaved(u.id) : []); },
  async toggle(id) {
    const u = Auth.user();
    if (!u) { state.afterLogin = currentRoute || 'explore'; toast('Log in to save scholarships.'); return go('login'); }
    if (!state.scholarships.some(s => s.id === id)) return;
    if (state.saved.has(id)) state.saved.delete(id); else state.saved.add(id);
    await Data.setSaved(u.id, [...state.saved]);
    const s = state.scholarships.find(x => x.id === id);
    await Activity.log('scholarship', id, state.saved.has(id) ? 'saved' : 'unsaved', s.title);
    toast(state.saved.has(id) ? 'Saved to your account.' : 'Removed from saved.');
    emit('saved:changed');
  }
};
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-save]');
  if (btn && CONFIG.features.savedScholarships) Saved.toggle(btn.dataset.save);
  const det = e.target.closest('[data-details]');
  if (det) {
    const panel = document.getElementById(det.getAttribute('aria-controls'));
    const open = det.getAttribute('aria-expanded') !== 'true';
    det.setAttribute('aria-expanded', String(open));
    det.textContent = open ? 'Hide details' : 'View details';
    if (panel) panel.hidden = !open;
    const s = state.scholarships.find(x => x.id === det.dataset.details);
    if (open && s) Activity.log('scholarship', s.id, 'viewed', s.title);
  }
  const cc = e.target.closest('[data-country]');
  if (cc) { setFilters({ q: '', country: cc.dataset.country, level: '', funding: '' }); go('explore'); }
});


export { Saved };
