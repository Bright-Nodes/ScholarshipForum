# Next stage: WordPress migration

The refactoring separates the display layer from the data adapter without changing the prototype's data contract. It does not add PHP, a database or a REST server.

| Current module | WordPress destination |
|---|---|
| index.html | Header/footer and page, archive and single-scholarship templates |
| main.css | Theme stylesheet, enqueued by WordPress |
| app.js / router.js | WordPress page routes and selectively loaded frontend modules |
| demo-data.js | Development fixtures only; verified records in scholarship custom post type |
| data/api.js / local-data-source.js | REST API client and server-side queries |
| core/auth.js / auth-forms.js | WordPress authentication, cookies, reset and verification |
| scholarships.js / filters.js / home.js | Server-rendered public listings with paginated filtering |
| forum.js | bbPress or a dedicated moderated server-backed forum |
| saved.js / activity.js / account.js | Authenticated user-scoped API endpoints and database records |
| config.js | Server-enforced settings plus safe frontend flags |

## Implementation order

1. Create a custom theme and a separate Bright Nodes Core plugin on a local WordPress installation.
2. Register scholarship post type and taxonomies; add deadline, organization, eligibility, source URL, application URL and verification fields. Define validation and editorial roles.
3. Implement public scholarship archive/detail templates and paginated database search. Import verified listings; keep sample data out of production.
4. Replace authentication with WordPress server-side user management. Do not create API endpoints that expose `getUsers`, `saveUsers`, password hashes or caller-selected account IDs. Refactor the local auth interface rather than implementing it remotely as-is.
5. Implement authenticated bookmarks/activity endpoints deriving user identity from the server session. Add permission callbacks, nonces for cookie-based REST requests, validated inputs and prepared queries.
6. Integrate forum moderation and persistence, email delivery, deadline scheduling and admin tools.
7. Run staging, accessibility, authorization, privacy, backup/restore and performance tests before public launch.

The current adapter uses full-list fetching; production should change its contract to support server-side filtering, pagination and atomic writes, not simply expose every local method via REST. Cyclic references among UI modules are confined to deferred interactions; future work can reduce these through a dedicated navigation/event interface.
