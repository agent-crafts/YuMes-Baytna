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
