# Authentication setup

Google OAuth is the only sign-in method. The Worker validates Google OpenID
Connect ID tokens and manages users, accounts, and sessions in D1. No household
or membership tables are introduced yet.

## Provisioning

The existing yumes-baytna D1 database is configured as DB in wrangler.jsonc.
SQL migrations live in migrations/.

1. Create a Google OAuth web application with the production callback:
   https://yumes-baytna.eheikal-sw.workers.dev/api/auth/callback/google.
2. Configure APP_ORIGIN as the exact application origin, GOOGLE_CLIENT_ID and
   GOOGLE_CLIENT_SECRET in Worker variables and secrets. Never commit credentials.
3. Follow the production deployment instructions in [deployment.md](deployment.md).
4. Verify sign-in, repeat sign-in, sign-out, active-session revocation, expired
   sessions and OAuth errors in the configured environment.

For local development, install dependencies, use separate OAuth credentials
and local .dev.vars, and run npm run db:migrate:local before npm run dev.

Future business API routes must independently validate sessions server-side;
the React gate is not an API authorization boundary.
