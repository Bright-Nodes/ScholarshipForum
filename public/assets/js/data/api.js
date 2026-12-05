// Only scholarship reads use the SQLite API. Accounts/forum remain browser-local.
import { LocalDataSource } from './local-data-source.js';
async function request(path) {
  const response = await fetch(path, {cache:'no-store'});
  if (!response.ok) throw new Error(`Scholarship API: HTTP ${response.status}`);
  return response.json();
}
export const Data = {
  ...LocalDataSource,
  async listScholarships() { return request('/api/scholarships'); },
  async health() { return request('/api/health'); },
  async searchScholarships(filters) {
    const p = new URLSearchParams({q:filters.q,country:filters.country,level:filters.level,funding:filters.funding,sort:filters.sort,open_only:String(filters.openOnly)});
    return request('/api/scholarships?'+p);
  }
};
