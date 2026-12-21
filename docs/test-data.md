# Local test data

Apply migrations and load the fixtures into the local D1 database.

```sh
npm run db:migrate:local
npm run db:seed:local
```

The seed creates 20 users, including 3 app admins, 4 inactive accounts and
4 families with parent/member memberships. Eight users have no family.
The users appear in the admin list. Re-running the seed preserves existing
records and changes. All fixture emails use the reserved `example.test` domain.

These are database fixtures only. They cannot sign in through Google OAuth.
Use a real Google account and the documented admin bootstrap process to test
the authenticated UI locally. No passwords, OAuth tokens or sessions are seeded.
The bootstrap SQL requires no existing admins. Seeded admins count toward that
check, so reset the fixtures before bootstrapping a real local admin, then
seed again if needed.

To remove the fixtures and their dependent records, run

```sh
npm run db:seed:reset:local
```

This can remove local changes and dependent records for the fixture users.
Audit records are retained. Run the seed again to restore the initial fixtures.
These commands target local D1 only. Never run these SQL files against production.
Keep feature-specific fixtures and their tests alongside these scripts as the
schema grows.
