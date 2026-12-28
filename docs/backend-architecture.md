# Backend architecture

The Worker is a modular monolith. `app.ts` composes Hono routes, `env.ts`
defines bindings and request context, and `core/` contains authentication,
database access and reusable middleware. Business modules own their tables,
queries and HTTP routes.

## Tenant access

A family is a tenant. A user may have a different role in each family.
For routes containing `:familyId`, run `requireAuth` followed by
`requireTenant`. Use `requireRole('parent')` after both when an operation
requires a parent. Scope every business query to the verified tenant ID.

## Current endpoints

- `GET /api/health`
- `GET /api/auth/google`
- `GET /api/auth/callback/google`
- `GET /api/auth/session`
- `GET /api/auth/sessions`
- `POST /api/auth/sign-out`
- `POST /api/auth/sessions/revoke-others`
- `GET /api/users/me`
- `GET /api/families`
- `GET /api/families/:familyId/members`
- `GET /api/profile/families` remains available for the existing client.

Family creation, invitations and household business modules can be added
as their workflows are implemented. D1 schema changes use numbered SQL
migrations.
