# BrightNodes Standalone — website + scholarship database

## Start on Windows
Extract the entire ZIP. Open the BrightNodes_Standalone folder, then double-click START_BRIGHTNODES.bat. Alternatively open Command Prompt in the folder and run `py server.py`. Open http://localhost:8000/ in your browser. Keep the terminal open; Ctrl+C stops the server. Python 3.10+ with SQLite is required; no pip, Node, MySQL, WordPress or internet is needed to run the core site. External Google Fonts may fall back to system fonts offline. If port 8000 is occupied, run `py server.py --port 8001` and open http://localhost:8001/.

Do not double-click public/index.html or use `py -m http.server`: the custom server supplies the API and protects private files. Do not serve the project folder through another static server.

## What is connected
Original restructured frontend modules and visual design are retained. On page load the JS adapter requests scholarship records from SQLite via a same-origin HTTP API. Explore sends filters to the API for SQL search; homepage, countries and saved listing cards use the loaded snapshot. Refresh the browser after database edits to update the homepage and filter choices. The API does not fall back to hardcoded scholarship data. The original demo fixtures remain in source for the other prototype features.

Default mode is **demo only**, with 12 illustrative records, clearly labeled. They are not genuine opportunities. For verified published listings only, run `py server.py --verified-only`. That view is empty initially. Never change demo records into genuine listings. The existing SQLite schema prevents publishing demo rows and requires verification fields for published rows. These checks cannot establish actual source accuracy; human review is still needed.

Accounts, bookmarks, activity, forum posts and replies remain browser-local (not in SQLite); use fictional credentials only. The database bookmark and notification tables are reserved for future WordPress user integration. This is a local development prototype, not a public production deployment. The server binds only to 127.0.0.1, rejects unexpected Host headers, and serves only public/index.html and public/assets files. No remote write API is provided.

## Files
- `server.py`: local HTTP server and read-only API.
- `public/`: original restructured website and connected JS adapter.
- `database/`: SQLite database, SQL schemas, seed fixtures, scripts and database documentation.
- `tests/`: integration tests and optional JavaScript smoke test.
- `original/`: original v4 HTML, not served.
- `docs/`: historical WordPress migration notes (future design, not implemented).

## API examples
- http://localhost:8000/api/health
- http://localhost:8000/api/scholarships
- http://localhost:8000/api/scholarships/s01
- http://localhost:8000/api/scholarships?country=Canada&level=Masters&funding=Fully+Funded
- http://localhost:8000/api/scholarships?open_only=true&sort=deadline
- http://localhost:8000/api/countries
- http://localhost:8000/api/study-levels
- http://localhost:8000/api/funding-types

## Database tools
The populated database is included. If missing, startup creates it and imports demo records in default mode. To initialize manually run `py database/create_database.py --demo`. To search from the terminal run `py database/search_scholarships.py --demo --all`. For graphical editing open `database/brightnodes.db` in DB Browser for SQLite; back it up before changes. For example, run the following SQL against the demo database, then reload the site:

```sql
UPDATE scholarships SET title = 'Global Excellence Scholarship (test)' WHERE legacy_id = 's01' AND is_demo = 1;
```

Existing demo identifiers are preserved, and restarting will not overwrite seeded rows. Database edits are local. The MySQL schema is supplied for future migration, not executed or tested here.

## Validation
Run `py database/test_database.py` and `py tests/test_integration.py`. Seven DB tests and four HTTP integration tests passed in the development environment (Python 3.13). They include a database edit reflected by API, filter query, static serving, private path rejection and verified-only behavior. Optionally with Node 22+ and the demo server running, run `node tests/local-smoke.mjs`. This checks JS module linking, live scholarship API calls and in-memory account/forum workflows. All JS files passed syntax checks. Full graphical browser and Windows/Python 3.14 testing were not performed; manually test navigation, filters, saved cards, forum and mobile layouts in your browser before further development.
