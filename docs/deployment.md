# Cloudflare deployment

## Production (main only)

Configure the existing Worker in Cloudflare Workers Builds:

| Setting | Value |
| --- | --- |
| Production branch | main |
| Build command | npm run build |
| Deploy command | npm run db:migrate:remote && npx wrangler deploy |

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

The `user.app_role` column defaults to `user` for new and existing accounts.
Application roles (`admin`, `user`) are independent of family membership roles.
An app admin has no automatic access to family data.

Deploy migration `0003_app_roles.sql` before the new Worker. The production
migration command above does this when the build configuration is followed.

The first admin must be provisioned by a trusted operator after verifying the
account identity. Replace the email in the following SQL and run it against
the intended D1 database using Wrangler. It only bootstraps when no admin exists.

```sql
INSERT INTO app_role_audit
  (id, actor_user_id, target_user_id, previous_role, new_role, created_at)
SELECT 'bootstrap-first-admin', 'operator:bootstrap', id, app_role, 'admin', unixepoch() * 1000
FROM "user"
WHERE email = 'REPLACE_WITH_VERIFIED_EMAIL' AND app_role = 'user'
  AND NOT EXISTS (SELECT 1 FROM "user" WHERE app_role = 'admin');

UPDATE "user" SET app_role = 'admin', updated_at = unixepoch() * 1000
WHERE email = 'REPLACE_WITH_VERIFIED_EMAIL'
  AND EXISTS (SELECT 1 FROM app_role_audit
    WHERE id = 'bootstrap-first-admin' AND target_user_id = "user".id);
```

Use `npx wrangler d1 execute DB --remote --file <reviewed-sql-file>` for an
authorized production bootstrap. Review the target database and email first.

Admin-only endpoints include `GET /api/admin/users` (see pagination below),
`PATCH /api/admin/users/:id/role` with JSON `{"role":"admin"}` or
`{"role":"user"}`, and `GET /api/admin/role-audit` (latest 100 entries).
Administrators cannot change their own role. Role changes are audited in the
same D1 batch as the update. Never expose session tokens or OAuth credentials
when inspecting these records.

## Account activation

The same migration, `0003_app_roles.sql`, defaults existing and new accounts to active.
Admin-only `PATCH /api/admin/users/:id/active` accepts `{"isActive":false}`
or `{"isActive":true}`. Administrators cannot change their own status.
Deactivation revokes existing sessions; activation allows a fresh sign-in.
Changes are recorded in `user_status_audit` and can be read through
`GET /api/admin/status-audit`. The database also rejects new sessions for
inactive users and revokes sessions on direct deactivation.

## User list pagination

`GET /api/admin/users` accepts `page` (1-based, default 1) and
`pageSize` (10, 20 or 50, default 10). Optional filters are `search` (name or
email), `role` (admin or user), and `active` (true or false). Invalid values
return HTTP 400. The previous `after` cursor is no longer accepted.

The response includes `users`, global `summary`, and `pagination` with
`page`, `pageSize`, `totalItems` and `totalPages`. Counts reflect the
filters. Pages beyond the last page are clamped to the last page. An empty
result has page 1 and zero total pages. Results are ordered by user ID.
