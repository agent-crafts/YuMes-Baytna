# Cloudflare deployment

## Production (main only)

Configure the existing Worker in Cloudflare Workers Builds:

| Setting           | Value                                            |
| ----------------- | ------------------------------------------------ |
| Production branch | main                                             |
| Build command     | npm run build                                    |
| Deploy command    | npm run db:migrate:remote && npx wrangler deploy |

The build must succeed before the deploy command runs. Wrangler applies pending
D1 migrations using the DB binding and records them in its migration history.
The && operator prevents Worker deployment if migration execution fails.

Do not use the production migration command for non-production branches.
Disable automatic preview deployments until an isolated preview database and
configuration are available. The build token must have permission to apply
D1 migrations as well as deploy the Worker.

## Local commands

```sh
npm install
npm run db:migrate:local
npm run dev
```

For an authorized production deployment from main outside Workers Builds,
npm run deploy performs the build, remote migrations and Worker deployment.
Do not run this command against production from a feature branch.

## First migration

Before enabling automatic production migrations, confirm the database is empty
or that its schema and Wrangler migration history agree. If tables were created
manually, reconcile them first; do not drop existing data or mark migrations
applied without verifying the schema.

Never edit a migration after it has been applied. Add a new numbered SQL file
for subsequent schema changes. Prefer backward-compatible changes because
the previous Worker version remains live while migrations run.

## Request categories and requests

Migration `0003_request_categories.sql` creates the shared flat category
catalog, its icon key, and separate home-category selections.
Migration `0004_request_items.sql` creates the shared item catalog and
home-specific item selections. Migration `0005_family_requests.sql` creates
requests with item-title snapshots and purchase timestamps. These migrations
define schema only: they do not seed categories, items, requests, or home
selections. App admins add shared categories and items; home responsible
members select the categories and items they need.

To populate the shared catalog in local development, run this optional seed
after applying migrations:

```powershell
npm run db:seed -- categories.sql
npm run db:seed -- items.sql
```

The Arabic starter catalog includes common household items for the seeded
categories. Run `categories.sql` before `items.sql`; both are idempotent and do
not select entries for any home. Rerunning the category seed does not overwrite
existing names or restore archived categories. It fills seeded icon keys only
when the current key is `general`, preserving admin-selected icons. App admins
choose a built-in icon when creating or editing any category; only the key is
stored in D1, while the icons ship with the client bundle. The database does
not constrain icon keys to a fixed list.

Global catalog administration is restricted to app admins through
`/api/admin/request-categories`; home responsible members can select or
deselect global entries and customize their home display name through the
family-scoped request-category endpoints. Archiving a shared category does not
delete its home associations, items, or request history.

## Verification

Check build and deployment logs, confirm the D1 migration history and tables,
then test /api/health and the Google sign-in/sign-out flow. A successful migration
does not by itself prove that the new Worker deployed successfully.

## Progressive web app

The production build serves the manifest, icons, service worker and offline
page from the site root. Install requires HTTPS (or localhost). The install
control is available in Settings when supported by the browser, with manual
instructions for other browsers. Test installation in a production preview
on Android, iOS and desktop.

The service worker caches only the public offline page and app icons.
Authenticated pages, API responses and OAuth requests are never cached.
Offline navigation displays the reconnect page. Bump the cache version in
public/sw.js when changing its precached assets or offline page.

## Application roles

The `user.app_role` column defaults to `user` for new accounts.
Application roles (`admin`, `user`) are independent of family membership roles.
An app admin has no automatic access to family data.

The app-role and account-activation schema is included in
`0001_identity.sql`, so new databases create it with the identity tables.

The first admin must be provisioned by a trusted operator after verifying the
account identity. Replace the email in the following SQL and run it against
the intended D1 database using Wrangler. It only bootstraps when no admin exists.

```sql
UPDATE "user" SET app_role = 'admin', updated_at = unixepoch() * 1000
WHERE email = 'REPLACE_WITH_VERIFIED_EMAIL' AND email_verified = 1
  AND is_active = 1 AND app_role = 'user'
  AND NOT EXISTS (SELECT 1 FROM "user" WHERE app_role = 'admin');
```

Use `npx wrangler d1 execute DB --remote --file <reviewed-sql-file>` for an
authorized production bootstrap. Review the target database and email first.

Admin-only endpoints include `GET /api/admin/users` (see pagination below),
`PATCH /api/admin/users/:id/role` with JSON `{"role":"admin"}` or
`{"role":"user"}`. Administrators cannot change their own role. Role changes
are not retained in a separate audit log. Never expose session tokens or OAuth
credentials when inspecting user records.

## Account activation

The `user.is_active` column in `0001_identity.sql` defaults new accounts to active.
Admin-only `PATCH /api/admin/users/:id/active` accepts `{"isActive":false}`
or `{"isActive":true}`. Administrators cannot change their own status.
Deactivation revokes existing sessions; activation allows a fresh sign-in.
Status changes are not retained in an audit log. The database rejects new
sessions for inactive users and revokes sessions on direct deactivation.

## User list pagination

`GET /api/admin/users` accepts `page` (1-based, default 1) and
`pageSize` (10, 20 or 50, default 10). Optional filters are `search` (name or
email), `role` (admin or user), and `active` (true or false). Invalid values
return HTTP 400. The previous `after` cursor is no longer accepted.

The response includes `users`, global `summary`, and `pagination` with
`page`, `pageSize`, `totalItems` and `totalPages`. Counts reflect the
filters. Pages beyond the last page are clamped to the last page. An empty
result has page 1 and zero total pages. Results are ordered by user ID.
