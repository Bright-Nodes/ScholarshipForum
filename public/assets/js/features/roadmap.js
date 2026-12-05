import { h, $ } from "../core/utils.js";
import { CONFIG } from "../config.js";
import { ROADMAP } from "../data/demo-data.js";

// ---- Roadmap ----
function renderRoadmap() {
  $('#roadmapList').replaceChildren(...ROADMAP.map(r => {
    const live = !!CONFIG.features[r.flag];
    return h('div', { class: 'card' }, h('div', { class: 'feature-row' },
      h('div', {}, h('h3', {}, r.title), h('p', {}, r.desc), h('small', { class: 'muted' }, 'Flag: ', h('code', {}, r.flag))),
      h('span', { class: 'tag ' + (live ? 'live' : 'planned') }, live ? 'Live' : 'Planned')));
  }));
}


export { renderRoadmap };
