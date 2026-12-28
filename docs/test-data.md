# Local test data

Apply migrations and load the fixtures into the local D1 database.

```sh
npm run db:migrate:local
npx wrangler d1 execute DB --local --file .\scripts\testing\seed-users.sql
```

The single seed file is `scripts/testing/seed-users.sql`. It inserts 20 users,
including 3 app admins, 4 inactive accounts and 4 families with parent/member
memberships. Eight users have no family. Re-running preserves existing records
and changes. Fixture emails use the reserved `example.test` domain.

These are database fixtures only. They cannot sign in through Google OAuth.
Use a real Google account to test the authenticated UI locally. Bootstrap the
real local admin before seeding because the bootstrap SQL requires no existing
admins. No passwords, OAuth tokens or sessions are seeded.

Use an isolated local database for testing. Never run the seed against production.
Update the seed and its tests when adding features that need test data.
