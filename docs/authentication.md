# Authentication setup

Google OAuth is the only sign-in method. Better Auth manages identity and sessions
with Drizzle and D1. No household or membership tables are introduced yet.

## Provisioning

The existing yumes-baytna D1 database is configured as DB in wrangler.jsonc.
SQL migrations live in migrations/.

1. Create a Google OAuth web application with the production callback:
   https://yumes-baytna.eheikal-sw.workers.dev/api/auth/callback/google.
2. Configure BETTER_AUTH_URL as the exact application origin, GOOGLE_CLIENT_ID,
   GOOGLE_CLIENT_SECRET and BETTER_AUTH_SECRET in Worker variables and secrets.
   Never commit credentials. Generate a random secret of at least 32 bytes.
3. Follow the production deployment instructions in [deployment.md](deployment.md).
4. Verify sign-in, repeat sign-in, sign-out, expired sessions and OAuth errors
   in the configured environment.

For local development, install dependencies, use separate OAuth credentials
and local .dev.vars, and run npm run db:migrate:local before npm run dev.

Future business API routes must independently validate sessions server-side;
the React gate is not an API authorization boundary.
